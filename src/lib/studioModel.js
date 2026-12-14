import * as THREE from 'three'
import { teardownParts } from '@/lib/teardown'

/**
 * The BSS 6S assembly, prepared once for both sections.
 *
 * Sections 1 and 3 draw the same object, so materials, grouping and measurement
 * live here rather than in either scene.
 *
 * ## The explosion is a sandwich, and every move is one straight line
 *
 * The mask is three systems in a fixed order of depth: the front shell, the
 * electronics inside it, and the back plate — support frame, gasket, seal,
 * liner — that the internals press against, with a cartridge embedded in each
 * cheek. The pack's own coordinates are what makes that the order: the shell
 * spans z −30…+51 mm, the internals −19…+43 mm, the back plate −41…+13 mm.
 *
 * So the teardown takes it apart the way it is built:
 *
 *  1. each cartridge leaves its cheek seat outward (+X/−X), perpendicular to
 *     the plane it is seated on — on its own, before the frame opens;
 *  2. the frame opens along the depth axis: the shell forward, the back plate
 *     backward, and the cavity between them is the thing the reader watches;
 *  3. the internals lift straight up out of that cavity, clear of the opened
 *     frame;
 *  4. the cartridges drop into the bottom row and the frame shuts behind them
 *     to a hairline seam: the three tiers settle into a hamburger — internals
 *     on top, the frame in the middle, the two cartridges as the bottom row.
 *
 * The moves are named in `showcase.js` (`open`, `outward`, `rise`, `drop`,
 * `shut`) and driven straight off page progress, so the pose at any scroll
 * position is the same whether the reader arrived from above or below.
 *
 * Opening a system runs that system's own parts out sideways — every part to
 * its own station, each rolled a couple of degrees further than the last, so
 * the fan covers area instead of stacking cards on each other.
 *
 * No part rotates, no part takes a diagonal, and only the mask itself turns,
 * once, as the section arrives. The pack's authored `Explode` clip is still not
 * played: its per-part vectors and per-part timings are what made the first
 * version read as debris.
 *
 * Opening a system (the click) does not fight the stack: it runs that system's
 * own parts out along that system's own axis, inside the tier it already sits
 * in.
 */

/** Material name in the pack → the sheet's material. */
export const STUDIO = {
  '6S red enamel': { color: '#2a323e', metalness: 0.36, roughness: 0.44 },
  'Red molded polymer': { color: '#313a46', metalness: 0.3, roughness: 0.48 },
  'Oxide red grille': { color: '#191f27', metalness: 0.34, roughness: 0.46 },

  'Dark graphite faceplate': { color: '#14161a', metalness: 0.3, roughness: 0.5 },
  'Matte graphite': { color: '#232a33', metalness: 0.28, roughness: 0.52 },
  'Smoked graphite inserts': { color: '#1a2028', metalness: 0.3, roughness: 0.5 },

  'Charcoal silicone': { color: '#20262e', metalness: 0.04, roughness: 0.95 },
  'Soft silicone seal': { color: '#2b333d', metalness: 0.04, roughness: 0.9 },
  'Woven graphite elastic': { color: '#1a2028', metalness: 0.02, roughness: 0.97 },

  'Satin metal and battery foil': { color: '#98a5b4', metalness: 0.62, roughness: 0.3 },
  'Satin silver rim': { color: '#a8b1bd', metalness: 0.58, roughness: 0.3 },
  'Gold tone contacts': { color: '#8d9a58', metalness: 0.72, roughness: 0.3 },
  'Copper coil': { color: '#8d9a58', metalness: 0.6, roughness: 0.38 },
  'Warm ceramic and connector': { color: '#b0a99b', metalness: 0.1, roughness: 0.6 },

  'Deep green board laminate': { color: '#26302b', metalness: 0.14, roughness: 0.6 },
  'Blue-green sensor board': { color: '#2b3630', metalness: 0.14, roughness: 0.55 },
  'Deep burgundy sensor board': { color: '#2b3630', metalness: 0.14, roughness: 0.55 },
  'IC epoxy package': { color: '#101317', metalness: 0.1, roughness: 0.55 },

  'Pale backing scrim': { color: '#d9d4c8', metalness: 0.02, roughness: 0.95 },
  'Nonwoven prefilter | illustrative fiber': { color: '#e9e5dc', metalness: 0, roughness: 1 },
  'Activated-carbon fiber | illustrative weave': { color: '#0b0d10', metalness: 0.05, roughness: 0.96 },

  'Tinted protective lens': { color: '#0d1116', metalness: 0.3, roughness: 0.12 },
  'Cool optical face': { color: '#dfe4ff', metalness: 0.3, roughness: 0.1 },
  'Ruby locator window': { color: '#8d9a58', metalness: 0.2, roughness: 0.3 },
  'Warning lens': { color: '#7f8c4e', metalness: 0.1, roughness: 0.4 },
}

