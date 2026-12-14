"""
Split a glTF/GLB assembly into its separate bodies.

A CAD export often arrives with several *physically distinct* solids welded into
one mesh — a frame with its insert, a shell with its grille — because the part
was saved as one body or the exporter merged disjoint solids. An exploded view
cannot move them apart and a hover cannot highlight only one, so they have to be
split before the scene ever sees them.

This walks every primitive's triangle list, welds vertices by position, groups
triangles into connected components, and emits one node per component as a child
of the node it came from — so every transform in the file is preserved. A
component with fewer than `--min-tris` triangles is folded back into the largest
body of its part: that is tessellator debris (slivers, degenerate patches), not a
part.

    python tools/split_parts.py in.glb out.glb [--min-tris 40] [--report]
"""
import json
import struct
import sys

import numpy as np


def read_glb(path):
    with open(path, "rb") as f:
        magic, version, length = struct.unpack("<III", f.read(12))
        if magic != 0x46546C67:
            raise SystemExit(f"{path} is not a GLB (magic {magic:#x})")
        doc, binary = None, b""
        while f.tell() < length:
            chunk_len, chunk_type = struct.unpack("<II", f.read(8))
            payload = f.read(chunk_len)
            if chunk_type == 0x4E4F534A:
                doc = json.loads(payload.decode("utf-8"))
            elif chunk_type == 0x004E4942:
                binary = payload
    return doc, binary


