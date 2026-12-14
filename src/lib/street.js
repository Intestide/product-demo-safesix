import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * The street's geometry, as data.
 *
 * Built from boxes rather than imported. The previous asset was a Kenney city
 * block: right shape, wrong look — its windows live in a 128 px colour atlas, so
 * with the texture it read as a plastic toy and without it the blocks became
 * blank boxes. The studio look this section had before (one flat concrete grey,
 * no texture, flat shading) only works when the openings are *geometry*.
 *
 * So each block is a real facade: a spandrel under every window, a lintel over
 * it, piers between them, a recessed pane and a dark interior behind. One block
 * is ~1.2k triangles and the whole street merges into three draw calls.
 *
 * This module holds the numbers so the component stays a component (fast
 * refresh) — and so the fire can be placed from the same data that places the
 * windows: a flame can never end up in front of a wall instead of inside an
 * opening.
 */

const BAY = 0.62
const FLOOR = 0.62
const WINDOW_W = 0.3
const WINDOW_H = 0.34
const SILL = 0.16
const WALL = 0.16

export const STREET_COLORS = {
  concrete: '#a8a8a3',
  interior: '#1d2024',
  glass: '#39414b',
}

/**
 * The blocks, in one list.
 *
 * `main` faces the camera square on and is the one on fire. The others deepen
 * the frame: a taller block behind its shoulder, a lower block closing the left,
 * and a long low block three deep that is only ever a silhouette.
 */
export const BLOCKS = [
  { id: 'main', bays: 3, floors: 3, depth: 0.9, x: 0, z: 0, rot: 0 },
  { id: 'right', bays: 2, floors: 4, depth: 0.8, x: 1.5, z: -0.55, rot: -0.04 },
  { id: 'left', bays: 2, floors: 2, depth: 0.8, x: -1.52, z: 0.22, rot: 0.07 },
  { id: 'far', bays: 4, floors: 4, depth: 0.8, x: 0.55, z: -3.1, rot: 0.02 },
]

/** Openings that are burning, on the main block: [bay, floor]. */
const BURNING = [
  [0, 0],
  [1, 0],
  [2, 0],
  [2, 1],
  [1, 2],
]

function box(list, w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d)
  g.translate(x, y, z)
  list.push(g)
}

function blockGeometry({ bays, floors, depth }) {
  const width = bays * BAY
  const height = floors * FLOOR
  const zFront = depth / 2 - WALL / 2
  const solid = []
  const dark = []
  const glass = []

  for (let f = 0; f < floors; f++) {
    const base = f * FLOOR
    // Spandrel under the windows, lintel over them: full width, so the floor
    // lines read across the block.
    box(solid, width, SILL, WALL, 0, base + SILL / 2, zFront)
    const head = FLOOR - SILL - WINDOW_H
    box(solid, width, head, WALL, 0, base + SILL + WINDOW_H + head / 2, zFront)

    for (let b = 0; b < bays; b++) {
      const cx = -width / 2 + (b + 0.5) * BAY
      const pier = (BAY - WINDOW_W) / 2
      // Piers either side of each opening; neighbouring bays abut, so together
      // they form the wall between two windows.
      box(solid, pier, WINDOW_H, WALL, cx - (WINDOW_W + pier) / 2, base + SILL + WINDOW_H / 2, zFront)
      box(solid, pier, WINDOW_H, WALL, cx + (WINDOW_W + pier) / 2, base + SILL + WINDOW_H / 2, zFront)
      // The sill: a ledge proud of the facade. Without it a head-on view shows
      // the opening as a flat dark rectangle; with it the window has an edge,
      // and the light from the top right draws a line under every one.
      box(solid, WINDOW_W + 0.08, 0.035, WALL + 0.06, cx, base + SILL - 0.017, zFront)
      // A pane set back inside the reveal: the reason an opening reads as a
      // window and not as a hole in a card.
      box(glass, WINDOW_W - 0.02, WINDOW_H - 0.02, 0.02, cx, base + SILL + WINDOW_H / 2, zFront - 0.09)
    }
  }

  box(solid, WALL, height, depth, -width / 2 + WALL / 2, height / 2, 0)
  box(solid, WALL, height, depth, width / 2 - WALL / 2, height / 2, 0)
  box(dark, width - WALL * 2, height, depth - WALL * 2, 0, height / 2, -WALL * 0.5)

  // Roof: slab, parapet, stair head, water tank.
  box(solid, width + 0.06, 0.06, depth + 0.06, 0, height + 0.03, 0)
  const p = 0.05
  const ph = 0.14
  box(solid, width + 0.06, ph, p, 0, height + ph / 2, depth / 2)
  box(solid, width + 0.06, ph, p, 0, height + ph / 2, -depth / 2)
  box(solid, p, ph, depth, width / 2, height + ph / 2, 0)
  box(solid, p, ph, depth, -width / 2, height + ph / 2, 0)
  box(solid, 0.5, 0.4, 0.42, width * 0.18, height + 0.2, -depth * 0.12)
  box(solid, 0.34, 0.26, 0.34, -width * 0.28, height + 0.13, depth * 0.1)
  box(solid, 0.36, 0.03, 0.36, -width * 0.28, height + 0.27, depth * 0.1)

  return { solid, dark, glass }
}

