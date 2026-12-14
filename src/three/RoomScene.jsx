import { Canvas } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import Room from '@/three/Room'

/**
 * The room canvas.
 *
 * Opaque, not alpha: the room *is* the new background, so it does not fade —
 * it sweeps up over the hero as a full frame (CSS mask on the layer, driven
 * from the scroll callback in App). That is why there is no wash, no
 * crossfade, and no frame anywhere in the transition that is one flat colour.
 *
 * `flat` keeps the paper genuinely paper — ACES would render it as ash grey.
 */
export default function RoomScene({ reducedMotion = false, active = false }) {
  return (
    <div className="room-canvas" aria-hidden="true">
      <Canvas
        flat
        // Demand until the room is actually on screen: one render at mount
        // compiles every shader while the hero still has the page, which is
        // what removes the blank frame at the start of the transition.
        frameloop={active ? 'always' : 'demand'}
        dpr={[1, 1]}
        camera={{ position: [0, 1.45, 8.2], fov: 30, near: 0.1, far: 60 }}
        gl={{ antialias: true, powerPreference: 'default' }}
        style={{ background: 'transparent', pointerEvents: 'none' }}
        onCreated={({ camera, scene, gl, size, invalidate }) => {
          camera.lookAt(0, 1.35, 0)
          camera.updateProjectionMatrix()
          if (import.meta.env.DEV) window.__room = { camera, scene, gl, size }

          /* A lost context would otherwise leave a transparent canvas over the
             black stage. The CSS paper behind it is the fallback; preventing
             the default lets the browser hand the context back. */
          const canvas = gl.domElement
          canvas.addEventListener('webglcontextlost', (event) => {
            event.preventDefault()
            console.warn('[room] WebGL context lost')
          })
          canvas.addEventListener('webglcontextrestored', () => invalidate())

          // Warm every material once, off-screen.
          invalidate()
        }}
      >
        {/* Opaque clear, same value as the grid's base, so the canvas edge can
            never show the stage underneath. */}
        <color attach="background" args={['#f8f6f1']} />
        <Room reducedMotion={reducedMotion} />

        {/* Bloom is what makes the fire read as *fire*: the flames and the
            embers are written above paper white (see roomShaders), so they are
            the only things in the frame that pass the threshold. The paper sits
            at 0.97 and never blooms, which keeps the studio clean while the
            fire gets its own light spill. */}
        <EffectComposer disableNormalPass multisampling={0}>
          <Bloom
            mipmapBlur
            intensity={0.62}
            luminanceThreshold={1.05}
            luminanceSmoothing={0.25}
            radius={0.6}
          />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
