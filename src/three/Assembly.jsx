import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { SHOWCASE_URL } from '@/lib/assets'
import { showcasePointer, showcaseState } from '@/lib/showcase'
import { prepareStudioModel } from '@/lib/studioModel'

/**
 * The mask, apart — one sandwich, three systems.
 *
 * The explosion itself is `studioModel.js`'s: five clumps, each travelling a
 * straight line, driven by a named phase of the scroll. This file is the pose
 * around it — the turn that ends facing the reader, and the framing.
 *
 * The turn is the section's arrival gesture, and it is not decoration: the pack
 * is authored three-quarter, and a teardown read from three-quarter is a stack
 * of overlaps. Facing the reader, slightly tipped down, every tier is a
 * rectangle in its own row — which is what the hamburger at the end is for.
 *
 * Selection is a toggle, never a hover: a hover-expand moves the geometry out
 * from under the pointer and flickers itself off.
 */

/** Assembled width, in stage units. Small on purpose: the exploded stack is
 *  more than twice the mask's height, and the pool of light the section stands
 *  the mask in is a fixed height above the floor — a larger world scale would
 *  push the bottom row through it. The camera solves its own distance, so the
 *  diagram still fills the frame. */
const WIDTH = 1.0

/** The pose at the start of the section: three-quarter, so the mask reads as a
 *  volume while the drawing sheet is still being pulled away. */
const YAW_START = -1.28
/** … and the pose it turns to: facing the reader, four degrees off square so
 *  the cheeks keep a little depth, tipped down so the rows of the stack are
 *  seen slightly from above. */
const YAW_END = 0
const PITCH = 0.3

const DIST_MIN = 2.8
const DIST_MAX = 30
/* The content is fitted into the right-hand part of the frame, so the copy
   column (and the panel that replaces it) keeps its side. Values are half
   extents in NDC. */
const FIT_X = 0.62
const FIT_Y = 0.88
const CENTRE_U = 0.32
const FIT_X_NARROW = 0.94
const FIT_Y_NARROW = 0.62
/* On portrait the copy takes the top of the frame, so the object lives low. */
const CENTRE_V = -0.3

/** How fast a system opens or closes after a click. */
const OPEN_RATE = 6
const PICK_MS = 90

export default function Assembly() {
  return (
    <Suspense fallback={null}>
      <Teardown />
    </Suspense>
  )
}

