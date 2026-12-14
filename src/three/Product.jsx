import { Suspense, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { viewState } from '@/lib/viewState'
import ProductModel from '@/three/ProductModel'

/** Height the product settles at — dead centre. */
const END_Y = 0
/** How far below the frame the exit takes it. Far enough that it is gone well
 *  before the paper reaches it, so the two never overlap. */
const EXIT_DROP = 4.6
/** And how far back, so it is taken *under* the page rather than off it. */
const EXIT_BACK = 2.6

/** Where the mask waits before the page is scrolled: above the top edge, and
 *  further back, so the opening frame is smoke and type with the mask just out
 *  of shot — and the first notch of scroll already moves it. */
const INTRO_RISE = 3.0
const INTRO_BACK = 1.9
/** The entrance also zooms: it comes down slightly small and grows into place,
 *  which is what gives the arrival depth instead of reading as a slide. */
const INTRO_ZOOM = 0.82
/** And it turns: a quarter of a turn is taken out as it settles, so the mask
 *  arrives three-quarter and lands face-on. */
const INTRO_TURN = -0.7

const HOVER_SCALE = 1.16

const glowVertex = /* glsl */ `
  varying vec2 vUv;
  void main () {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/* Soft lime bloom behind the product, so it has an atmosphere to sit in rather
   than floating as a hard-edged sticker over the smoke. */
const glowFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform vec3 uColor;
  uniform float uIntensity;

  void main () {
    vec2 p = vUv * 2.0 - 1.0;
    float d = length(p);
    float halo = exp(-d * d * 5.2) * 0.8 + exp(-d * 9.0) * 0.4;
    halo *= smoothstep(1.0, 0.55, d);

    // Alpha carries the falloff: with additive blending an opaque plane would
    // paint black where the halo is zero.
    float alpha = clamp(halo * uIntensity, 0.0, 1.0);
    gl_FragColor = vec4(uColor, alpha);
  }
`

/**
 * The interactive product.
 *
 * Outer group owns position/scale (the exit); the inner group owns rotation, so
 * the atmosphere plane can sit outside the spin without turning with the model.
 *
 * The exit is a pure function of `viewState.heroExit`: the mask is pulled down
 * and pushed back — taken under the page — over the first quarter of the
 * section's travel, and that ramp finishes *before* the scene is parked. That
 * order is the whole fix for a mask that used to freeze halfway out: a scene
 * that is switched to a parked frameloop mid-animation keeps its last frame,
 * and a last frame of a half-exited product is exactly the "stuck model" a
 * reader sees when the paper has not covered it yet.
 */
export default function Product() {
  const group = useRef(null) // position + scale (exit)
  const spin = useRef(null) // rotation only
  const { camera, raycaster } = useThree()
  const ndc = useMemo(() => new THREE.Vector2(), [])
  const local = useRef({ time: 0, lookYaw: -0.6, lookPitch: 0.08, scale: 1 })

  const [glowUniforms] = useState(() => ({
    uColor: { value: new THREE.Color('#FFD454') },
    uIntensity: { value: 0.3 },
  }))
  const glowMaterial = useRef(null)

  /**
   * The product tracks the cursor: it turns to face the pointer rather than
   * spinning on its own, which is what makes hovering read as an interaction.
   */
  useFrame((_, delta) => {
    const el = group.current
    const spinner = spin.current
    if (!el || !spinner) return
    const dt = Math.min(delta, 0.05)
    local.current.time += dt

    const exit = viewState.heroExit
    /* 0 while the mask waits above the frame, 1 when it is in place. Both ends
       are eased by the quintic ramp in viewState, so the arrival starts and
       stops without a gear change — the "slow down" is the curve, not a tween. */
    const intro = viewState.intro
    const away = 1 - intro
    // Hover stays live only while the model is still in the frame.
    const hovering = exit < 0.04 && intro > 0.99

    if (hovering) {
      ndc.set(viewState.pointerX, viewState.pointerY)
      raycaster.setFromCamera(ndc, camera)
      const hit = raycaster.intersectObject(spinner, true).length > 0

      if (hit !== viewState.hoverProduct) {
        viewState.hoverProduct = hit
        document.body.classList.toggle('is-hovering-product', hit)
      }
    } else if (viewState.hoverProduct) {
      viewState.hoverProduct = false
      document.body.classList.remove('is-hovering-product')
    }

    // Look-at-cursor. Pointer is NDC (-1..1); parked at -2 means "outside".
    const px = viewState.pointerX
    const py = viewState.pointerY
    const tracking = Math.abs(px) <= 1.05 && Math.abs(py) <= 1.05
    const targetYaw = tracking ? px * 0.55 : 0
    const targetPitch = tracking ? -py * 0.34 : 0
    // A deliberate lag here: the pointer is the one input that should feel
    // like it has mass. Everything scroll-driven is pure instead.
    const look = 1 - Math.exp(-5 * dt)
    local.current.lookYaw += (targetYaw - local.current.lookYaw) * look
    local.current.lookPitch += (targetPitch - local.current.lookPitch) * look

    /* The body: a slow float while it is the subject, then a fall straight down
       and back out of the frame. Both terms are read from the ramp, so the pose
       at any scroll position is the same whether the reader arrived from above
       or below. */
    const bob = Math.sin(local.current.time * 0.9) * 0.035 * (1 - exit) * intro
    el.position.y = END_Y + bob - exit * EXIT_DROP + away * INTRO_RISE
    el.position.z = -exit * EXIT_BACK - away * INTRO_BACK

    // A drifting tilt keeps it alive when the pointer is still; the exit adds a
    // slow forward tumble, the way something pulled under a surface would turn.
    const drift = (1 - exit) * 0.05
    spinner.rotation.y =
      local.current.lookYaw +
      Math.sin(local.current.time * 0.35) * drift +
      away * INTRO_TURN +
      exit * 0.9
    spinner.rotation.x =
      local.current.lookPitch +
      Math.cos(local.current.time * 0.27) * drift * 0.6 +
      exit * 0.55
    spinner.rotation.z = Math.sin(local.current.time * 0.22) * drift * 0.4 - exit * 0.35

    // Hover feedback, and both it and the exit scale from the same value.
    const hovered = viewState.hoverProduct && hovering
    const targetScale = hovered ? HOVER_SCALE : 1
    local.current.scale += (targetScale - local.current.scale) * (1 - Math.exp(-11 * dt))
    /* The zoom belongs to the entrance; the shrink belongs to the exit. */
    const zoom = INTRO_ZOOM + (1 - INTRO_ZOOM) * intro
    el.scale.setScalar(local.current.scale * (1 - exit * 0.45) * zoom)

    // The halo goes with it: an atmosphere that outlives its object is a smudge.
    const material = glowMaterial.current
    if (material) {
      const intensity = material.uniforms.uIntensity
      const target = (hovered ? 0.52 : 0.3) * (1 - exit) * intro
      intensity.value += (target - intensity.value) * (1 - Math.exp(-9 * dt))
    }
  })

  return (
    <group ref={group} position={[0, END_Y, 0]}>
      {/* Atmosphere behind the product — outside the spin group, or its
          rectangle would turn with the model. */}
      <mesh position={[0, 0, -1.1]} renderOrder={-1}>
        <planeGeometry args={[3.2, 3.2]} />
        <shaderMaterial
          ref={glowMaterial}
          vertexShader={glowVertex}
          fragmentShader={glowFragment}
          uniforms={glowUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      <group ref={spin}>
        <Suspense fallback={null}>
          <ProductModel />
        </Suspense>
      </group>
    </group>
  )
}
