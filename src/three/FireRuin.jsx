import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  BLOB_FRAGMENT,
  BLOB_VERTEX,
  EMBER_FRAGMENT,
  EMBER_VERTEX,
  FIRE_FRAGMENT,
  FIRE_VERTEX,
  PLUME_FRAGMENT,
  PLUME_VERTEX,
} from '@/three/roomShaders'

import { roomClock, viewState } from '@/lib/viewState'

/**
 * Fire in the street.
 *
 * Note on uniforms: R3F clones the `uniforms` prop, so a material can never
 * hold a reference to the shared clock objects. Each material pulls the values
 * from `roomClock` in its own frame callback instead.
 *
 * The fire is crossed quads per tongue — from a fixed camera a few rotated
 * planes read as one body — and several tongues of different sizes, because a
 * single cluster is a single silhouette and reads as a cone. They are
 * alpha-blended, not additive: the room is paper, and paper plus orange is
 * still paper. The light the fire throws is a *multiply* halo on the wall and
 * floor, which tints the paper instead of trying to brighten it.
 *
 * Where the tongues sit is a prop (`sites`): a building fire climbs out of a
 * window and over a roof, which is a different arrangement from a fire in a
 * courtyard, and the geometry should say which one is happening.
 */

// Four crossed quads. From a fixed camera most of a larger fan is either
// edge-on or hidden behind the others, and every one of them is overdraw in
// the fragment shader — but three tongues were not enough to read as a real
// fire, and a fire that reads as three orange leaves is a diagram of one.
const FLAME_ANGLES = [0, 45, 90, 135]
const FLAME_SCALES = [1, 0.78, 1.16, 0.7]

function Flame({ position = [0, 0, 0], scale, seed, speed, angle }) {
  const material = useRef(null)
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uSeed: { value: seed },
      uSpeed: { value: speed },
    }),
    [seed, speed],
  )

  useFrame(() => {
    const mat = material.current
    if (!mat) return
    mat.uniforms.uTime.value = roomClock.time.value
    mat.uniforms.uIntensity.value = roomClock.intensity.value
  })

  // The plane is centred, so lift it by half its height: `position` is the
  // point on the ground where the flame is rooted. Wider than tall enough to
  // read as a body of fire rather than as a jet: a 1:1.9 tongue at window scale
  // is a vertical line.
  const halfHeight = (scale * 1.7) / 2

  return (
    <mesh
      position={[position[0], position[1] + halfHeight, position[2]]}
      rotation={[0, (angle * Math.PI) / 180, 0]}
      scale={[scale * 0.85, scale * 1.7, scale]}
      frustumCulled={false}
    >
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={material}
        vertexShader={FIRE_VERTEX}
        fragmentShader={FIRE_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  )
}

function FlameCluster({ position = [0, 0, 0], scale = 0.5, seed = 0 }) {
  return (
    <group position={position}>
      {FLAME_ANGLES.map((angle, index) => (
        <Flame
          key={angle}
          angle={angle}
          seed={seed + index * 1.37}
          speed={0.85 + (index % 3) * 0.16}
          scale={scale * FLAME_SCALES[index]}
        />
      ))}
    </group>
  )
}

/** Sparks: one draw call, animated entirely in the vertex shader. */

/* A deterministic hash rather than Math.random: the same sparks every mount,
   and a render phase with no impure calls in it. */
const rand = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453
  return x - Math.floor(x)
}

function Embers({ count = 90, spread = 1.1, height = 2.6, radius = 0.34, position = [0, 0, 0] }) {
  const material = useRef(null)

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const a = rand(i * 3.7 + 1.1) * Math.PI * 2
      const r = Math.sqrt(rand(i * 5.3 + 2.9)) * radius
      pos[i * 3] = Math.cos(a) * r
      pos[i * 3 + 1] = rand(i * 7.1 + 0.3) * 0.3
      pos[i * 3 + 2] = Math.sin(a) * r * 0.7
      seed[i * 3] = rand(i * 11.3 + 4.7)
      seed[i * 3 + 1] = 0.55 + rand(i * 13.9 + 6.1) * 0.95
      seed[i * 3 + 2] = 0.5 + rand(i * 17.7 + 8.3) * 1.5
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3))
    return g
  }, [count, radius])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uSpread: { value: spread },
      uHeight: { value: height },
    }),
    [spread, height],
  )

  useFrame(() => {
    const mat = material.current
    if (!mat) return
    mat.uniforms.uTime.value = roomClock.time.value
    mat.uniforms.uOpacity.value = roomClock.intensity.value * 0.9
  })

  return (
    <points geometry={geometry} position={position} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        vertexShader={EMBER_VERTEX}
        fragmentShader={EMBER_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  )
}