export const PART_OVERRIDE = {
  'warning-led': { color: '#c9f31d', metalness: 0.1, roughness: 0.35 },
}

/** The pack ships accessories with the mask; they belong in their own section. */
export const HIDDEN_CATEGORIES = new Set(['Accessories'])

/* The two halves of the frame, split where the mask itself splits: the shell
   and everything riveted to it on one side, the plate the electronics press
   against on the other. */
const FRONT_FRAME = [
  'mask-shell',
  'front-panel',
  'light-button',
  'sos-button',
  'left-ear-band',
  'right-ear-band',
  'head-handle',
  'handle-liner',
]

const BACK_FRAME = ['support-frame', 'inner-gasket', 'face-seal', 'breathing-liner']

/** The three systems. `direction` is the axis the system's own parts run out
 *  along when it is opened; `pinned` parts never leave their clump, so the front
 *  of the mask stays whole and reads as the reference. */
export const GROUPS = [
  {
    id: 'body',
    categories: ['Shell and wear'],
    layout: 'line',
    /* Ranked front-to-back — the plates really are stacked in depth — but they
       travel sideways. A plate peeling backwards adds depth to the arrangement,
       the camera solves a longer distance for it, and the whole stack zooms out
       the moment the system is opened; a plate sliding out to the side costs
       width the frame already has. */
    /* The four plates fan out along one horizontal line, two either side of the
       mask's centre line. The span is set by their own widths — 134 mm is the
       widest plate, so anything under ~140 mm of pitch and they are stacked on
       each other again, which is exactly what "a lot of geometry overlap"
       meant. */
    fanSpan: 0.42,
    fanYaw: 0.24,
    /* The front half — shell, faceplate, buttons, and the bands and handle
       riveted to it — is the reference: only the plate behind it peels away. */
    pinned: FRONT_FRAME,
  },
  {
    id: 'filtration',
    categories: ['Left filtration', 'Right filtration'],
    layout: 'side',
    /* The pair keeps the side-by-side fan it had — it is the one that already
       read — just tighter: the outer layers were reaching the frame edge. */
    step: 0.017,
    fanSpin: 0.028,
    direction: [0, 0, 1],
  },
  {
    id: 'electronics',
    categories: ['Electronics'],
    layout: 'line',
    /* Boards climb in depth order but run out to the right: a rack beside the
       stack, not a tower above it. Upward is the one direction the camera
       cannot absorb — the arrangement grows taller, the fit pulls back, and
       everything on screen slides down as the system opens. */
    /* Sixteen boards on one line: 22 mm of pitch is about the least that keeps
       a sensor from sitting inside its neighbour, and the yaw separates the
       ones that are wider than that. */
    fanSpan: 0.33,
    fanYaw: 0.2,
  },
]

const GROUP_OF_CATEGORY = new Map(
  GROUPS.flatMap((group) => group.categories.map((category) => [category, group.id])),
)

export function groupOfPart(id) {
  const part = teardownParts[id]
  if (!part) return null
  return GROUP_OF_CATEGORY.get(part.category) ?? null
}

const FALLBACK = { color: '#4f5a68', metalness: 0.32, roughness: 0.4 }

/** Default distance between two stations, in metres. The mask is ~0.19 m
 *  across, so this is a readable gap at the size the section draws it. */
const STEP = 0.042

/** Parts closer together than this along the axis share a station. */
const SAME_STATION = 0.012

/** The line fan's yaw turns each part to face the side it travelled to; the
 *  side fan's roll turns each layer in the screen plane. */
