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
  /* The mask is red in the team's deck: a glossy red enamel shell, red
     moulded polymer for the frame and gunmetal-red for the grilles. Keep the
     three reds in the deck's own hue (#BC202A) with different finishes. */
  '6S red enamel': { color: '#B01F2A', metalness: 0.36, roughness: 0.32 },
  'Red molded polymer': { color: '#B3252F', metalness: 0.3, roughness: 0.5 },
  'Oxide red grille': { color: '#5E1218', metalness: 0.34, roughness: 0.46 },

  'Dark graphite faceplate': { color: '#101C35', metalness: 0.3, roughness: 0.5 },
  'Matte graphite': { color: '#232a33', metalness: 0.28, roughness: 0.52 },
  'Smoked graphite inserts': { color: '#1a2028', metalness: 0.3, roughness: 0.5 },

  'Charcoal silicone': { color: '#20262e', metalness: 0.04, roughness: 0.95 },
  'Soft silicone seal': { color: '#D9DAD6', metalness: 0.04, roughness: 0.9 },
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
  'Activated-carbon fiber | illustrative weave': { color: '#0C1627', metalness: 0.05, roughness: 0.96 },

  'Tinted protective lens': { color: '#0d1116', metalness: 0.3, roughness: 0.12 },
  'Cool optical face': { color: '#dfe4ff', metalness: 0.3, roughness: 0.1 },
  'Ruby locator window': { color: '#8d9a58', metalness: 0.2, roughness: 0.3 },
  'Warning lens': { color: '#7f8c4e', metalness: 0.1, roughness: 0.4 },
}

export const PART_OVERRIDE = {
  'warning-led': { color: '#FFD454', metalness: 0.1, roughness: 0.35 },
}

/** The pack ships accessories with the mask; they belong in their own section. */
export const HIDDEN_CATEGORIES = new Set(['Accessories'])

/** Parts removed from the exhibit entirely: the warning LEDs are a lime pin
 *  light that reads as a rendering error on the studio grey, and nothing in
 *  the section argues for them. */
const HIDDEN_PARTS = new Set(['warning-led'])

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
    layout: 'deck',
    /* Five cards, dealt face-up along one line, each turned about 40° so the
       turned edges make the room for them: the shell with everything riveted to
       it (`clump`), then the four plates that sit behind it in depth order. A
       deck is turned side by side, not stacked — which is why the shell takes a
       seat of its own now instead of holding still while the plates leave. */
    /* Dealt back to front: the deepest plate first, the shell last. The shell
       carries the front panel, which protrudes further than any plate — put it
       mid-row and it thrusts forward over its neighbour; at the end of the deal
       it points its face at open space. */
    deck: [
      { part: 'inner-gasket' },
      { part: 'face-seal' },
      { part: 'breathing-liner' },
      { part: 'support-frame' },
      { clump: 'frame-front' },
    ],
    fanSpan: 0.35,
    /* Radians — about 40°, inside the 30–60° band a dealt deck reads at. */
    fanYaw: 0.7,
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
    layout: 'plane',
    /* Not a row: a schematic' s bench top. The boards keep their own
       constellation, opened out on one flat plane, and the set is relaxed until
       no two footprints overlap — so it reads as modules laid out on a table
       rather than a queue. */
    fanSpreadX: 3.2,
    fanSpreadY: 0.85,
    fanGap: 0.005,
    fanYaw: 0.16,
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
const OUTLINE_COLOR = '#FFD454'
const OUTLINE_WIDTH = 0.003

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
 * Give each part a seat for when its system is activated.
 *
 * Three layouts, one idea each:
 *
 * `side` — the two cartridges are separate bodies in one system: each layer
 * slides out of its own side (`±X`), ranked from the inside out, so the pair
 * opens symmetrically. This is the lens-barrel motion, twice.
 *
 * `deck` — the frame is a stack of five sheets (the shell with everything
 * riveted to it, then the four plates behind it). Activating it deals them
 * face-up along one line, each turned ~40° about the vertical axis: the turned
 * edge is what makes the room, the way a hand of cards sits side by side only
 * because each one is angled.
 *
 * `plane` — the electronics keep their own constellation, opened out on one
 * flat plane, then relaxed until no two footprints overlap: modules laid out on
 * a bench rather than a queue.
 */