/** Window centres of the main block, for the fire, in the street's own frame. */
function fireSites() {
  const main = BLOCKS[0]
  const width = main.bays * BAY
  const height = main.floors * FLOOR
  const z = main.depth / 2 + 0.06

  const windows = BURNING.map(([bay, floor], i) => ({
    // Rooted at the sill, so the flame comes out of the glass and up the wall
    // above it — a window fire that only fills its own opening reads as a lamp.
    position: [-width / 2 + (bay + 0.5) * BAY, floor * FLOOR + SILL + 0.02, z],
    scale: 0.52 + (i % 3) * 0.1,
    seed: 3.1 + i * 4.7,
  }))

  /* And the roof: the fire the windows are feeding has arrived upstairs, which
     is what makes it read as a building fire rather than as a lit facade. */
  const roof = [
    { position: [width * 0.02, height + 0.02, main.depth * 0.1], scale: 0.95, seed: 41.7 },
    { position: [-width * 0.34, height + 0.02, main.depth * 0.24], scale: 0.6, seed: 47.3 },
  ]

  return [...windows, ...roof]
}

export const STREET_FIRE = fireSites()

/**
 * The whole street as one group of three merged meshes.
 *
 * Returned as a factory because each scene wants its own instance: the room
 * builds one, and a second reference scene can be built without sharing
 * geometry between two WebGL contexts.
 */
export function createStreet() {
  const groups = { solid: [], dark: [], glass: [] }

  for (const b of BLOCKS) {
    const g = blockGeometry(b)
    const m = new THREE.Matrix4().makeRotationY(b.rot)
    m.setPosition(b.x, 0, b.z)
    for (const key of ['solid', 'dark', 'glass']) {
      for (const geo of g[key]) {
        geo.applyMatrix4(m)
        groups[key].push(geo)
      }
    }
  }

  const material = (color, extra = {}) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.95,
      metalness: 0,
      flatShading: true,
      ...extra,
    })

  const root = new THREE.Group()
  root.add(new THREE.Mesh(mergeGeometries(groups.solid, false), material(STREET_COLORS.concrete)))
  root.add(
    new THREE.Mesh(
      mergeGeometries(groups.dark, false),
      material(STREET_COLORS.interior, { roughness: 1 }),
    ),
  )
  root.add(
    new THREE.Mesh(
      mergeGeometries(groups.glass, false),
      material(STREET_COLORS.glass, { roughness: 0.35, metalness: 0.15 }),
    ),
  )
  return root
}