function Teardown() {
  const { scene } = useGLTF(SHOWCASE_URL)
  const { camera } = useThree()

  /* The pack's own Explode clip is deliberately unused: its per-part vectors are
     what made this section look like debris. */
  const model = useMemo(() => prepareStudioModel(scene.clone(true)), [scene])

  const scale = WIDTH * model.scale

  useEffect(() => {
    if (import.meta.env.DEV) window.__teardown = model
    markModelReady()
  }, [model])

  const tilt = useRef(null)
  const frame = useRef(null)
  const centre = useRef(null)

  /* Per-system open amount, eased; the map `place()` reads. */
  const open = useRef(new Map(model.groups.map((g) => [g.id, 0])))
  /* Framing reads a map that is always shut. Opening a system moves parts
     outward, and if the camera solved for that the whole stack would zoom out
     and slide every time the pointer crossed a part — so the distance is a
     function of scroll alone, and the fans are sized to stay inside it. */
  const closed = useMemo(() => new Map(model.groups.map((g) => [g.id, 0])), [model])
  const hover = useRef(null)
  const box = useMemo(() => new THREE.Box3(), [])
  const pick = useRef({ x: -9, y: -9, at: 0 })

  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const pose = useMemo(() => new THREE.Matrix4(), [])
  const temp = useMemo(() => new THREE.Matrix4(), [])
  const poseEuler = useMemo(() => new THREE.Euler(), [])
  const probe = useMemo(() => new THREE.Vector3(), [])
  const ndc = useMemo(() => new THREE.Vector2(), [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const phase = showcaseState.phase
    const selected = showcaseState.selected
    const aspect = camera.aspect
    const narrow = aspect < 1.05

    /* --- the explosion, and the layers a part opens ----------------------- */
    let settling = false
    for (const group of model.groups) {
      const target = group.id === selected ? 1 : 0
      const was = open.current.get(group.id) ?? 0
      const next = was + (target - was) * (1 - Math.exp(-OPEN_RATE * dt))
      open.current.set(group.id, next)
      if (Math.abs(target - next) > 0.02) settling = true
    }
    model.place(phase, open.current, narrow)
    model.setHighlight(showcaseState.selected)

    /* The turn: three-quarter → facing the reader, finished before the first
       clump leaves. `turn` is scroll, so scrolling back turns it back. */
    const yaw = YAW_START + (YAW_END - YAW_START) * showcaseState.turn
    if (tilt.current) tilt.current.rotation.set(PITCH, yaw, 0)

    /* --- framing: the arrangement that is on screen right now ------------- */
    model.boxFor(phase, closed, box, narrow)
    const middle = box.getCenter(new THREE.Vector3()).multiplyScalar(scale)

    /* The assembly's own centre is removed inside the pose, so the pose turns
       about the middle of the stack rather than about the pack's origin. */
    if (centre.current) centre.current.position.set(-middle.x, -middle.y, -middle.z)

    /* Project the box's corners through the real pose and solve the distance —
       two perspective passes, because a stack that is deep as well as tall does
       not fit the flat tan() approximation and loses its corner. */
    const halfV = (camera.fov * Math.PI) / 360
    const halfH = Math.atan(Math.tan(halfV) * aspect)
    const fx = narrow ? FIT_X_NARROW : FIT_X
    const fy = narrow ? FIT_Y_NARROW : FIT_Y

    pose.makeRotationFromEuler(poseEuler.set(PITCH, yaw, 0, 'XYZ'))
    pose.multiply(temp.makeTranslation(-middle.x, -middle.y, -middle.z))
    pose.multiply(temp.makeScale(scale, scale, scale))

    const tanH = Math.tan(halfH)
    const tanV = Math.tan(halfV)
    const measure = (distance) => {
      let maxX = 0
      let maxY = 0
      for (let i = 0; i < 8; i++) {
        probe.set(
          i & 1 ? box.max.x : box.min.x,
          i & 2 ? box.max.y : box.min.y,
          i & 4 ? box.max.z : box.min.z,
        )
        probe.applyMatrix4(pose)
        const depth = distance - probe.z
        if (depth < 0.001) return { maxX: Infinity, maxY: Infinity }
        const u = probe.x / depth / tanH
        const v = probe.y / depth / tanV
        maxX = Math.max(maxX, Math.abs(u))
        maxY = Math.max(maxY, Math.abs(v))
      }
      return { maxX, maxY }
    }

    let distance = 8
    for (let pass = 0; pass < 6; pass++) {
      const seen = measure(distance)
      const need = Math.max(seen.maxX / fx, seen.maxY / fy)
      if (!Number.isFinite(need)) {
        distance = DIST_MAX
        break
      }
      const next = THREE.MathUtils.clamp(distance * need, DIST_MIN, DIST_MAX)
      if (Math.abs(next - distance) < 0.005) {
        distance = next
        break
      }
      distance = next
    }

    camera.position.set(0, 0, distance)
    camera.lookAt(0, 0, 0)

    /* Off-centre so the copy column keeps its side of the frame. */
    const restX = narrow ? 0 : CENTRE_U * tanH * distance
    const restY = narrow ? CENTRE_V * tanV * distance : 0
    if (frame.current) frame.current.position.set(restX, restY, 0)

    /* --- picking: the pointer only changes the cursor ---------------------- */
    if (showcaseState.groups > 0.3 && showcasePointer.inside && !settling) {
      const now = performance.now()
      const moved =
        Math.abs(showcasePointer.x - pick.current.x) > 0.004 ||
        Math.abs(showcasePointer.y - pick.current.y) > 0.004
      if (moved && now - pick.current.at > PICK_MS) {
        pick.current.x = showcasePointer.x
        pick.current.y = showcasePointer.y
        pick.current.at = now
        ndc.set(showcasePointer.x, showcasePointer.y)
        raycaster.setFromCamera(ndc, camera)
        const hit = raycaster.intersectObjects(model.meshes, false)[0]
        hover.current = hit ? model.groupOf(hit.object.userData.partId) : null
        showcaseState.hover = hover.current
        showcaseState.hoverPart = hit ? hit.object.userData.partId : null
      }
    } else if (showcaseState.hover || showcaseState.hoverPart) {
      hover.current = null
      showcaseState.hover = null
      showcaseState.hoverPart = null
    }

    if (showcaseState.pickRequest) {
      showcaseState.pickRequest = false
      ndc.set(showcasePointer.x, showcasePointer.y)
      raycaster.setFromCamera(ndc, camera)
      const hit = raycaster.intersectObjects(model.meshes, false)[0]
      hover.current = hit ? model.groupOf(hit.object.userData.partId) : null
      showcaseState.hover = hover.current
      showcaseState.hoverPart = hit ? hit.object.userData.partId : null
    }
  })

  return (
    <group ref={frame}>
      <group ref={tilt} rotation={[PITCH, YAW_START, 0]}>
        <group ref={centre}>
          <group scale={scale}>
            <primitive object={model.wrapper} />
          </group>
        </group>
      </group>
    </group>
  )
}

useGLTF.preload(SHOWCASE_URL)