function Plume({ width = 3.4, height = 5, position = [0, 0, 0], seed = 0, weight = 0.8 }) {
  const material = useRef(null)
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uOpacity: { value: 0 }, uSeed: { value: seed } }),
    [seed],
  )

  useFrame(() => {
    const mat = material.current
    if (!mat) return
    mat.uniforms.uTime.value = roomClock.time.value
    mat.uniforms.uOpacity.value = roomClock.reveal.value * weight
  })

  return (
    <mesh position={position} frustumCulled={false}>
      <planeGeometry args={[width, height]} />
      <shaderMaterial
        ref={material}
        vertexShader={PLUME_VERTEX}
        fragmentShader={PLUME_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}

function GroundPatch({ color = '#c4551f' }) {
  const material = useRef(null)
  const uniforms = useMemo(
    () => ({ uOpacity: { value: 0 }, uColor: { value: new THREE.Color(color) } }),
    [color],
  )

  useFrame(() => {
    if (material.current) {
      material.current.uniforms.uOpacity.value = roomClock.reveal.value * 0.4
    }
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
      <planeGeometry args={[3, 3]} />
      <shaderMaterial
        ref={material}
        vertexShader={BLOB_VERTEX}
        fragmentShader={BLOB_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  )
}

/** Default arrangement: a ground fire. */
const GROUND_SITES = [
  { position: [0, 0, 0.06], scale: 1, seed: 0.4 },
  { position: [-0.42, 0, 0.3], scale: 0.56, seed: 3.9 },
  { position: [0.36, 0, 0.18], scale: 0.42, seed: 7.1 },
  { position: [-0.14, 0, -0.3], scale: 0.72, seed: 11.3 },
]

const GROUND_PLUMES = [
  { position: [-0.55, 2.7, -1.9], width: 5.4, height: 5.8, seed: 2.4, weight: 0.38 },
  { position: [-0.25, 2.2, -1.2], width: 3.1, height: 4.6, seed: 8.6, weight: 0.56 },
]

export default function FireRuin({
  position = [0, 0, 0],
  scale = 1,
  reducedMotion = false,
  sites = GROUND_SITES,
  plumes = GROUND_PLUMES,
  ground = true,
  lightAt = [0.1, 0.9, 0.8],
  lightGain = 1,
}) {
  const lamp = useRef(null)
  const local = useRef({ time: 0 })

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    local.current.time += dt * (reducedMotion ? 0.25 : 1)

    roomClock.time.value = local.current.time

    // Fire lights as the room comes in, and swells through the reveal so it
    // has a beat of its own instead of arriving statically.
    const reveal = viewState.roomReveal
    const content = viewState.roomContent
    roomClock.reveal.value = reveal * 0.92
    roomClock.intensity.value = reveal * (0.6 + content * 0.4)

    if (lamp.current) {
      // Firelight is not a sine wave: two incommensurate rates plus a slow
      // breath, so it never settles into a visible rhythm. `lightGain` scales
      // the whole lamp with the group: a street built at half size would
      // otherwise be lit from four times closer and blow out to white.
      const t = local.current.time
      lamp.current.intensity =
        reveal *
        lightGain *
        (9.5 + Math.sin(t * 9.3) * 2.4 + Math.sin(t * 21.7) * 1.1 + Math.sin(t * 2.3) * 0.9)
    }
  })

  return (
    <group position={position} scale={scale}>
      {ground && <GroundPatch />}

      {/* Smoke first: it sits behind the structure, so the building occludes the
          base of the column the way a real fire would. */}
      {plumes.map((plume) => (
        <Plume key={plume.seed} {...plume} />
      ))}

      {sites.map((site) => (
        <group key={site.seed}>
          <FlameCluster {...site} />
          <Embers
            position={site.position}
            radius={site.scale * 0.42}
            spread={site.scale * 1.5}
            height={site.scale * 3.4}
            count={Math.round(16 + site.scale * 30)}
          />
        </group>
      ))}

      {/* Warm bounce onto the street — the room is otherwise dead paper. */}
      <pointLight
        ref={lamp}
        position={lightAt}
        color="#ff8a3d"
        distance={9}
        decay={2}
        intensity={0}
      />
    </group>
  )
}
