import { Suspense, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import GridPlane from '@/three/Grid'
import ContactShadow from '@/three/ContactShadow'
import Street from '@/three/Street'
import { STREET_FIRE } from '@/lib/street'
import FireRuin from '@/three/FireRuin'
import IsoText from '@/three/IsoText'
import { roomCopy } from '@/content'
import { viewState } from '@/lib/viewState'

/**
 * The white room.
 *
 * Everything is placed from screen fractions (see `docs/LAYOUTS.md`), never from
 * world guesses: the camera is fixed, so a fraction of the stage is a known
 * world height, and the type, the street and the DOM plate are all laid out
 * against the same numbers. Move a fraction here and the composition moves as
 * one.
 *
 * The camera is also the transition: while the paper is still sweeping up over
 * the hero it sits close on the burning block, then pulls back to the wide shot
 * as the studio settles. `viewState.zoom` is 1 at the close shot, 0 at the wide.
 */

/** Stage geometry, from which every other position is derived. */
const FOV = 30
const WIDE_POS = [0, 1.45, 9]
const WIDE_AT = [0, 1.3, 0]

/** Height of the frame at the depth the composition sits at (z = 0). */
const VIS_H = 2 * WIDE_POS[2] * Math.tan((FOV / 2) * (Math.PI / 180))

/** Screen fraction (0 top) → world y. */
const yAt = (f) => WIDE_AT[1] + (0.5 - f) * VIS_H
/** Screen fraction (0 left) → world x, for a 16:10 stage. */
const xAt = (f) => (f - 0.5) * VIS_H * 1.6

/**
 * The composition is scaled about this height on narrow frames, so a portrait
 * stage shrinks the whole room toward its middle instead of cropping it.
 */
const CENTRE_Y = 1.35

function layout(aspect) {
  const narrow = aspect < 1.05
  const fit = narrow ? 0.46 : Math.min(1, Math.max(0.72, aspect / 1.6))
  return {
    narrow,
    fit,
    // Street: centred at 27 % of the width, standing on the floor.
    streetX: narrow ? 0 : xAt(0.27),
    streetW: narrow ? 2.6 : 4.5,
    // Type column: 60 % → 96 %, so its centre is 78 % of the width.
    textX: xAt(narrow ? 0.5 : 0.78),
  }
}

/** The camera — close on the block, then wide. One number drives both ends. */
function CameraRig({ closePos, closeAt }) {
  const { camera } = useThree()
  const target = useRef([0, 0, 0])

  useFrame(() => {
    const z = viewState.zoom
    const t = target.current
    camera.position.set(
      WIDE_POS[0] + (closePos[0] - WIDE_POS[0]) * z,
      WIDE_POS[1] + (closePos[1] - WIDE_POS[1]) * z,
      WIDE_POS[2] + (closePos[2] - WIDE_POS[2]) * z,
    )
    t[0] = WIDE_AT[0] + (closeAt[0] - WIDE_AT[0]) * z
    t[1] = WIDE_AT[1] + (closeAt[1] - WIDE_AT[1]) * z
    t[2] = WIDE_AT[2] + (closeAt[2] - WIDE_AT[2]) * z
    camera.lookAt(t[0], t[1], t[2])
    // Keeping the same fov means the projection matrix never changes; the move
    // is a dolly, which reads as depth rather than as a zoom lens.
  })

  return null
}

export default function Room({ reducedMotion = false }) {
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height))
  const { fit, streetX, streetW, textX } = layout(aspect)

  /* The type's baselines come from the same fractions the DOM plate uses:
     `top` is the cap top as a fraction of the stage, `size` the cap height as a
     fraction of it. Text3D sits on its baseline, hence top + size. */
  const lines = useMemo(
    () =>
      roomCopy.lines.map((line) => ({
        text: line.text,
        size: line.size * VIS_H,
        depth: line.size * VIS_H * 0.32,
        // The composition is scaled about CENTRE_Y, so a world y has to be
        // brought back into the group's own frame.
        y: CENTRE_Y + (yAt(line.top + line.size) - CENTRE_Y) / fit,
      })),
    [fit],
  )

  /* The close shot is derived from the street's own numbers, so a portrait
     frame does not push the camera into a wall. */
  const closePos = useMemo(() => [streetX * fit, yAt(0.44), WIDE_POS[2] - 3.3], [streetX, fit])
  const closeAt = useMemo(() => [streetX * fit, yAt(0.6), 0], [streetX, fit])

  /* The fire's position in world space, for the grids: the composition is
     scaled about CENTRE_Y, so the street's base — and therefore the fire —
     moves with `fit`. */
  const fire = useMemo(
    () => ({
      position: [streetX * fit, CENTRE_Y * (1 - fit) + 1.0 * fit, 0.9 * fit],
      radius: 6.6 * Math.max(0.55, fit),
      strength: 0.3,
      tint: '#ff7f36',
    }),
    [streetX, fit],
  )

  const streetScale = streetW / 4.4

  return (
    <>
      <CameraRig closePos={closePos} closeAt={closeAt} />

      <ambientLight intensity={1.05} color="#ffffff" />
      <directionalLight position={[4.5, 7, 5]} intensity={1.6} color="#ffffff" />
      <directionalLight position={[-6, 3.5, 2]} intensity={0.4} color="#dfe4ff" />

      {/* Floor: fades out toward the horizon so it never shows an edge. The
          haze colour makes the paper read as a room with depth. The rules sat
          at ~1.08:1 on the paper, which is a grid you cannot see; they are one
          step darker so the studio keeps its structure at every size. */}
      <GridPlane
        size={[44, 44]}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        axis="xz"
        spacing={0.5}
        fade={[7, 20]}
        base="#f8f6f1"
        haze="#efece4"
        line="#ded9ce"
        lineMajor="#cdc7b8"
        fire={fire}
      />

      {/* The one back wall, meeting the floor exactly on y = 0. */}
      <GridPlane
        size={[44, 22]}
        position={[0, 11, -4]}
        axis="xy"
        spacing={0.5}
        fade={[7, 24]}
        strength={1}
        base="#f8f6f1"
        haze="#efebe2"
        line="#e2ddd1"
        lineMajor="#d2ccbd"
        fire={fire}
      />

      <group position={[0, CENTRE_Y, 0]} scale={fit}>
        <group position={[0, -CENTRE_Y, 0]}>
          <ContactShadow
            position={[streetX / fit, 0.002, 0.4]}
            size={5.6}
            opacity={0.22}
            scale={[1.15, 0.85]}
          />
          <Street position={[streetX / fit, 0, 0.4]} width={streetW} />
          <FireRuin
            position={[streetX / fit, 0, 0.4]}
            scale={streetScale}
            reducedMotion={reducedMotion}
            lightGain={(fit * streetScale) * (fit * streetScale)}
            sites={STREET_FIRE}
            plumes={[
              { position: [-0.52, 4.3, -0.85], width: 5.8, height: 9.2, seed: 2.4, weight: 0.62 },
              { position: [0.2, 3.5, 0.02], width: 3.6, height: 7.4, seed: 8.6, weight: 0.8 },
              { position: [0.92, 2.6, -0.35], width: 2.6, height: 5.6, seed: 14.2, weight: 0.48 },
            ]}
            ground={false}
            lightAt={[0, 1.1, 1.3]}
          />
          <Suspense fallback={null}>
            <IsoText position={[textX / fit, 0, 0]} lines={lines} />
          </Suspense>
        </group>
      </group>
    </>
  )
}
