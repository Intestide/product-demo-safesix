import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { flowState } from '@/lib/flow'

/**
 * The chamber.
 *
 * One Points draw call carries the whole field: every particle's path is a
 * function of its seed and the clock, evaluated in the vertex shader, so the CPU
 * does nothing per frame but write three uniforms. That is what lets 30 000
 * particles run alongside three other canvases on the page.
 *
 * The flow runs along X — into the frame from the left, out to the right — so the
 * stream reads like the page's own reading direction, and the filter plane is a
 * single vertical seam at x = 0 that the particles meet.
 */

const COUNT = 30000
/** Where the chamber starts and ends, in world units. */
const RUN = 12

const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uAlign;
  uniform float uGather;
  uniform float uSize;

  attribute vec4 aSeed;

  varying float vAlpha;
  varying float vHeat;

  void main () {
    float speed = 0.5 + aSeed.z * 1.1;
    // Each particle loops the chamber on its own phase, so the field never
    // pulses as one body.
    float x = fract(aSeed.x + uTime * speed * 0.035) * ${RUN.toFixed(1)} - ${(RUN / 2).toFixed(1)};

    // The tube: wide and ragged when turbulent, tight and centred when aligned.
    float r = mix(0.30 + aSeed.x * 1.55, 0.07 + aSeed.x * 0.13, uAlign);
    float a = aSeed.y * 6.2831 + uTime * 0.06;

    // Turbulence is two cheap sines, both damped by the same alignment value —
    // one number, so the field can never read as half-swirled.
    float turb = (1.0 - uAlign) * 1.1;
    float wob = sin(x * 1.4 + uTime * 0.85 + aSeed.y * 12.0) * turb;
    float wob2 = cos(x * 1.05 - uTime * 0.62 + aSeed.x * 21.0) * turb;

    vec3 pos;
    pos.x = x + wob * 0.35;
    pos.y = cos(a) * r + wob * 0.55;
    pos.z = sin(a) * r + wob2 * 0.55;

    // The plane: near x = 0 the dirty half of the field is pushed out of the
    // stream, and stays out — this is the only place the two halves differ.
    float dirty = step(0.52, aSeed.w);
    // The deflection is *persistent*: a dirty particle is pushed off the axis as
    // it reaches the plane and then keeps going with that offset, so the far side
    // of the chamber shows a clean core with debris around it rather than the
    // whole field snapping back to the tube once it has passed.
    float push = smoothstep(-3.0, 0.4, pos.x);
    pos.yz *= 1.0 + push * dirty * (0.5 + uGather * 1.9);

    // What the reader keeps seeing: the clean stream, and the dirty one dying.
    float cleanBeam = (1.0 - dirty) * uGather;
    vHeat = cleanBeam * smoothstep(0.0, 2.0, -pos.x + 2.0) * 0.9 + cleanBeam * 0.35;
    vAlpha = 0.11 + 0.22 * uGather;
    vAlpha *= 1.0 - dirty * uGather * (0.35 + push * 0.55);
    // Fade both ends so the field has no visible edge.
    vAlpha *= smoothstep(0.0, 1.6, pos.x + ${(RUN / 2).toFixed(1)});
    vAlpha *= smoothstep(0.0, 1.6, ${(RUN / 2).toFixed(1)} - pos.x);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.55 + aSeed.z * 0.9) * (55.0 / -mv.z);
  }
`

const FRAG = /* glsl */ `
  precision highp float;

  uniform vec3 uCool;
  uniform vec3 uHot;

  varying float vAlpha;
  varying float vHeat;

  void main () {
    // Round, soft-edged sprite without a texture fetch.
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    float d = dot(c, c);
    if (d > 1.0) discard;
    float falloff = pow(1.0 - d, 1.6);

    vec3 colour = mix(uCool, uHot, clamp(vHeat, 0.0, 1.0));
    gl_FragColor = vec4(colour, falloff * vAlpha);
  }
