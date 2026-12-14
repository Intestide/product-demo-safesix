import { useMemo } from 'react'
import * as THREE from 'three'
import { BLOB_FRAGMENT, BLOB_VERTEX } from '@/three/roomShaders'

/**
 * Soft pool of shade under something, so it sits on the paper instead of
 * hovering over it. A shader blob rather than a shadow map: the studio has no
 * light rig worth shadow-casting from, and a real shadow at this scale would
 * cost a render target per scene.
 */
export default function ContactShadow({
  position = [0, 0, 0],
  size = 3.4,
  color = '#3c3c38',
  opacity = 0.2,
  scale = [1, 1],
}) {
  const uniforms = useMemo(
    () => ({ uOpacity: { value: opacity }, uColor: { value: new THREE.Color(color) } }),
    [color, opacity],
  )

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={position} scale={[scale[0], scale[1], 1]}>
      <planeGeometry args={[size, size]} />
      <shaderMaterial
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