function layOut(group, entries, restOf) {
  const step = group.step ?? STEP

  if (group.layout === 'side') {
    if (entries.length === 0) return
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
        entry.seat = entry.centre
          .clone()
          .addScaledVector(entry.dir, entry.distance)
          .add(restOf(entry.clump))
        entry.seatOrigin = null
      })
    }
    return
  }

  if (group.layout === 'deck') {
    const units = group.deck.map((spec) => {
      const members = entries.filter((entry) =>
        spec.clump ? entry.clump === spec.clump : entry.id === spec.part,
      )
      const centre = new THREE.Vector3()
      for (const entry of members) centre.add(entry.centre)
      return { members, centre: centre.multiplyScalar(1 / Math.max(1, members.length)) }
    })
    if (units.length === 0) return

    /* Dealt deepest-first: the shell (with its forward front panel) is the last
       card, so nothing sits in front of it. */
    units.sort((a, b) => a.centre.z - b.centre.z)

    const line = new THREE.Vector3()
    for (const unit of units) line.add(unit.centre)
    line.multiplyScalar(1 / units.length)

    const n = units.length
    const pitch = n > 1 ? (group.fanSpan ?? 0) / (n - 1) : 0
    const yaw = group.fanYaw ?? 0
    const turn = new THREE.Quaternion().setFromAxisAngle(UP_AXIS, yaw)
    const arm = new THREE.Vector3()

    const corner = new THREE.Vector3()

    units.forEach((unit, index) => {
      const x = line.x + (index - (n - 1) / 2) * pitch
      const seat = new THREE.Vector3(x, line.y, line.z)
      for (const entry of unit.members) {
        /* A clump is one sheet: its parts turn together about the sheet's own
           centre, so the shell keeps its faceplate, buttons, bands and handle
           exactly as they are riveted. Every part's seat is where its own
           centre lands after that turn. */
        arm.copy(entry.centre).sub(unit.centre).applyQuaternion(turn)
        /* No clump offset here: a deck seat is a point on one common plane of
           the finished pose, and the shell's clump and the plates' clump sit on
           opposite sides of it (the frame's shut seam). The offset comes back
           out in `place()`. */
        entry.seat = seat.clone().add(arm)
        entry.seatOrigin = line.clone()
        entry.yaw = yaw
      }

      /* Where the card actually lands on screen: the seat of its own centre
         understates it, because a card is wide and the shell also has a
         faceplate that stands forward of it. Measure the turned box, so the row
         can be centred on what it looks like rather than on its pivot points. */
      let minX = Infinity
      let maxX = -Infinity
      for (const entry of unit.members) {
        for (let i = 0; i < 8; i++) {
          corner
            .set(
              i & 1 ? entry.boxMax.x : entry.boxMin.x,
              i & 2 ? entry.boxMax.y : entry.boxMin.y,
              i & 4 ? entry.boxMax.z : entry.boxMin.z,
            )
            .sub(unit.centre)
            .applyQuaternion(turn)
            .add(seat)
          minX = Math.min(minX, corner.x)
          maxX = Math.max(maxX, corner.x)
        }
      }
      unit.minX = minX
      unit.maxX = maxX
    })

    /* Centre the dealt row on its own visual extents. */
    const rowMin = Math.min(...units.map((unit) => unit.minX))
    const rowMax = Math.max(...units.map((unit) => unit.maxX))
    const shift = line.x - (rowMin + rowMax) / 2
    if (Math.abs(shift) > 1e-6) {
      for (const unit of units) {
        for (const entry of unit.members) entry.seat.x += shift
      }
    }
    return
  }

  /* `plane` — electronics. */
  if (entries.length === 0) return
  const centre = new THREE.Vector3()
  for (const entry of entries) centre.add(entry.centre)
  centre.multiplyScalar(1 / entries.length)

  const kx = group.fanSpreadX ?? 2.4
  const ky = group.fanSpreadY ?? 1.8
  const pts = entries.map((entry) => ({
    x: centre.x + (entry.centre.x - centre.x) * kx,
    y: centre.y + (entry.centre.y - centre.y) * ky,
  }))
  /* Footprint radius: half the larger side, a little under, so the relaxation
     seats them close without pretending a disc is a square. */
  const radii = entries.map(
    (entry) =>
      0.5 * Math.max(entry.boxMax.x - entry.boxMin.x, entry.boxMax.y - entry.boxMin.y) * 0.9,
  )
  const gap = group.fanGap ?? 0.006

  /* Push overlapping pairs apart until nothing overlaps. Deterministic: the
     order is the entries' order, so the layout is the same every run. */
  for (let pass = 0; pass < 80; pass++) {
    let moved = false
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        let dx = pts[j].x - pts[i].x
        let dy = pts[j].y - pts[i].y
        let d = Math.hypot(dx, dy)
        const need = radii[i] + radii[j] + gap
        if (d >= need) continue
        moved = true
        if (d < 1e-6) {
          /* Coincident centres: split them along a fixed direction. */
          dx = Math.cos(i * 2.4)
          dy = Math.sin(i * 2.4)
          d = 1
        }
        const push = (need - d) / 2
        const ux = dx / d
        const uy = dy / d
        pts[i].x -= ux * push
        pts[i].y -= uy * push
        pts[j].x += ux * push
        pts[j].y += uy * push
      }
    }
    if (!moved) break
  }

  /* Re-centre on the set's own centre, so the plane sits where the cluster was. */
  const mid = { x: 0, y: 0 }
  for (const p of pts) {
    mid.x += p.x
    mid.y += p.y
  }
  mid.x /= pts.length
  mid.y /= pts.length

  const halfX = 0.13
  entries.forEach((entry, index) => {
    const p = pts[index]
    entry.seat = new THREE.Vector3(
      p.x - mid.x + centre.x,
      /* A touch below the cluster's own centre: the tier has more room under it
         than above it, and the topmost board was touching the frame edge. */
      p.y - mid.y + centre.y - 0.02,
      centre.z,
    ).add(restOf(entry.clump))
    entry.seatOrigin = centre.clone()
    entry.yaw = Math.max(-1, Math.min(1, (p.x - mid.x) / halfX)) * (group.fanYaw ?? 0)
  })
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
  const meshesByGroup = new Map()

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
    const groupId = groupOfPart(id)
    const owned = meshesByGroup.get(groupId)
    if (owned) owned.push(node)
    else meshesByGroup.set(groupId, [node])
  })

  /* --- components → systems → clumps -------------------------------------- */
  const components = []
  for (const child of [...root.children]) {
    if (child.isMesh || child.name.startsWith('group:')) continue
    if (!teardownParts[child.name]) continue
    const groupId = groupOfPart(child.name)
    const hidden = HIDDEN_PARTS.has(child.name)
    child.visible = Boolean(groupId) && !hidden
    if (!groupId || hidden) continue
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
      offset: new THREE.Vector3(),
    })
  }

  const clumpById = new Map(clumps.map((clump) => [clump.id, clump]))

  /* Where every clump sits once the explosion has finished. A fan seat is a
     point in that finished pose — the deck's cards are co-planar there, not in
     the assembled mask, where the shell's clump is 56 mm ahead of the plates'. */
  const REST_PHASE = { open: 1, outward: 1, rise: 1, drop: 1, shut: 1 }
  const restOf = (clumpId) => {
    const clump = clumpById.get(clumpId)
    if (!clump.rest) {
      clump.rest = new THREE.Vector3()
      for (const [key, vector] of Object.entries(clump.moves)) {
        const amount = REST_PHASE[key] ?? 0
        clump.rest.x += vector[0] * amount
        clump.rest.y += vector[1] * amount
        clump.rest.z += vector[2] * amount
      }
    }
    return clump.rest
  }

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
        seat: null,
        seatOrigin: null,
        yaw: 0,
        geoCentre: new THREE.Vector3(),
      }
    })

    /* Where the geometry sits relative to the node's own origin, in the node's
       frame — the pivot every fan rotation has to turn about. */
    for (const entry of entries) {
      entry.geoCentre
        .copy(entry.centre)
        .sub(entry.home)
        .applyQuaternion(entry.homeQuat.clone().invert())
    }

    layOut(group, entries, restOf)
    groups.push({ id: group.id, node: nodes.get(group.id), entries })
  }

  const seatScratch = new THREE.Vector3()
  const geoScratch = new THREE.Vector3()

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

  /* One system is outlined at a time — the one the reader is on. A system is
     the unit of selection, so the whole group lights, not one component. */
  let highlighted = null
  const setHighlight = (groupId) => {
    if (groupId === highlighted) return
    for (const mesh of meshesByGroup.get(highlighted) ?? []) hullFor(mesh).visible = false
    highlighted = groupId ?? null
    for (const mesh of meshesByGroup.get(highlighted) ?? []) hullFor(mesh).visible = true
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
        clump.offset.copy(clump.node.position)
      }
      for (const group of groups) {
        const amount = open.get(group.id) ?? 0
        for (const entry of group.entries) {
          /* Where the part's own centre currently sits, and where it is going.
             Everything below is written around the centre, never around the
             node origin: in this pack a node's origin is the assembly origin and
             the geometry is offset inside the mesh, so turning a node rotates
             the part in a wide arc around the whole mask instead of about
             itself. */
          /* The seat is a point in the finished, exploded pose; the part lives
             in its clump, so the seat comes back into the clump's own frame
             before it is blended with where the part sits assembled. (Blend the
             two in root space instead and every parked system is pulled down by
             its clump's offset — the electronics drop a tier the moment the
             frame is selected.) */
          seatScratch.copy(entry.centre)
          if (entry.seat) {
            seatScratch.copy(entry.seat).sub(restOf(entry.clump))
            if (narrow && entry.seatOrigin) {
              const cx = entry.seatOrigin.x - restOf(entry.clump).x
              seatScratch.x = cx + (seatScratch.x - cx) * NARROW_FAN
            }
            seatScratch.sub(entry.centre).multiplyScalar(amount).add(entry.centre)
          }

          /* The pack authors a rotation on some parts; the fan's turn is applied
             on top of it rather than replacing it. */
          let turn = null
          if (entry.yaw) turn = yawQuat.setFromAxisAngle(UP_AXIS, entry.yaw * amount)
          else if (entry.spin) turn = spinQuat.setFromAxisAngle(ROLL_AXIS, entry.spin * amount)
          if (turn) entry.node.quaternion.copy(entry.homeQuat).multiply(turn)
          else entry.node.quaternion.copy(entry.homeQuat)

          /* Put the rotated part so that its centre lands on the seat — in the
             mask's own space. A seat is a root-space point, and the part lives
             in its clump, which is displaced by the explosion (the shell's
             clump sits 28 mm forward of the plates' once the frame has shut);
             without taking that back out, the cards would sit on planes 56 mm
             apart even though their seats are co-planar. */
          geoScratch.copy(entry.geoCentre).applyQuaternion(entry.node.quaternion)
          entry.node.position.copy(seatScratch).sub(geoScratch)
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
          const travel = entry.seat
            ? {
                x: (entry.seat.x - entry.centre.x) * amount,
                y: (entry.seat.y - entry.centre.y) * amount,
                z: (entry.seat.z - entry.centre.z) * amount,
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