`

const PLANE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main () {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const PLANE_FRAG = /* glsl */ `
  precision highp float;

  uniform float uGather;
  uniform float uTime;
  uniform vec3 uInk;

  varying vec2 vUv;

  void main () {
    // A hatched membrane: 64 hairlines across, a bright core through the middle,
    // and a slow breathing so the surface is never dead.
    float hatch = abs(sin(vUv.y * 3.14159 * 64.0));
    hatch = smoothstep(0.82, 1.0, hatch);

    float core = exp(-pow((vUv.y - 0.5) * 9.0, 2.0));
    float ends = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);

    float breathe = 0.86 + 0.14 * sin(uTime * 0.9);
    float alpha = (hatch * 0.075 + core * 0.85) * ends * uGather * breathe;

    gl_FragColor = vec4(uInk, alpha);
  }
`

function Chamber({ active }) {
  const points = useRef(null)
  const plane = useRef(null)
  /* R3F *clones* the `uniforms` prop, so writing to the memo object leaves the
     real material frozen at its initial values — the field would never move and
     would never align. The material's own uniforms are the only live ones. */
  const pointsMaterial = useRef(null)
  const planeMaterial = useRef(null)
  const local = useRef({ time: 0, align: 0, gather: 0 })

  const geometry = useMemo(() => {
    const seed = new Float32Array(COUNT * 4)
    const position = new Float32Array(COUNT * 3)
    for (let i = 0; i < COUNT; i++) {
      seed[i * 4 + 0] = Math.random()
      seed[i * 4 + 1] = Math.random()
      seed[i * 4 + 2] = Math.random()
      seed[i * 4 + 3] = Math.random()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(position, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4))
    // The field is placed entirely by the shader; a static bound would cull it.
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), RUN)
    return g
  }, [])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAlign: { value: 0 },
      uGather: { value: 0 },
      uSize: { value: 0.95 },
      uCool: { value: new THREE.Color('#93A2B8') },
      uHot: { value: new THREE.Color('#FFE9A6') },
    }),
    [],
  )

  const planeUniforms = useMemo(
    () => ({
      uGather: { value: 0 },
      uTime: { value: 0 },
      uInk: { value: new THREE.Color('#FFD454') },
    }),
    [],
  )

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    // The clock only advances while the section is on screen, so scrolling back
    // to it does not skip the field forward by however long the reader was away.
    if (active) local.current.time += dt

    local.current.align += (flowState.align - local.current.align) * (1 - Math.exp(-6 * dt))
    local.current.gather += (flowState.gather - local.current.gather) * (1 - Math.exp(-6 * dt))

    const pm = pointsMaterial.current?.uniforms
    if (pm) {
      pm.uTime.value = local.current.time
      pm.uAlign.value = local.current.align
      pm.uGather.value = local.current.gather
    }
    const sm = planeMaterial.current?.uniforms
    if (sm) {
      sm.uTime.value = local.current.time
      sm.uGather.value = local.current.gather
    }

    if (points.current) points.current.rotation.z = Math.sin(local.current.time * 0.12) * 0.03
    if (plane.current) {
      plane.current.rotation.y = -0.42 + local.current.align * 0.16
      plane.current.rotation.z = 0.02
    }
  })

  return (
    /* The whole chamber sits below the copy: the beam is the section's
       horizon, and type running through it reads as an accident. */
    <group position={[0, -0.95, 0]}>
      <points ref={points} geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          ref={pointsMaterial}
          vertexShader={VERT}
          fragmentShader={FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* The membrane the stream has to pass. A plane standing in the flow,
          slightly turned so it reads as an object and not as a screen edge. */}
      <mesh ref={plane} rotation={[-0.42, 0, 0.02]} position={[0, 0, 0]}>
        <planeGeometry args={[2.9, 2.1, 1, 1]} />
        <shaderMaterial
          ref={planeMaterial}
          vertexShader={PLANE_VERT}
          fragmentShader={PLANE_FRAG}
          uniforms={planeUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  )
}

export default function FlowScene({ active = true }) {
  return (
    <div className="flow-canvas" aria-hidden="true">
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: false, powerPreference: 'default' }}
        camera={{ position: [0, 0.35, 9.4], fov: 40, near: 0.1, far: 60 }}
        style={{ background: 'transparent', pointerEvents: 'none' }}
        onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
      >
        <Chamber active={active} />
      </Canvas>
    </div>
  )
}