def accessor(doc, binary, index):
    acc = doc["accessors"][index]
    view = doc["bufferViews"][acc["bufferView"]]
    offset = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
    count = acc["count"]
    items = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[acc["type"]]
    dtype = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16,
             5125: np.uint32, 5126: np.float32}[acc["componentType"]]
    stride = view.get("byteStride")
    width = items * np.dtype(dtype).itemsize
    if stride and stride != width:
        avail = view.get("byteLength", len(binary) - view.get("byteOffset", 0)) - acc.get("byteOffset", 0)
        count = min(count, -(-avail // stride))
        need = (count - 1) * stride + width
        base = np.frombuffer(binary, dtype=np.uint8, count=min(need, len(binary) - offset), offset=offset)
        base = np.pad(base, (0, count * stride - len(base)))
        rows = base.reshape(count, stride)[:, :width]
        arr = np.ascontiguousarray(rows).reshape(-1).view(dtype)
    else:
        arr = np.frombuffer(binary, dtype=dtype, count=count * items, offset=offset)
    return arr.reshape(count, items) if items > 1 else arr


def tri_components(positions, indices):
    """Connected components of a triangle soup, welded by position."""
    welded = np.round(positions.astype(np.float64), 6)
    _, weld = np.unique(welded, axis=0, return_inverse=True)
    weld = weld.reshape(-1)

    tris = weld[indices].reshape(-1, 3)
    parent = np.arange(len(positions), dtype=np.int64)

    def find(x):
        root = x
        while parent[root] != root:
            root = parent[root]
        while parent[x] != root:
            parent[x], x = root, parent[x]
        return root

    for a, b, c in tris:
        ra, rb, rc = find(int(a)), find(int(b)), find(int(c))
        if ra != rb:
            parent[rb] = ra
        ra, rc = find(int(a)), find(int(c))
        if ra != rc:
            parent[rc] = ra

    roots = np.array([find(int(t[0])) for t in tris])
    _, inverse = np.unique(roots, return_inverse=True)
    return [np.where(inverse == i)[0] for i in range(int(inverse.max()) + 1)]


class Writer:
    def __init__(self):
        self.bin = bytearray()
        self.views = []
        self.accessors = []

    def push(self, data, target, component_type, type_, minmax=None):
        raw = np.ascontiguousarray(data).tobytes()
        while len(self.bin) % 4:
            self.bin.append(0)
        offset = len(self.bin)
        self.bin.extend(raw)
        self.views.append({"buffer": 0, "byteOffset": offset,
                           "byteLength": len(raw), **({"target": target} if target else {})})
        acc = {"bufferView": len(self.views) - 1, "componentType": component_type,
               "count": int(len(data)), "type": type_}
        if minmax:
            acc["min"], acc["max"] = minmax
        self.accessors.append(acc)
        return len(self.accessors) - 1


def main():
    positional = [a for a in sys.argv[1:] if not a.startswith("--")]
    flags = {a for a in sys.argv[1:] if a.startswith("--")}
    if len(positional) < 2:
        raise SystemExit(__doc__)
    src, dst = positional[0], positional[1]
    min_tris = 40
    if "--min-tris" in sys.argv:
        min_tris = int(sys.argv[sys.argv.index("--min-tris") + 1])

    doc, binary = read_glb(src)
    w = Writer()

    out_nodes = []
    pending = []  # (container node, [(mesh, name), ...])
    report = []

    for node in doc.get("nodes", []):
        if "mesh" not in node:
            n = dict(node)
            n["children"] = list(node.get("children", []))
            out_nodes.append(n)
            continue

        container = {k: v for k, v in node.items() if k != "mesh"}
        container["children"] = []
        out_nodes.append(container)

        bodies = []
        tris_total = 0
        for prim in doc["meshes"][node["mesh"]]["primitives"]:
            pos = accessor(doc, binary, prim["attributes"]["POSITION"])
            idx = accessor(doc, binary, prim["indices"]).astype(np.int64) \
                if "indices" in prim else np.arange(len(pos), dtype=np.int64)
            tris_total += len(idx) // 3

            pieces = tri_components(pos, idx)
            pieces.sort(key=len, reverse=True)
            keep = [p for p in pieces if len(p) >= min_tris]
            debris = [p for p in pieces if len(p) < min_tris]
            if not keep:
                keep = [np.concatenate(pieces)]
                debris = []
            if debris:
                keep[0] = np.concatenate([keep[0]] + debris)

            for k, tris_of_body in enumerate(keep):
                corners = idx[tris_of_body].reshape(-1)
                attributes = {}
                for name, acc_index in prim["attributes"].items():
                    data = accessor(doc, binary, acc_index)[corners]
                    items = data.shape[1] if data.ndim > 1 else 1
                    if name == "POSITION":
                        attributes[name] = w.push(
                            data.astype(np.float32), 34962, 5126, "VEC3",
                            [data.min(axis=0).tolist(), data.max(axis=0).tolist()])
                    elif data.dtype == np.float32:
                        attributes[name] = w.push(
                            data, 34962, 5126, f"VEC{items}" if items > 1 else "SCALAR")
                    else:
                        ctype = {np.dtype(np.uint8): 5121, np.dtype(np.uint16): 5123}[data.dtype]
                        attributes[name] = w.push(
                            data, 34962, ctype, f"VEC{items}" if items > 1 else "SCALAR")

                local = np.arange(len(corners), dtype=np.uint32)
                acc_idx = w.push(local, 34963, 5125, "SCALAR")
                bodies.append(({"primitives": [{
                    "attributes": attributes,
                    "indices": acc_idx,
                    **({"material": prim["material"]} if "material" in prim else {}),
                }]}, f"{node.get('name', 'part')}" + (f"_{k}" if k else "")))

        report.append((node.get("name", "?"), len(bodies), tris_total))
        pending.append((container, bodies))

    meshes = []
    for container, bodies in pending:
        kids = []
        for mesh, name in bodies:
            meshes.append(mesh)
            out_nodes.append({"mesh": len(meshes) - 1, "name": name})
            kids.append(len(out_nodes) - 1)
        container["children"] = kids

    doc["nodes"] = out_nodes
    doc["meshes"] = meshes
    doc["buffers"] = [{"byteLength": len(w.bin)}]
    doc["bufferViews"] = w.views
    doc["accessors"] = w.accessors

    child_ids = {c for n in out_nodes for c in (n.get("children") or [])}
    roots = [i for i in range(len(out_nodes)) if i not in child_ids]
    for scene in doc.get("scenes", []):
        scene["nodes"] = [i for i in scene.get("nodes", []) if i in roots] or roots

    body = bytes(w.bin)
    js = json.dumps(doc, separators=(",", ":")).encode("utf-8")
    js += b" " * ((4 - len(js) % 4) % 4)
    with open(dst, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(body)))
        f.write(struct.pack("<II", len(js), 0x4E4F534A))
        f.write(js)
        f.write(struct.pack("<II", len(body), 0x004E4942))
        f.write(body)

    if "--report" in flags:
        for name, count, tris in report:
            print(f"{name:<24} bodies={count:<3} tris={tris}")
    print(f"wrote {dst} — {len(meshes)} bodies from {len(pending)} mesh nodes")


if __name__ == "__main__":
    main()
