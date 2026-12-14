import { useMemo, useRef } from 'react'
import { Center, Text3D } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { viewState } from '@/lib/viewState'
import { FONT_URL } from '@/lib/assets'
import { TYPE_FRAGMENT, TYPE_VERTEX } from '@/three/roomShaders'

/**
 * The headline: extruded type, turned on Y so the extrusion reads as depth.
 *
 * The lines arrive as data — `size`, `depth` and `y` are already in world units,
 * computed by `Room.jsx` from the screen fractions in `docs/LAYOUTS.md`. Nothing
 * here knows where it sits on the page, which is what lets the same component
 * serve a 1440-wide stage and a portrait one.
 *
 * The finish is matte and tonal: charcoal faces ruled with a slightly lighter
 * charcoal grid, concrete sides, and a concrete rim. No accent colour and no
 * glow — this is a problem statement on white paper, and the only colour in the
 * frame belongs to the fire. Each line rises into place on its own beat, and the
 * whole block then recedes (`viewState.drift`) while the figures come forward,
 * so the right of the frame has two layers of motion rather than one.
 */

const INK = '#101C35'
const INK_DEEP = '#0C1627'
/** Grid: a lighter ink, not a highlight. */
const LINE = '#2A3A58'
/** The extruded wall of each letter, and the hair rim around it. */
const SIDES = '#7A7266'
const RIM = '#C4B9A4'

/** Rim thickness, as a fraction of the cap height. */
const RIM_SIZE = 0.010

function Line({ line, index, count }) {
  const group = useRef(null)

  /* A short stagger only: the three lines are one headline, and a line that
     arrives two beats after its neighbour reads as a missing line, not as type. */
  const stagger = count > 1 ? (index / count) * 0.08 : 0

  const uniforms = useMemo(
    () => ({
      uInk: { value: new THREE.Color(INK) },
      uInkDeep: { value: new THREE.Color(INK_DEEP) },
      uLine: { value: new THREE.Color(LINE) },
      /* Eight lines per cap height — fine enough to read as a technical
         surface. The third line is too thin for a grid at that density (it
         aliases into a smear), so it is drawn flat: 0 turns the grid off. */
      uSpacing: { value: line.size > 0.04 ? Math.max(line.size * 0.12, 0.003) : 0 },
    }),
    [line.size],
  )

  useFrame(() => {
    const target = group.current
    if (!target) return

    const raw = (viewState.roomContent - stagger) / (1 - stagger || 1)
    const t = THREE.MathUtils.clamp(raw, 0, 1)
    const eased = t * t * (3 - 2 * t)

    // Rises a little as it fades up: the offset is a fraction of its own cap
    // height, so a small line does not travel as far as a large one.
    target.position.y = line.y - (1 - eased) * line.size * 0.35
    target.visible = eased > 0.002
  })

  return (
    <group ref={group} position={[0, line.y, 0]}>
      <Center disableY disableZ>
        {/* Rim: the silhouette expanded outward by a bevel rather than scaled —
            a scale is relative to the line's centre, so the outer letters would
            get a thick edge and the middle ones none. */}
        <Text3D
          font={FONT_URL}
          size={line.size}
          height={line.depth}
          bevelEnabled
          bevelSize={line.size * RIM_SIZE}
          bevelThickness={0}
          bevelSegments={1}
          curveSegments={4}
          position={[0, 0, -line.depth * 0.02]}
        >
          {line.text}
          <meshBasicMaterial color={RIM} />
        </Text3D>

        {/* Face + extrusion. */}
        <Text3D
          font={FONT_URL}
          size={line.size}
          height={line.depth}
          bevelEnabled
          bevelSize={line.size * 0.006}
          bevelThickness={line.depth * 0.18}
          bevelSegments={2}
          curveSegments={5}
        >
          {line.text}
          <shaderMaterial
            attach="material-0"
            vertexShader={TYPE_VERTEX}
            fragmentShader={TYPE_FRAGMENT}
            uniforms={uniforms}
          />
          <meshStandardMaterial
            attach="material-1"
            color={SIDES}
            roughness={0.82}
            metalness={0.05}
          />
        </Text3D>
      </Center>
    </group>
  )
}

export default function IsoText({ position = [0, 0, 0], rotation = [-0.06, -0.17, 0.015], lines }) {
  return (
    <group position={position} rotation={rotation}>
      {lines.map((line, index) => (
        <Line key={line.text} line={line} index={index} count={lines.length} />
      ))}
    </group>
  )
}
