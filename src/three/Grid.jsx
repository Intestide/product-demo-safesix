import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { GRID_FRAGMENT, GRID_VERTEX } from '@/three/roomShaders'
import { roomClock } from '@/lib/viewState'

/**
 * A single gridded plane — used for the floor (`axis="xz"`) and the one back
 * wall (`axis="xy"`). The grid is drawn in the shader so the line weight stays
 * one pixel at any depth and the plane can fade out instead of ending on an
 * edge.
 *
 * `fire` lights the surface from a point in world space. The fire itself is
 * orange quads in the middle of the room and a single warm point light on the
 * ruin; neither can touch the paper, because a white surface has nowhere to go
 * brighter. The light is therefore painted *into* the surface — tinted toward
 * the flame colour, with the same beat as the flames.
 */
export default function GridPlane({
  size = [40, 40],
  position = [0, 0, 0],
  // An array, not a number: R3F turns a scalar `rotation` into NaN.
  rotation = [0, 0, 0],
  axis = 'xz',
  spacing = 0.5,
  fade = [6, 16],
  strength = 1,
  base = '#FFFDF8',
  haze = null,
  line = '#E0D9CB',
  lineMajor = '#C9C1B0',
  fire = null,
  /* A shared `{ value }` the owner writes each frame: 0 hides the plane, 1
     draws it opaque. Section 3 uses it to fade the ink up out of its sheet. */
  dim = null,
}) {
  const material = useRef(null)
  const uniforms = useMemo(
    () => ({
      /* The fragment shader writes its colour straight out, with no output
         pass, so the hex has to go up as sRGB rather than linear — otherwise
         a #101C35 ground renders as near-black. */
      uBase: { value: new THREE.Color(base).convertLinearToSRGB() },
      uHaze: { value: new THREE.Color(haze ?? base).convertLinearToSRGB() },
      uLine: { value: new THREE.Color(line).convertLinearToSRGB() },
      uLineMajor: { value: new THREE.Color(lineMajor).convertLinearToSRGB() },
      uSpacing: { value: spacing },
      uFade: { value: new THREE.Vector2(fade[0], fade[1]) },
      uStrength: { value: strength },
      uAxis: { value: axis === 'xy' ? 1 : 0 },
      uFirePos: { value: new THREE.Vector3(...(fire?.position ?? [0, 0, 0])) },
      uFireTint: { value: new THREE.Color(fire?.tint ?? '#ffa063') },
      uFireGlow: { value: 0 },
      uFireRadius: { value: fire?.radius ?? 8 },
      uOpacity: { value: dim ? dim.value : 1 },
    }),
    [base, haze, line, lineMajor, spacing, fade, strength, axis, fire, dim],
  )

  useFrame(() => {
    if (!material.current) return
    if (dim) material.current.uniforms.uOpacity.value = dim.value
    if (!fire) return
    const t = roomClock.time.value
    // Two incommensurate rates, the same ones the flames flicker on, so the
    // light on the paper and the fire in the middle beat together.
    const beat = 0.9 + Math.sin(t * 9.1) * 0.07 + Math.sin(t * 21.3) * 0.045
    material.current.uniforms.uFireGlow.value =
      roomClock.intensity.value * (fire.strength ?? 0.8) * beat
  })

  return (
    <mesh position={position} rotation={rotation} frustumCulled={false}>
      <planeGeometry args={size} />
      <shaderMaterial
        ref={material}
        vertexShader={GRID_VERTEX}
        fragmentShader={GRID_FRAGMENT}
        uniforms={uniforms}
        transparent={Boolean(dim)}
        toneMapped={false}
      />
    </mesh>
  )
}
