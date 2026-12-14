import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { showcaseState } from '@/lib/showcase'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import GridPlane from '@/three/Grid'
import Assembly from '@/three/Assembly'

/**
 * The drafting table — section 3's stage.
 *
 * Deliberately a different room from section 2. The paper there is a studio you
 * would present in; this is the surface a mask is taken apart on: near-black
 * paper, a hairline grid in cold ink, and one pool of light under the product
 * so the dark shell has something to sit on. The lime rim is the only colour
 * that is not a value, which is what keeps the diagram reading as a drawing.
 *
 * `flat` keeps the values exactly as authored — ACES would lift the blacks.
 * Demand until the section is on screen: the shaders compile while the reader
 * is still in the room above, so the first frame they see is already rendered.
 */

const POOL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/** A soft additive pool of light under the product: no geometry edge, ever. */
const POOL_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform vec3 uColor;
  uniform float uOpacity;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d = length(p);
    float halo = exp(-d * d * 2.4) * 0.72 + exp(-d * 4.4) * 0.28;
    halo *= smoothstep(1.0, 0.6, d);
    gl_FragColor = vec4(uColor, clamp(halo * uOpacity, 0.0, 1.0));
  }
`

function StudioPool({
  position = [0, -0.9, 0],
  color = '#4e6a8e',
  opacity = 0.55,
  dim = null,
}) {
  const uniforms = useMemo(
    () => ({ uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0 } }),
    [color],
  )

  /* Written through the material, not through the uniforms object: R3F clones
     the uniforms prop, so the object the hook returns is not the one on the
     material. */
  const material = useRef(null)

  useFrame(() => {
    if (material.current) {
      material.current.uniforms.uOpacity.value = opacity * (dim ? dim.value : 1)
    }
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={position} renderOrder={-1}>
      <planeGeometry args={[7, 7]} />
      <shaderMaterial
        ref={material}
        vertexShader={POOL_VERTEX}
        fragmentShader={POOL_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  )
}

/**
 * The ink, as one value: 0 while section 2's drawing sheet is still covering the
 * stage, 1 once it has been pulled away. Every surface but the model reads it,
 * so the paper shows through the room instead of the room being painted over it.
 */
const ink = { value: 0 }

function Ink({ children }) {
  useFrame(() => {
    /* Held at nothing until the sheet is most of the way gone: the paper must
       stay paper while it is being pulled, and the ink arrive after it, not
       through it. */
    const lift = showcaseState.lift
    ink.value = lift < 0.45 ? 0 : Math.min(1, (lift - 0.45) / 0.5)
  })
  return children
}

export default function ShowcaseScene({ active = false }) {
  return (
    <div className="showcase__canvas" aria-hidden="true">
      <Canvas
        flat
        frameloop={active ? 'always' : 'demand'}
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.15, 6.2], fov: 30, near: 0.1, far: 60 }}
        gl={{ alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'default' }}
        style={{ background: 'transparent', pointerEvents: 'none' }}
        onCreated={({ camera, gl, scene, invalidate }) => {
          camera.lookAt(0, 0, 0)
          camera.updateProjectionMatrix()
          if (import.meta.env.DEV) window.__showcase = { camera, gl, scene }

          /* A generated room environment, so the model's metals (satin rim,
             gold contacts, battery foil) have something to reflect. Without it
             every metalness above zero renders black on this dark stage. The
             intensity is low: this is a fill for form, not a second key light. */
          const pmrem = new THREE.PMREMGenerator(gl)
          scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
          scene.environmentIntensity = 0.5
          pmrem.dispose()

          const canvas = gl.domElement
          canvas.addEventListener('webglcontextlost', (event) => {
            event.preventDefault()
            console.warn('[showcase] WebGL context lost')
          })
          canvas.addEventListener('webglcontextrestored', () => invalidate())

          invalidate()
        }}
      >
        {/* No background colour: the stage behind the canvas is the ink, and the
            drawing sheet sits between the two. An opaque clear here would hide
            the sheet the section's transition is about. */}
        <ambientLight intensity={0.5} color="#dfe7f5" />
        {/* Key — cool, high right. The shell is dark; this is what models it. */}
        <directionalLight position={[4.5, 6.5, 5]} intensity={2.6} color="#ffffff" />
        {/* Fill — cold, low left, so the shadow side keeps its form. */}
        <directionalLight position={[-5, -1.5, 3.5]} intensity={0.75} color="#9fb4d8" />
        {/* Rim — the accent, from behind, so the shell separates from the ink. */}
        <pointLight position={[-2.6, 1.6, -2.4]} intensity={14} distance={12} color="#c9f31d" />

        <Ink />

        <StudioPool position={[0, -1.295, 0.2]} dim={ink} />

        <GridPlane
          size={[40, 40]}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -1.3, 0]}
          axis="xz"
          spacing={0.5}
          fade={[6, 16]}
          base="#0b0e12"
          haze="#161d26"
          line="#242e3a"
          lineMajor="#3a4a5e"
          strength={1}
          dim={ink}
        />

        <GridPlane
          size={[40, 22]}
          position={[0, 9.1, -4.2]}
          axis="xy"
          spacing={0.5}
          fade={[6, 18]}
          base="#0a0c10"
          haze="#11161d"
          line="#1a2029"
          lineMajor="#252e39"
          strength={1}
          dim={ink}
        />

        <Assembly />
      </Canvas>
    </div>
  )
}