const UP_AXIS = new THREE.Vector3(0, 1, 0)
const ROLL_AXIS = new THREE.Vector3(0, 0, 1)
const spinQuat = new THREE.Quaternion()
const yawQuat = new THREE.Quaternion()

/** The active part's outline. An inverted hull: the same geometry, drawn from
 *  its back faces, pushed out along its own normals in view space — so it is a
 *  line of constant weight around the silhouette, not a coat of paint over the
 *  material. Full-weight accent, because this is the one live object. */
const OUTLINE_COLOR = '#c9f31d'
const OUTLINE_WIDTH = 0.008

const OUTLINE_VERTEX = /* glsl */ `
  uniform float uWidth;
  void main() {
    vec3 n = normalize(normalMatrix * normal);
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    view.xyz += n * uWidth;
    gl_Position = projectionMatrix * view;
  }
`

const OUTLINE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  void main() {
    gl_FragColor = vec4(uColor, 1.0);
  }
`

/* ------------------------------------------------------------------------- *
 * The explosion, in metres of model space.
 *
 * The mask is 190 mm across, 184 mm tall and 126 mm deep, so these are
 * readable gaps at the size the section draws it. Every value displaces a whole
 * clump; nothing here is per part.
 * ------------------------------------------------------------------------- */

const EXPLODE = {
  /** The shell leaves the back plate along +Z; the back plate leaves along −Z.
   *  Together they open a 220 mm slot, far wider than the internals' own 61 mm
   *  of depth — so the cavity is genuinely revealed and the internals really can
   *  climb straight out of it without clipping the shell on the way. Both moves
   *  stay modest because the reader is looking straight down the axis: what
   *  makes the opening legible is the mask's own downward tip, not the travel. */
  frameFront: 0.12,
  frameBack: 0.1,
  /** A cartridge leaves its seat outward, perpendicular to the plane it is
   *  seated on, and it does that on its own — the frame opens a beat later.
   *  It used to drift forward (+Z) first, which read as travelling backwards
   *  once the shell came forward past it and put the two solids through each
   *  other. Sideways first is also the physical move: the cartridge slides out
   *  of its socket, then the frame separates. Far enough to clear the shell's
   *  own edge (±76 mm) and no further — past that the bottom row stops reading
   *  as one row. */
  filterOut: 0.05,
  /** Then down, to form the bottom row. The drop is shallow on purpose — the
   *  outward travel has already taken each cartridge past the shell's own edge,
   *  so the row does not have to clear the frame vertically. */
  filterDrop: 0.125,
  /** The internals rise clear of the opened frame, above its handle, and a
   *  little forward so they are read against the ink rather than the shell. */
  internalsRise: 0.16,
  internalsForward: 0.015,
  /** Once the internals are clear, the frame shuts again — but not all the way.
   *  A shut mask with a hairline seam is one tier; a mask left wide open is two
   *  overlapping plates, and a stack of five reads as debris. The seam is where
   *  the internals came out, and it stays legible as that. */
  frameRest: 0.028,
}

/** Portrait has less width to give away, so the lateral move is damped harder
 *  than the vertical one. */
const NARROW_X = 0.76
const NARROW_Y = 0.82
/** A portrait frame is a third of the width: the line fans are pulled in toward
 *  their own centre so the outermost parts do not touch the edge. */
const NARROW_FAN = 0.76

/**
 * The five movable clumps, and the phases that drive them. `moves` is keyed by
 * the phase name from `showcase.js`, so the scroll timeline reads as the same
 * list of verbs the mechanism uses.
 */
const CLUMPS = [
  {
    id: 'frame-front',
    group: 'body',
    moves: {
      open: [0, 0, EXPLODE.frameFront],
      shut: [0, 0, -(EXPLODE.frameFront - EXPLODE.frameRest)],
    },
  },
  {
    id: 'frame-back',
    group: 'body',
    moves: {
      open: [0, 0, -EXPLODE.frameBack],
      shut: [0, 0, EXPLODE.frameBack - EXPLODE.frameRest],
    },
  },
  {
    id: 'filter-left',
    group: 'filtration',
    moves: {
      outward: [-EXPLODE.filterOut, 0, 0],
      drop: [0, -EXPLODE.filterDrop, 0],
    },
  },
  {
    id: 'filter-right',
    group: 'filtration',
    moves: {
      outward: [EXPLODE.filterOut, 0, 0],
      drop: [0, -EXPLODE.filterDrop, 0],
    },
  },
  {
    id: 'internals',
    group: 'electronics',
    moves: {
      rise: [0, EXPLODE.internalsRise, EXPLODE.internalsForward],
    },
  },
]

/** Which clump a part travels with. The pack's CAD names are stable, so the
 *  part's own id decides which half of the frame it belongs to. */
function clumpOfPart(id) {
  if (id.startsWith('left-filter')) return 'filter-left'
  if (id.startsWith('right-filter')) return 'filter-right'
  if (BACK_FRAME.includes(id)) return 'frame-back'
  const group = groupOfPart(id)
  if (group === 'body') return 'frame-front'
  if (group === 'electronics') return 'internals'
  return null
}

const visibleBox = (object) => {
  const box = new THREE.Box3()
  object.traverse((node) => {
    if (!node.isMesh) return
    let visible = node.visible
    let parent = node.parent
    while (visible && parent) {
      visible = parent.visible
      parent = parent.parent
    }
    if (visible) box.expandByObject(node)
  })
  return box
}

/**
 * Give each part a direction and a distance to travel when its system opens.
 *
 * `line` — the system's parts are ranked along one direction and stepped
 * evenly, so it comes apart the way it was built: a straight line, parts on the
 * same station moving together.
 *
 * `side` — the two cartridges are separate bodies in one system: each layer
 * slides out of its own side (`±X`), ranked from the inside out, so the pair
 * opens symmetrically. This is the lens-barrel motion, twice.
 */
function layOut(group, entries) {
  const step = group.step ?? STEP

  /**
   * The line fan: every part gets a seat on one horizontal line, symmetric about
   * the set's own centre, and turns a little toward the side it went to.
   *
   * A line, not a curve: the old fan offset every part sideways from wherever
   * it happened to sit, so its own height and depth survived and the row came
   * out as a stagger. Here the seat is a position, not a nudge — y and z are the
   * set's centre, so the row is dead level, and the rotation is a yaw toward
   * the outside so each part shows its face instead of its edge.
   */
  const seat = (moving) => {
    const ordered = [...moving].sort(
      (a, b) =>
        a.centre.x - b.centre.x || a.centre.z - b.centre.z || a.centre.y - b.centre.y,
    )
    const n = ordered.length
    const centre = new THREE.Vector3()
    for (const entry of ordered) centre.add(entry.centre)
    if (n) centre.multiplyScalar(1 / n)

    const span = group.fanSpan ?? 0
    const pitch = n > 1 ? span / (n - 1) : 0
    const half = span / 2 || 1

    ordered.forEach((entry, index) => {
      const offset = (index - (n - 1) / 2) * pitch
      entry.target = new THREE.Vector3(centre.x + offset, centre.y, centre.z)
      entry.seatCentre = centre.clone()
      entry.yaw = (offset / half) * (group.fanYaw ?? 0)
    })
  }

  if (group.layout === 'side') {
    const axis = new THREE.Vector3(...(group.direction ?? [0, 0, 1]))
    if (axis.lengthSq() === 0) axis.set(0, 0, 1)
    for (const sign of [-1, 1]) {
      const side = entries.filter((entry) =>
        entry.centre.x === 0 ? sign === 1 : Math.sign(entry.centre.x) === sign,
      )
      for (const entry of side) {
        entry.dir.set(sign, 0, 0)
        entry.distance = 0
      }
      const ordered = [...side].sort((a, b) => Math.abs(a.centre.x) - Math.abs(b.centre.x))
      ordered.forEach((entry, index) => {
        entry.distance = index * step
        entry.spin = index * (group.fanSpin ?? 0) * sign
      })
    }
    return
  }

  const pinned = (entry) => group.pinned?.includes(entry.id)
  seat(entries.filter((entry) => !pinned(entry)))
}

const PREPARED = new WeakMap()

export function prepareStudioModel(scene) {
  const cached = PREPARED.get(scene)
  if (cached) return cached

  const root =
    scene.children.find((child) => child.children.some((kid) => teardownParts[kid.name])) ?? scene

  /* One node per system (the click reads those), and one node per movable clump
     inside it (the explosion reads those). Clump nodes sit at the origin, so a
     part's local position is still its position in the assembled mask. */
  const nodes = new Map()
  for (const group of GROUPS) {
    const node = new THREE.Group()
    node.name = `group:${group.id}`
    root.add(node)
    nodes.set(group.id, node)
  }

  const clumpNodes = new Map()
  for (const clump of CLUMPS) {
    const node = new THREE.Group()
    node.name = `clump:${clump.id}`
    nodes.get(clump.group).add(node)
    clumpNodes.set(clump.id, node)
  }

  /* --- materials and indexing --------------------------------------------- */
  const palette = new Map()
  const meshes = []
  const meshesByPart = new Map()

  const materialFor = (source, partId) => {
    const key = `${partId}|${source?.name ?? 'unnamed'}`
    if (palette.has(key)) return palette.get(key)
    const spec = PART_OVERRIDE[partId] ?? STUDIO[source?.name] ?? FALLBACK
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.color),
      metalness: spec.metalness,
      roughness: spec.roughness,
    })
    material.name = `${partId}:${source?.name ?? 'unnamed'}`
    palette.set(key, material)
    return material
  }

  scene.traverse((node) => {
    if (!node.isMesh) return
    let owner = node
    let id = null
    while (owner && !id) {
      if (teardownParts[owner.name]) id = owner.name
      owner = owner.parent
    }
    if (!id) return
    const source = Array.isArray(node.material) ? node.material : [node.material]
    const next = source.map((m) => materialFor(m, id))
    node.material = Array.isArray(node.material) ? next : next[0]
    node.userData.partId = id
    meshes.push(node)
    const owned = meshesByPart.get(id)
    if (owned) owned.push(node)
    else meshesByPart.set(id, [node])
  })

  /* --- components → systems → clumps -------------------------------------- */
  const components = []
  for (const child of [...root.children]) {
    if (child.isMesh || child.name.startsWith('group:')) continue
    if (!teardownParts[child.name]) continue
    const groupId = groupOfPart(child.name)
    child.visible = Boolean(groupId)
    if (!groupId) continue
    const clumpId = clumpOfPart(child.name)
    clumpNodes.get(clumpId).add(child)
    components.push({ id: child.name, object: child, group: groupId, clump: clumpId })
  }

  /* --- centres, stations and the assembled frame -------------------------- */
  const assembled = visibleBox(scene)
  const size0 = assembled.getSize(new THREE.Vector3())
  const scale = 1 / Math.max(size0.x, size0.y, 0.001)
  const centre0 = assembled.getCenter(new THREE.Vector3()).multiplyScalar(scale)

  const groups = []
  const clumps = []

  for (const clump of CLUMPS) {
    const members = components.filter((c) => c.clump === clump.id)
    clumps.push({
      id: clump.id,
      group: clump.group,
      node: clumpNodes.get(clump.id),
      moves: clump.moves,
      entries: members,
    })
  }

  const clumpById = new Map(clumps.map((clump) => [clump.id, clump]))

  for (const group of GROUPS) {
    const members = components.filter((c) => c.group === group.id)
    const entries = members.map((c) => {
      const box = visibleBox(c.object)
      return {
        node: c.object,
        id: c.id,
        clump: c.clump,
        home: c.object.position.clone(),
        homeQuat: c.object.quaternion.clone(),
        boxMin: box.min.clone(),
        boxMax: box.max.clone(),
        centre: box.getCenter(new THREE.Vector3()),
        dir: new THREE.Vector3(),
        distance: 0,
        spin: 0,
        target: null,
        seatCentre: null,
        yaw: 0,
      }
    })

    layOut(group, entries)
    groups.push({ id: group.id, node: nodes.get(group.id), entries })
  }

  const seatScratch = new THREE.Vector3()

  /** The explosion offset of one clump for a set of phase amounts (0..1). */
  const offsetFor = (clump, phase, narrow, target) => {
    target.set(0, 0, 0)
    for (const [key, vector] of Object.entries(clump.moves)) {
      const amount = phase[key] ?? 0
      target.x += vector[0] * amount
      target.y += vector[1] * amount
      target.z += vector[2] * amount
    }
    if (narrow) {
      target.x *= NARROW_X
      target.y *= NARROW_Y
    }
    return target
  }

  const scratch = new THREE.Vector3()

  /* The outline is a hull per mesh, built the first time that part is used and
     then only toggled — a mesh can carry one child without invalidating
     anything, and the shared geometry means no extra memory. */
  const outlineMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(OUTLINE_COLOR) },
      uWidth: { value: OUTLINE_WIDTH },
    },
    vertexShader: OUTLINE_VERTEX,
    fragmentShader: OUTLINE_FRAGMENT,
    side: THREE.BackSide,
  })

  const hulls = new Map()
  const hullFor = (mesh) => {
    let hull = hulls.get(mesh)
    if (!hull) {
      hull = new THREE.Mesh(mesh.geometry, outlineMaterial)
      hull.visible = false
      hull.raycast = () => {}
      mesh.add(hull)
      hulls.set(mesh, hull)
    }
    return hull
  }

  /* One part is outlined at a time — the one the reader is on. */
  let highlighted = null
  const setHighlight = (id) => {
    if (id === highlighted) return
    for (const mesh of meshesByPart.get(highlighted) ?? []) hullFor(mesh).visible = false
    highlighted = id ?? null
    for (const mesh of meshesByPart.get(highlighted) ?? []) hullFor(mesh).visible = true
  }

  const prepared = {
    scene,
    root,
    groups,
    clumps,
    groupOf: groupOfPart,
    clumpOf: clumpOfPart,
    setHighlight,
    meshes,
    components,
    scale,
    assembled: { size: size0.clone().multiplyScalar(scale), centre: centre0 },
    /** Place every clump for the phases and every part for its system's own
     *  open amount (0..1). Straight lines only. */
    place(phase, open, narrow = false) {
      for (const clump of clumps) {
        clump.node.position.copy(offsetFor(clump, phase, narrow, scratch))
      }
      for (const group of groups) {
        const amount = open.get(group.id) ?? 0
        for (const entry of group.entries) {
          if (entry.target) {
            /* The line fan travels from where the part is to its seat, so the
               row is straight whatever the parts' own heights and depths. */
            if (narrow) {
              const cx = entry.seatCentre.x
              seatScratch.set(
                cx + (entry.target.x - cx) * NARROW_FAN,
                entry.target.y,
                entry.target.z,
              )
            } else {
              seatScratch.copy(entry.target)
            }
            entry.node.position.lerpVectors(entry.home, seatScratch, amount)
            yawQuat.setFromAxisAngle(UP_AXIS, entry.yaw * amount)
            entry.node.quaternion.copy(entry.homeQuat).multiply(yawQuat)
            continue
          }
          entry.node.position.copy(entry.home).addScaledVector(entry.dir, entry.distance * amount)
          if (entry.spin) {
            /* The pack authors a rotation on some parts; the fan roll is applied
               on top of it rather than replacing it. */
            spinQuat.setFromAxisAngle(ROLL_AXIS, entry.spin * amount)
            entry.node.quaternion.copy(entry.homeQuat).multiply(spinQuat)
          }
        }
      }
    },
    /** The bounding box of the arrangement `place()` produces, in model
     *  metres. */
    boxFor(phase, open, target = new THREE.Box3(), narrow = false) {
      target.makeEmpty()
      const v = new THREE.Vector3()
      for (const group of groups) {
        const amount = open.get(group.id) ?? 0
        for (const entry of group.entries) {
          offsetFor(clumpById.get(entry.clump), phase, narrow, scratch)
          const d = entry.distance * amount
          const travel = entry.target
            ? {
                x: (entry.target.x - entry.home.x) * amount,
                y: (entry.target.y - entry.home.y) * amount,
                z: (entry.target.z - entry.home.z) * amount,
              }
            : { x: entry.dir.x * d, y: entry.dir.y * d, z: entry.dir.z * d }
          const dx = scratch.x + travel.x
          const dy = scratch.y + travel.y
          const dz = scratch.z + travel.z
          target.expandByPoint(v.set(entry.boxMin.x + dx, entry.boxMin.y + dy, entry.boxMin.z + dz))
          target.expandByPoint(v.set(entry.boxMax.x + dx, entry.boxMax.y + dy, entry.boxMax.z + dz))
        }
      }
      return target
    },
    wrapper: scene,
  }

  PREPARED.set(scene, prepared)
  return prepared
}
