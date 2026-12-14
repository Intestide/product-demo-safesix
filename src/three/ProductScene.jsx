import { Canvas } from '@react-three/fiber'
import Product from '@/three/Product'

/**
 * 3D product layer.
 *
 * Sits above the smoke canvas but is pointer-transparent: hover and click are
 * resolved by raycasting the pointer against the mesh, so the smoke sim below
 * keeps receiving real pointer events.
 */
export default function ProductScene({ active = true }) {
  return (
    <div className="product-canvas" aria-hidden="true">
      <Canvas
        // Parked, not unmounted: the mask's exit is a pure function of scroll,
        // so it has to keep its pose while the room is covering it.
        frameloop={active ? 'always' : 'never'}
        dpr={[1, 1.5]}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'default',
          premultipliedAlpha: true,
        }}
        camera={{ position: [0, 0, 6], fov: 34, near: 0.1, far: 40 }}
        // R3F puts `pointer-events: auto` on its container by default, which
        // would steal every pointer event from the smoke canvas underneath.
        style={{ background: 'transparent', pointerEvents: 'none' }}
        onCreated={({ gl, invalidate }) => {
          // The smoke canvas is the hero's backdrop, so a lost context here is
          // recoverable: prevent the default and re-render when it comes back.
          gl.domElement.addEventListener('webglcontextlost', (event) => {
            event.preventDefault()
            console.warn('[product] WebGL context lost')
          })
          gl.domElement.addEventListener('webglcontextrestored', () => invalidate())
        }}
      >
        <ambientLight intensity={0.4} color="#cfd8e3" />

        {/* Key — cool, top right. */}
        <directionalLight position={[4, 6, 6]} intensity={3.2} color="#e6f0ff" />

        {/* Rim — lime, from behind, separates the product from the smoke. */}
        <pointLight
          position={[-3.8, -1.6, -3]}
          intensity={16}
          color="#FFD454"
          distance={14}
        />

        {/* Fill — faint, keeps the shadow side from going to pure black. */}
        <directionalLight
          position={[-5, -3, 4]}
          intensity={0.6}
          color="#7d8a99"
        />

        <Product />
      </Canvas>
    </div>
  )
}
