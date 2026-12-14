/**
 * SmokeEngine
 * -----------
 * WebGL fluid smoke screen adapted from Pavel Dobryakov's GPU fluid solver
 * (the CodePen "smoke fluid background") and inverted:
 *
 *   original  : the screen starts empty, cursor movement EMITS smoke
 *   inverted  : the screen STARTS full of smoke. The cursor behaves like a
 *               solid body in the flow — it constantly displaces and erases
 *               smoke around it, and its movement adds a directional gust.
 *               Cleared smoke slowly billows back in.
 *
 * Rendering model (single field, two depths in one shader):
 *   - The dye is a MONOCHROME density field — no colour lives in the sim.
 *   - The NEAR layer is shaded with the standard volumetric smoke model
 *     (colour + absorption, Beer-Lambert): thin smoke transmits light
 *     (bright), dense smoke absorbs it (dark), plus density-gradient
 *     diffuse and soft self-shadowing.
 *   - The FAR layer is the same field sampled zoomed-out with slow drift —
 *     big, soft, cool-toned atmospheric depth.
 *   - Both layers are composited in-shader with premultiplied-alpha
 *     "over".
 *
 * Physics passes on top of the base solver:
 *   - Curl-noise turbulence (two frequency bands) injects divergence-free
 *     eddies so the smoke churns instead of swirling like liquid.
 *   - Buoyancy lifts denser smoke into billowing convective columns
 *     (GPU Gems ch.38 / Fedkiw et al. 2001).
 *   - Second-order MacCormack advection recovers fine wisp detail that
 *     first-order semi-Lagrangian smears out (Selle et al. 2008).
 *   - A per-frame diffusion blur softens dye edges (real smoke diffuses).
 *   - The cursor is a solid body: constant radial displacement + erasing,
 *     with a directional gust and comet-shaped trail when it moves.
 *
 * Experience & performance:
 *   - A welcome gust sweeps the screen on load; occasional idle wind
 *     events keep the scene alive after ~3s without interaction. Both are
 *     cancelled the moment the user's cursor arrives.
 *   - Adaptive quality drops the dye resolution (1024 → 768 → 512) only
 *     when the device can't hold 60fps, and restores it when it can.
 *   - Device-pixel-ratio is capped to protect fill-rate on retina screens,
 *     and the loop pauses while the tab is hidden.
 *
 * Usage:
 *   const engine = new SmokeEngine(canvas, options)
 *   engine.destroy() // when unmounting
 */

/* Shared GLSL noise (value noise + 5-octave fbm). -------------------------- */

const NOISE_GLSL = `
  float hash (vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise (vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm (vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += amp * noise(p);
      p = rot * p * 2.03 + 17.31;
      amp *= 0.5;
    }
    return v;
  }
`

const DEFAULT_CONFIG = {
  SIM_RESOLUTION: 128,
  // DYE_RESOLUTION: 1024,
  DYE_RESOLUTION: 2048,
  DENSITY_DISSIPATION: 0.15, // smoke persists (original: 3.5)
  VELOCITY_DISSIPATION: 3.4, // swirls die quickly — smoke, not liquid
  PRESSURE: 0.1,
  PRESSURE_ITERATIONS: 20,
  CURL: 5, // modest vorticity confinement

  // Directional gust injected by cursor movement
  GUST_FORCE: 3000,
  GUST_RADIUS: 0.0045, // gaussian variance, UV² (aspect-corrected internally)
  GUST_JITTER: 0.55, // gust-front turbulence, scaled by pointer speed
  GUST_SMOOTHING: 0.12, // temporal smoothing of pointer velocity (per frame)

  // Aerodynamic bow shock around the moving cursor
  SHOCK_FORCE: 1600, // FRONT detail only — intentionally tiny
  SHOCK_SUCTION: 16000, // WAKE pull behind — the real physics
  SHOCK_CORE: 0.007, // pressure zone radius (UV)
  SHOCK_REACH: 0.03, // how far the influence extends (UV)
  SHOCK_TRAVEL: 0.9, // base impulse per frame at full speed

  // Constant cursor displacement — the pointer is a solid body in the flow
  RADIAL_FORCE: 0.45,
  RADIAL_RADIUS: 0.0014,

  // Constant smoke erasing around the cursor
  ERASE_RADIUS: 0.0008,
  ERASE_STRENGTH: 0.9,

  // Movement threshold (UV units per frame): below this, jitter is noise and
  // must not be treated as intent.
  MOVE_EPSILON: 0.0008,

  // Trail shape: elongation along the direction of travel
  ERASE_STRETCH: 2.0,

  // Curl-noise turbulence: multi-scale eddies instead of smooth drift
  TURBULENCE_FORCE: 0.2,
  TURBULENCE_SCALE: 3.4,
  TURBULENCE_EPS: 0.35,
  TURBULENCE_DRIFT: [0.03, 0.02],
  CALM_RADIUS: 0.09, // turbulence is damped around the cursor (UV)

  // Buoyancy: smoke is lighter than ambient air and rises in convective
  // columns (GPU Gems ch.38 / Fedkiw et al. 2001)
  BUOYANCY: 0.35, // lift strength — modest, or the field turns milky
  BUOYANCY_BASE: 0.62, // ambient density — only dense pockets rise
  BUOYANCY_DRIFT: [0.01, 0.03], // convective column evolution speed

  // Second-order MacCormack advection — preserves fine wisp detail that
  // first-order semi-Lagrangian smears out (Selle et al. 2008).
  // Disabled by default: its error compensation pays off in thin, detailed
  // smoke but thickens a dense field.
  MACCORMACK: false,

  // Adaptive quality: drop dye resolution only if the GPU can't hold 60fps
  AUTO_QUALITY: true,
  DYE_LEVELS: [1024, 768, 512],
  MAX_DPR: 2, // cap device-pixel-ratio to keep fill-rate sane on retina

  // Ambient life: a welcome sweep on load + idle wind events (never while
  // the user is interacting)
  INTRO_GUST: true,
  IDLE_WIND: true,

  // Per-frame dye diffusion (softens edges, breaks the liquid look)
  DIFFUSION: 0.7,

  // Smoke look — the dye is MONOCHROME density; colour comes from lighting
  PATTERN_SCALE: 4.2, // domain-warped fbm scale (finer grain)
  PATTERN_FLOW: [0.016, 0.01], // pattern drift speed
  SMOKE_FLOOR: 0.14, // ambient haze that never fully clears
  REFILL_RATE: 0.35, // how fast cleared smoke creeps back (per second)

  // Display: volumetric shading (Beer-Lambert transmission)
  LIGHT_DIR: [0.45, 0.6], // base key-light direction
  // Near smoke and far haze both sat high enough that the field composited to
  // mid grey, so the "dark stage" the page is built on never appeared and the
  // hero wordmark measured 2.3:1 against it. They are pulled down here; the
  // shading, absorption and density are untouched.
  LIGHT_COLOR: [0.52, 0.515, 0.5], // near smoke: warm neutral grey
  FAR_COLOR: [0.3, 0.32, 0.36], // distant haze: barely cool, low-key
  FAR_OPACITY: 0.35, // far haze only hints at depth — never veils
  FAR_LO: 0.28, // far density where haze starts appearing
  FAR_HI: 0.62, // far density where haze is full
  ABSORPTION: 0.55, // Beer-Lambert absorption strength
  AMBIENT: 0.42, // ambient light floor
  FAR_SCALE: 0.35, // distant layer zoom (parallax depth)
  FAR_DRIFT: [0.004, 0.0025], // distant layer slow drift

  SHADING: true,
  TRANSPARENT: true,
  REDUCED_MOTION: false,

  // Suction: the field is drawn into a point and consumed (product "inhale")
  SUCTION_STRENGTH: 650, // vortex impulse (velocity units per second)
  SUCTION_SWIRL: 1.0, // tangential weight — the vortex itself
  SUCTION_INFLOW: 0.35, // inward weight, shapes the approach to the mouth
  SUCTION_CORE: 0.16, // radius (UV) where the vortex tightens
  SUCTION_SINK: 3.4, // mass-sink strength injected into the divergence field
  SUCTION_SINK_RADIUS: 0.16, // sink footprint (aspect-corrected UV²)
  SUCTION_MOUTH: 0.00028, // eraser radius at the drain mouth
  SUCTION_DISSIPATION: 2.5, // extra dye dissipation at full ramp (/s)
}

/* Shaders ------------------------------------------------------------------ */

const BASE_VERTEX = `
  precision highp float;

  attribute vec2 aPosition;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform vec2 texelSize;

  void main () {
    vUv = aPosition * 0.5 + 0.5;
    vL = vUv - vec2(texelSize.x, 0.0);
    vR = vUv + vec2(texelSize.x, 0.0);
    vT = vUv + vec2(0.0, texelSize.y);
    vB = vUv - vec2(0.0, texelSize.y);
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`

const COPY_FRAGMENT = `
  precision mediump float;
  precision mediump sampler2D;

  varying highp vec2 vUv;
  uniform sampler2D uTexture;

  void main () {
    gl_FragColor = texture2D(uTexture, vUv);
  }
`

const CLEAR_FRAGMENT = `
  precision mediump float;
  precision mediump sampler2D;

  varying highp vec2 vUv;
  uniform sampler2D uTexture;
  uniform float value;

  void main () {
    gl_FragColor = value * texture2D(uTexture, vUv);
  }
`

/* Volumetric display — the dye is a monochrome density field. Colour comes
   from lighting only:
   - Near layer: Beer-Lambert transmission along the key light (thin smoke
     bright, dense smoke dark), density-gradient diffuse, self-shadowing.
   - Far layer: the same field sampled zoomed-out with slow drift — big,
     soft, cool-toned atmospheric depth.
   Composited in-shader with premultiplied-alpha "over". ------------------- */

const DISPLAY_FRAGMENT = `
  precision highp float;
  precision highp sampler2D;

  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform vec2 texelSize;
  uniform float uTime;
  uniform vec3 uLightColor;
  uniform vec3 uFarColor;
  uniform vec2 uLight;
  uniform float uAbsorption;
  uniform float uAmbient;
  uniform float uFarScale;
  uniform vec2 uFarDrift;
  uniform float uFarOpacity;
  uniform float uFarLo;
  uniform float uFarHi;

  void main () {
    float d = texture2D(uTexture, vUv).r;

    // Distant haze: same field sampled far away (zoomed out) — atmospheric
    // depth, big soft features. It only shows where there is genuinely NO
    // near smoke (holes and trails), so it can never veil the whole screen.
    vec2 farUv = vUv * uFarScale + uTime * uFarDrift;
    float dFar = texture2D(uTexture, farUv).r;
    float aFar =
      smoothstep(uFarLo, uFarHi, dFar) * uFarOpacity * (1.0 - smoothstep(0.1, 0.45, d));

  #ifdef SHADING
    // Slowly wandering key light
    float t = uTime * 0.05;
    vec2 L = normalize(uLight + 0.3 * vec2(sin(t), cos(t * 0.77)));
    vec3 lightDir = normalize(vec3(L, 0.45));

    // Surface normal from the density gradient
    float dR = texture2D(uTexture, vUv + vec2(texelSize.x, 0.0)).r;
    float dL = texture2D(uTexture, vUv - vec2(texelSize.x, 0.0)).r;
    float dT = texture2D(uTexture, vUv + vec2(0.0, texelSize.y)).r;
    float dB = texture2D(uTexture, vUv - vec2(0.0, texelSize.y)).r;
    vec3 n = normalize(vec3(dR - dL, dT - dB, length(texelSize) * 2.5));

    // Beer-Lambert transmission: how much light survives the smoke column
    // between this point and the key light.
    vec2 suv = vUv;
    float dens = 0.0;
    for (int i = 1; i <= 4; i++) {
      dens += texture2D(uTexture, suv + L * texelSize * float(i) * 2.5).r;
    }
    float trans = exp(-dens * uAbsorption);

    // Diffuse billow relief + soft self-shadowing
    float diff = clamp(dot(n, lightDir) * 0.4 + 0.82, 0.7, 1.05);
    float sh = texture2D(uTexture, suv + L * texelSize * 7.0).r;
    float occl = clamp(1.0 - (sh - d) * 1.1, 0.4, 1.0);

    // Thin smoke brightens with transmitted light, dense smoke falls dark
    float lit = diff * occl;
    float tone = mix(1.12, 0.6, smoothstep(0.05, 0.85, d));
    float bright = uAmbient + (1.0 - uAmbient) * lit * trans;

    float aNear = smoothstep(0.05, 0.32, d);
    vec3 nearCol = uLightColor * (bright * tone * aNear);

    vec3 farCol = uFarColor * (aFar * clamp(1.05 - dFar * 0.55, 0.2, 1.0));

    vec3 color = farCol + nearCol * (1.0 - aFar);
    float alpha = aFar + aNear * (1.0 - aFar);
    gl_FragColor = vec4(color, alpha);
  #else
    float a = smoothstep(0.05, 0.32, d);
    vec3 color = uFarColor * (aFar * 0.9) + vec3(a * 0.85) * (1.0 - aFar);
    gl_FragColor = vec4(color, aFar + a * (1.0 - aFar));
  #endif
  }
`

/* Directional velocity splat (the wind gust). ------------------------------ */

const SPLAT_FRAGMENT = `
  precision highp float;
  precision highp sampler2D;

  varying vec2 vUv;
  uniform sampler2D uTarget;
  uniform float aspectRatio;
  uniform vec3 color;
  uniform vec2 point;
  uniform float radius;

  void main () {
    vec2 p = vUv - point.xy;
    p.x *= aspectRatio;
    vec3 splat = exp(-dot(p, p) / radius) * color;
    vec3 base = texture2D(uTarget, vUv).xyz;
    gl_FragColor = vec4(base + splat, 1.0);
  }
`

/* Radial exclusion — the cursor displaces smoke like a solid body. --------- */

const RADIAL_FRAGMENT = `
  precision highp float;
  precision highp sampler2D;

  varying vec2 vUv;
  uniform sampler2D uTarget;
  uniform float aspectRatio;
  uniform vec2 point;
  uniform float radius;
  uniform float strength;

  void main () {
    vec2 p = vUv - point.xy;
    p.x *= aspectRatio;
    float d2 = dot(p, p);
    float f = exp(-d2 / radius);
    vec2 dir = p / (sqrt(d2) + 0.0001);
    vec3 base = texture2D(uTarget, vUv).xyz;
    gl_FragColor = vec4(base.xy + dir * f * strength, 0.0, 1.0);
  }
`

/* Eraser — removes smoke around the pointer (the inverse of a splat).
   The footprint is stretched along the direction of travel, so the trail
   is a comet shape instead of a circle. ----------------------------------- */

const ERASE_FRAGMENT = `
  precision highp float;
  precision highp sampler2D;

  varying vec2 vUv;
  uniform sampler2D uTarget;
  uniform float aspectRatio;
  uniform vec2 point;
  uniform float radius;
  uniform vec2 uDir;
  uniform float uStretch;
  uniform float strength;

  void main () {
    vec2 p = vUv - point.xy;
    p.x *= aspectRatio;

    // Elliptical falloff: stretched along uDir (circle when uStretch = 0)
    float along = dot(p, uDir);
    vec2 perp = p - along * uDir;
    float d2 = along * along / (radius * (1.0 + uStretch))
             + dot(perp, perp) / radius;
    float f = exp(-d2);

    vec3 base = texture2D(uTarget, vUv).xyz;
    gl_FragColor = vec4(base * (1.0 - strength * f), 1.0);
  }
`

/* Refill — blends the dye back toward an animated smoke pattern.
   The dye is MONOCHROME density (same value in all channels); colour is
   applied later by the display shader. With uRefill = 1.0 this is the
   initial seeding. Domain warping gives wispy, streaky mist. -------------- */

const REFILL_FRAGMENT = `
  precision highp float;
  precision highp sampler2D;

  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uRefill;
  uniform float uTime;
  uniform float uScale;
  uniform vec2 uFlow;
  uniform float uFloor;

  ${NOISE_GLSL}

  void main () {
    vec3 base = texture2D(uTexture, vUv).xyz;

    vec2 q = vec2(
      fbm(vUv * uScale * 0.7 + uTime * uFlow * 0.6 + 13.0),
      fbm(vUv * uScale * 0.7 + uTime * uFlow * 0.6 + 57.0)
    );
    float n = smoothstep(0.2, 0.62, fbm(vUv * uScale + uTime * uFlow + q * 1.5));

    // Haze floor: the atmosphere never fully clears
    n = max(n, uFloor);
    // Gentle settling — slightly denser toward the bottom of the screen
    n *= 0.86 + 0.14 * clamp(vUv.y * 1.6, 0.0, 1.0);

    gl_FragColor = vec4(mix(base, vec3(n), uRefill), 1.0);
  }
`

/* Curl-noise turbulence — two bands of divergence-free eddies. ------------- */

const TURBULENCE_FRAGMENT = `
  precision highp float;
  precision highp sampler2D;

  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform float uTime;
  uniform float uForce;
  uniform float uScale;
  uniform float uEps;
  uniform vec2 uDrift;
  uniform vec2 uPointer;
  uniform float uCalmRadius;

  ${NOISE_GLSL}

  float curlX (vec2 p, float e) {
    return fbm(p + vec2(0.0, e)) - fbm(p - vec2(0.0, e));
  }

  float curlY (vec2 p, float e) {
    return fbm(p - vec2(e, 0.0)) - fbm(p + vec2(e, 0.0));
  }

  void main () {
    vec2 v = texture2D(uVelocity, vUv).xy;

    vec2 p1 = vUv * uScale + uTime * uDrift;
    vec2 p2 = vUv * uScale * 3.1 + uTime * uDrift * 1.7 + 43.7;
    float e = uEps;

    vec2 f1 = vec2(curlX(p1, e), curlY(p1, e));
    vec2 f2 = vec2(curlX(p2, e), curlY(p2, e)) * 0.45;

    // Calm the eddies around the cursor so the trail stays clean
    float calm = smoothstep(
      uCalmRadius * 0.5, uCalmRadius * 1.6, distance(vUv, uPointer)
    );

    gl_FragColor = vec4(v + (f1 + f2) * uForce * mix(0.12, 1.0, calm), 0.0, 1.0);
  }
`

/* Buoyancy — smoke lighter than ambient air rises. The lift is modulated
   by slow vertical streak noise so plumes organise into billowing
   convective columns instead of rising uniformly. -------------------------- */

const BUOYANCY_FRAGMENT = `
  precision highp float;
  precision highp sampler2D;

  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform sampler2D uDye;
  uniform float uForce;
  uniform float uBase;
  uniform float uTime;
  uniform vec2 uDrift;

  ${NOISE_GLSL}

  void main () {
    vec2 v = texture2D(uVelocity, vUv).xy;
    float d = texture2D(uDye, vUv).r;

    float n = fbm(vUv * vec2(1.6, 3.2) + uTime * uDrift);
    float lift = uForce * (d - uBase) * (0.65 + 0.7 * n);

    gl_FragColor = vec4(v + vec2(0.0, lift), 0.0, 1.0);
  }
`

/* Bow shock — the cursor is a body moving through gas. Per pixel, relative to
   the body, the flow field is:
     - COMPRESSION ahead of the leading tip (air piles up and decelerates)
     - LATERAL EVASION around the flanks (gas is pushed aside, strongest at
       ±90° from the travel axis)
     - RECOVERY/suction behind (the wake draws gas back in)
   The two modes blend: uShock (bow-shock push) and uSuction (wake pull).
   The whole field weakens with distance from the body. -------------------- */

const SHOCK_FRAGMENT = `
  precision highp float;
  precision highp sampler2D;

  varying vec2 vUv;
  uniform sampler2D uTarget;
  uniform float aspectRatio;
  uniform vec2 point;
  uniform vec2 uAxis; // unit travel direction (aspect-corrected space)
  uniform float uCore; // core radius (pressure zone)
  uniform float uReach; // how far the influence extends
  uniform float uShock; // push strength
  uniform float uSuction; // wake pull strength
  uniform float uTravel; // distance travelled this frame (normalises output)

  void main () {
    vec2 d = vUv - point;
    d.x *= aspectRatio;

    float dist = length(d);

    // Influence falloff: full at the body, gone at uReach
    float infl = 1.0 - smoothstep(uCore * 0.5, uReach, dist);
    if (infl <= 0.001) {
      gl_FragColor = vec4(texture2D(uTarget, vUv).xy, 0.0, 1.0);
      return;
    }

    // Angle from the travel axis: +1 ahead (leading tip), -1 behind (wake)
    float ahead = dist > 1e-5 ? dot(d, uAxis) / dist : 0.0;

    // Wake — gas is drawn in behind the body. This is the dominant term and
    // defines the feel; it is left untouched.
    float wake = smoothstep(0.2, -0.95, ahead);

    // Leading face — an extremely weak detail term. It exists only to give
    // the front a rippled, compressed texture; it must never compete with
    // the rear physics. Kept very small and tightly bounded to the front.
    float tip = smoothstep(0.55, 1.0, ahead);

    vec2 radial = dist > 1e-5 ? d / dist : vec2(0.0);

    // Shock front: strongest just outside the core, fading smoothly out.
    float front = smoothstep(0.0, uCore * 0.85, dist);
    float shockBand = front * infl;
    float detailBand = smoothstep(uCore * 1.5, uReach, dist) * infl;

    // Rear/wake velocity — the approved behaviour, now the main event.
    vec2 vel = radial * wake * uSuction * shockBand * uTravel;

    // Front detail: presses back along travel only (no lateral component, so
    // no wedge/triangle forms). Deliberately ~6% of the rear strength.
    vel += (-uAxis) * tip * uShock * detailBand * uTravel;

    vec2 base = texture2D(uTarget, vUv).xy;
    gl_FragColor = vec4(base + vel, 0.0, 1.0);
  }
`

/* Suction — the drain's velocity field.
   The collapse is produced by the solver, not painted on top of it, so this
   pass only shapes the flow: a divergence-free swirl (the projection keeps it
   perfectly) plus a mild inward bias. The actual mass removal happens as a
   sink term in the divergence pass. -------------------------------------- */

const SUCTION_FRAGMENT = `
  precision highp float;
  precision highp sampler2D;

  varying vec2 vUv;
  uniform sampler2D uTarget;
  uniform float aspectRatio;
  uniform vec2 point;
  uniform float uStrength;
  uniform float uSwirl;
  uniform float uInflow;
  uniform float uCore;

  void main () {
    vec2 base = texture2D(uTarget, vUv).xy;
    vec2 d = point - vUv;
    d.x *= aspectRatio;
    float dist = length(d) + 0.0001;
    vec2 dir = d / dist;          // inward
    vec2 tang = vec2(-dir.y, dir.x);

    float near = 1.0 - smoothstep(0.0, uCore, dist);
    // The vortex tightens as it approaches the mouth.
    vec2 acc = (tang * uSwirl + dir * uInflow) * uStrength * (0.3 + near * 0.7);

    gl_FragColor = vec4(base + acc, 0.0, 1.0);
  }
`

/* Diffusion blur (separable, 5 taps). -------------------------------------- */

const BLUR_FRAGMENT = `
  precision mediump float;
  precision mediump sampler2D;

  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform vec2 uOffset;

  void main () {
    vec3 c = texture2D(uTexture, vUv).rgb * 0.227027;
    c += texture2D(uTexture, vUv + uOffset).rgb * 0.316216;
    c += texture2D(uTexture, vUv - uOffset).rgb * 0.316216;
    c += texture2D(uTexture, vUv + 2.0 * uOffset).rgb * 0.07027;
    c += texture2D(uTexture, vUv - 2.0 * uOffset).rgb * 0.07027;
    gl_FragColor = vec4(c, 1.0);
  }
`

/* Generic mix between two dye buffers (used to blend diffusion back). ------ */

const MIX_FRAGMENT = `
  precision highp float;
  precision highp sampler2D;

  varying vec2 vUv;
  uniform sampler2D uA;
  uniform sampler2D uB;
  uniform float uMix;

  void main () {
    vec3 a = texture2D(uA, vUv).rgb;
    vec3 b = texture2D(uB, vUv).rgb;
    gl_FragColor = vec4(mix(a, b, uMix), 1.0);
  }
`

const ADVECTION_FRAGMENT = `
  precision highp float;
  precision highp sampler2D;

  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform vec2 texelSize;
  uniform vec2 dyeTexelSize;
  uniform float dt;
  uniform float dissipation;
  uniform vec2 uClamp;

  vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
    vec2 st = uv / tsize - 0.5;

    vec2 iuv = floor(st);
    vec2 fuv = fract(st);

    vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
    vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
    vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
    vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);

    return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
  }

  vec4 advectSource (vec2 uv, float t) {
  #ifdef MANUAL_FILTERING
    vec2 coord = uv - t * bilerp(uVelocity, uv, texelSize).xy * texelSize;
    return bilerp(uSource, coord, dyeTexelSize);
  #else
    vec2 coord = uv - t * texture2D(uVelocity, uv).xy * texelSize;
    return texture2D(uSource, coord);
  #endif
  }

  void main () {
  #ifdef MACCORMACK
    // Second-order MacCormack: forward advect, estimate the error by
    // advecting back, then compensate. Recovers detail lost to the
    // first-order scheme's numerical diffusion.
    vec4 fwd = advectSource(vUv, dt);
    vec2 back = vUv + dt * texture2D(uVelocity, vUv).xy * texelSize;
    vec4 err = 0.5 * (texture2D(uSource, vUv) - advectSource(back, dt));
    vec4 result = clamp(fwd + err, uClamp.x, uClamp.y);
  #else
    vec4 result = advectSource(vUv, dt);
  #endif
    float decay = 1.0 + dissipation * dt;
    gl_FragColor = result / decay;
  }
`

const DIVERGENCE_FRAGMENT = `
  precision mediump float;
  precision mediump sampler2D;

  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uVelocity;

  // Mass sink: a drain is a point where fluid leaves the domain, so it is a
  // NEGATIVE divergence source. Feeding it into the projection (rather than
  // pushing velocity around) makes the solver produce a genuine converging
  // flow field that respects the rest of the simulation.
  uniform vec2 uSinkPoint;
  uniform float uSink;
  uniform float uSinkRadius;
  uniform float aspectRatio;

  void main () {
    float L = texture2D(uVelocity, vL).x;
    float R = texture2D(uVelocity, vR).x;
    float T = texture2D(uVelocity, vT).y;
    float B = texture2D(uVelocity, vB).y;

    vec2 C = texture2D(uVelocity, vUv).xy;
    if (vL.x < 0.0) { L = -C.x; }
    if (vR.x > 1.0) { R = -C.x; }
    if (vT.y > 1.0) { T = -C.y; }
    if (vB.y < 0.0) { B = -C.y; }

    float div = 0.5 * (R - L + T - B);

    if (uSink > 0.0) {
      vec2 d = vUv - uSinkPoint;
      d.x *= aspectRatio;
      div -= uSink * exp(-dot(d, d) / uSinkRadius);
    }

    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
  }
`

const CURL_FRAGMENT = `
  precision mediump float;
  precision mediump sampler2D;

  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uVelocity;

  void main () {
    float L = texture2D(uVelocity, vL).y;
    float R = texture2D(uVelocity, vR).y;
    float T = texture2D(uVelocity, vT).x;
    float B = texture2D(uVelocity, vB).x;
    float vorticity = R - L - T + B;
    gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
  }
`

const VORTICITY_FRAGMENT = `
  precision highp float;
  precision highp sampler2D;

  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform float curl;
  uniform float dt;

  void main () {
    float L = texture2D(uCurl, vL).x;
    float R = texture2D(uCurl, vR).x;
    float T = texture2D(uCurl, vT).x;
    float B = texture2D(uCurl, vB).x;
    float C = texture2D(uCurl, vUv).x;

    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 0.0001;
    force *= curl * C;
    force.y *= -1.0;

    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity += force * dt;
    velocity = min(max(velocity, -1000.0), 1000.0);
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`

const PRESSURE_FRAGMENT = `
  precision mediump float;
  precision mediump sampler2D;

  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;

  void main () {
    float L = texture2D(uPressure, vL).x;
    float R = texture2D(uPressure, vR).x;
    float T = texture2D(uPressure, vT).x;
    float B = texture2D(uPressure, vB).x;
    float C = texture2D(uPressure, vUv).x;
    float divergence = texture2D(uDivergence, vUv).x;
    float pressure = (L + R + B + T - divergence) * 0.25;
    gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
  }
`

const GRADIENT_SUBTRACT_FRAGMENT = `
  precision mediump float;
  precision mediump sampler2D;

  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uPressure;
  uniform sampler2D uVelocity;

  void main () {
    float L = texture2D(uPressure, vL).x;
    float R = texture2D(uPressure, vR).x;
    float T = texture2D(uPressure, vT).x;
    float B = texture2D(uPressure, vB).x;
    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity.xy -= vec2(R - L, T - B);
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`

/* Engine ------------------------------------------------------------------- */

export class SmokeEngine {
  constructor(canvas, options = {}) {
    this.canvas = canvas
    this.config = { ...DEFAULT_CONFIG, ...options }
    if (this.config.REDUCED_MOTION) {
      this.config.TURBULENCE_FORCE = 0.04
      this.config.REFILL_RATE = 0.1
      this.config.PATTERN_FLOW = [0, 0]
      this.config.FAR_DRIFT = [0, 0]
      this.config.BUOYANCY = 0
      this.config.INTRO_GUST = false
      this.config.IDLE_WIND = false
    }

    const { gl, ext } = this.getWebGLContext(canvas)
    this.gl = gl
    this.ext = ext
    if (!ext.supportLinearFiltering) {
      this.config.DYE_RESOLUTION = 512
      this.config.SHADING = false
    }

    this.pointer = {
      texcoordX: 0.5,
      texcoordY: 0.5,
      prevTexcoordX: 0.5,
      prevTexcoordY: 0.5,
      deltaX: 0,
      deltaY: 0,
      down: false,
      moved: false,
      active: false, // pointer is over the canvas (hover or touch)
    }

    // Smoothed pointer velocity (UV/s) — drives the gust
    this.velX = 0
    this.velY = 0

    this.simTime = 0
    this.destroyed = false

    // Adaptive quality state
    this.pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      this.config.MAX_DPR,
    )
    this.qualityTier = 0
    this.frameMs = 16.6
    this.slowStreak = 0
    this.fastStreak = 0

    // Ambient life state
    this.introActive = this.config.INTRO_GUST
    this.windEvent = null
    this.nextWindAt = 4 + Math.random() * 5
    this.lastInteraction = -10

    // Drain state. `getDrain` is supplied by the page (scroll position, 0..1);
    // the ramp is read every frame so the effect can be wound both ways.
    this.drain = { ramp: 0, target: [0.5, 0.5] }
    this.getDrain = options.getDrain ?? null
    this.draining = false
    this.sinkStrength = 0
    this.baseDissipation = this.config.DENSITY_DISSIPATION
    this.basePressure = this.config.PRESSURE_ITERATIONS
    this.dyeBackup = null
    this.backupAt = -1

    this.compilePrograms()
    this.initBlit()
    this.resizeCanvas()
    if (gl.drawingBufferWidth > 0 && gl.drawingBufferHeight > 0) {
      this.initFramebuffers()
      this.fillSmoke()
    }
    this.bindInput()

    this.lastUpdateTime = performance.now()
    this.raf = requestAnimationFrame(this.update)
  }

  /* Context ---------------------------------------------------------------- */

  getWebGLContext(canvas) {
    const params = {
      alpha: true,
      depth: false,
      stencil: false,
      antialias: false,
      preserveDrawingBuffer: false,
    }

    let gl = canvas.getContext('webgl2', params)
    const isWebGL2 = !!gl
    if (!isWebGL2)
      gl =
        canvas.getContext('webgl', params) ||
        canvas.getContext('experimental-webgl', params)

    let halfFloat
    let supportLinearFiltering
    if (isWebGL2) {
      gl.getExtension('EXT_color_buffer_float')
      supportLinearFiltering = gl.getExtension('OES_texture_float_linear')
    } else {
      halfFloat = gl.getExtension('OES_texture_half_float')
      supportLinearFiltering = gl.getExtension('OES_texture_half_float_linear')
    }

    gl.clearColor(0.0, 0.0, 0.0, 1.0)

    const halfFloatTexType = isWebGL2
      ? gl.HALF_FLOAT
      : halfFloat.HALF_FLOAT_OES
    let formatRGBA
    let formatRG
    let formatR

    if (isWebGL2) {
      formatRGBA = getSupportedFormat(
        gl,
        gl.RGBA16F,
        gl.RGBA,
        halfFloatTexType,
      )
      formatRG = getSupportedFormat(gl, gl.RG16F, gl.RG, halfFloatTexType)
      formatR = getSupportedFormat(gl, gl.R16F, gl.RED, halfFloatTexType)
    } else {
      formatRGBA = getSupportedFormat(gl, gl.RGBA, gl.RGBA, halfFloatTexType)
      formatRG = getSupportedFormat(gl, gl.RGBA, gl.RGBA, halfFloatTexType)
      formatR = getSupportedFormat(gl, gl.RGBA, gl.RGBA, halfFloatTexType)
    }

    return {
      gl,
      ext: {
        formatRGBA,
        formatRG,
        formatR,
        halfFloatTexType,
        supportLinearFiltering,
      },
    }

    function getSupportedFormat(gl, internalFormat, format, type) {
      if (!supportRenderTextureFormat(gl, internalFormat, format, type)) {
        switch (internalFormat) {
          case gl.R16F:
            return getSupportedFormat(gl, gl.RG16F, gl.RG, type)
          case gl.RG16F:
            return getSupportedFormat(gl, gl.RGBA16F, gl.RGBA, type)
          default:
            return null
        }
      }

      return {
        internalFormat,
        format,
      }
    }

    function supportRenderTextureFormat(gl, internalFormat, format, type) {
      const texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        internalFormat,
        4,
        4,
        0,
        format,
        type,
        null,
      )

      const fbo = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture,
        0,
      )

      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER)
      gl.deleteFramebuffer(fbo)
      gl.deleteTexture(texture)
      return status == gl.FRAMEBUFFER_COMPLETE
    }
  }

  /* Program helpers -------------------------------------------------------- */

  compileProgram(vertexSource, fragmentSource, keywords = null) {
    const gl = this.gl
    const vertexShader = this.compileShader(
      gl.VERTEX_SHADER,
      vertexSource,
      null,
    )
    const fragmentShader = this.compileShader(
      gl.FRAGMENT_SHADER,
      fragmentSource,
      keywords,
    )

    const program = gl.createProgram()
    gl.attachShader(program, vertexShader)
    gl.attachShader(program, fragmentShader)
    gl.linkProgram(program)

    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      console.error(gl.getProgramInfoLog(program))

    const uniforms = {}
    const uniformCount = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS)
    for (let i = 0; i < uniformCount; i++) {
      const name = gl.getActiveUniform(program, i).name
      uniforms[name] = gl.getUniformLocation(program, name)
    }

    // Shaders can be flagged for deletion once the program is linked.
    gl.deleteShader(vertexShader)
    gl.deleteShader(fragmentShader)

    return {
      program,
      uniforms,
      bind() {
        gl.useProgram(program)
      },
    }
  }

  compileShader(type, source, keywords) {
    const gl = this.gl
    if (keywords)
      source = keywords.map((k) => `#define ${k}\n`).join('') + source

    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      console.error(gl.getShaderInfoLog(shader))

    return shader
  }

  compilePrograms() {
    const advectionKeywords = []
    if (!this.ext.supportLinearFiltering)
      advectionKeywords.push('MANUAL_FILTERING')
    if (this.config.MACCORMACK) advectionKeywords.push('MACCORMACK')

    this.programs = {
      copy: this.compileProgram(BASE_VERTEX, COPY_FRAGMENT),
      clear: this.compileProgram(BASE_VERTEX, CLEAR_FRAGMENT),
      display: this.compileProgram(
        BASE_VERTEX,
        DISPLAY_FRAGMENT,
        this.config.SHADING ? ['SHADING'] : null,
      ),
      splat: this.compileProgram(BASE_VERTEX, SPLAT_FRAGMENT),
      radial: this.compileProgram(BASE_VERTEX, RADIAL_FRAGMENT),
      shock: this.compileProgram(BASE_VERTEX, SHOCK_FRAGMENT),
      suction: this.compileProgram(BASE_VERTEX, SUCTION_FRAGMENT),
      erase: this.compileProgram(BASE_VERTEX, ERASE_FRAGMENT),
      refill: this.compileProgram(BASE_VERTEX, REFILL_FRAGMENT),
      turbulence: this.compileProgram(BASE_VERTEX, TURBULENCE_FRAGMENT),
      buoyancy: this.compileProgram(BASE_VERTEX, BUOYANCY_FRAGMENT),
      blur: this.compileProgram(BASE_VERTEX, BLUR_FRAGMENT),
      mix: this.compileProgram(BASE_VERTEX, MIX_FRAGMENT),
      advection: this.compileProgram(
        BASE_VERTEX,
        ADVECTION_FRAGMENT,
        advectionKeywords,
      ),
      divergence: this.compileProgram(BASE_VERTEX, DIVERGENCE_FRAGMENT),
      curl: this.compileProgram(BASE_VERTEX, CURL_FRAGMENT),
      vorticity: this.compileProgram(BASE_VERTEX, VORTICITY_FRAGMENT),
      pressure: this.compileProgram(BASE_VERTEX, PRESSURE_FRAGMENT),
      gradientSubtract: this.compileProgram(
        BASE_VERTEX,
        GRADIENT_SUBTRACT_FRAGMENT,
      ),
    }
  }

  /* Blit quad -------------------------------------------------------------- */

  initBlit() {
    const gl = this.gl
    this.vertexBuffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]),
      gl.STATIC_DRAW,
    )
    this.indexBuffer = gl.createBuffer()
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer)
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint16Array([0, 1, 2, 0, 2, 3]),
      gl.STATIC_DRAW,
    )
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.enableVertexAttribArray(0)
  }

  blit(target, clear = false) {
    const gl = this.gl
    if (target == null) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    } else {
      gl.viewport(0, 0, target.width, target.height)
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo)
    }
    if (clear) {
      gl.clearColor(0.0, 0.0, 0.0, 1.0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    }
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0)
  }

  /* Framebuffers ----------------------------------------------------------- */

  createFBO(w, h, internalFormat, format, type, param) {
    const gl = this.gl
    gl.activeTexture(gl.TEXTURE0)
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, param)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, param)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      internalFormat,
      w,
      h,
      0,
      format,
      type,
      null,
    )

    const fbo = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    )
    gl.viewport(0, 0, w, h)
    gl.clear(gl.COLOR_BUFFER_BIT)

    return {
      texture,
      fbo,
      width: w,
      height: h,
      texelSizeX: 1.0 / w,
      texelSizeY: 1.0 / h,
      attach(id) {
        gl.activeTexture(gl.TEXTURE0 + id)
        gl.bindTexture(gl.TEXTURE_2D, texture)
        return id
      },
      dispose() {
        gl.deleteFramebuffer(fbo)
        gl.deleteTexture(texture)
      },
    }
  }

  createDoubleFBO(w, h, internalFormat, format, type, param) {
    let fbo1 = this.createFBO(w, h, internalFormat, format, type, param)
    let fbo2 = this.createFBO(w, h, internalFormat, format, type, param)

    return {
      width: w,
      height: h,
      texelSizeX: fbo1.texelSizeX,
      texelSizeY: fbo1.texelSizeY,
      get read() {
        return fbo1
      },
      set read(value) {
        fbo1 = value
      },
      get write() {
        return fbo2
      },
      set write(value) {
        fbo2 = value
      },
      swap() {
        const temp = fbo1
        fbo1 = fbo2
        fbo2 = temp
      },
      dispose() {
        fbo1.dispose()
        fbo2.dispose()
      },
    }
  }

  resizeFBO(target, w, h, internalFormat, format, type, param) {
    const newFBO = this.createFBO(w, h, internalFormat, format, type, param)
    const { copy } = this.programs
    copy.bind()
    this.gl.uniform1i(copy.uniforms.uTexture, target.attach(0))
    this.blit(newFBO)
    target.dispose()
    return newFBO
  }

  resizeDoubleFBO(target, w, h, internalFormat, format, type, param) {
    if (target.width == w && target.height == h) return target
    target.read = this.resizeFBO(
      target.read,
      w,
      h,
      internalFormat,
      format,
      type,
      param,
    )
    target.write = this.createFBO(w, h, internalFormat, format, type, param)
    target.width = w
    target.height = h
    target.texelSizeX = 1.0 / w
    target.texelSizeY = 1.0 / h
    return target
  }

  initFramebuffers() {
    const { config, ext, gl } = this
    const simRes = getResolution(gl, config.SIM_RESOLUTION)
    const dyeRes = getResolution(gl, config.DYE_RESOLUTION)

    const texType = ext.halfFloatTexType
    const rgba = ext.formatRGBA
    const rg = ext.formatRG
    const r = ext.formatR
    const filtering = ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST

    gl.disable(gl.BLEND)

    this.dye = this.dye
      ? this.resizeDoubleFBO(
          this.dye,
          dyeRes.width,
          dyeRes.height,
          rgba.internalFormat,
          rgba.format,
          texType,
          filtering,
        )
      : this.createDoubleFBO(
          dyeRes.width,
          dyeRes.height,
          rgba.internalFormat,
          rgba.format,
          texType,
          filtering,
        )

    this.velocity = this.velocity
      ? this.resizeDoubleFBO(
          this.velocity,
          simRes.width,
          simRes.height,
          rg.internalFormat,
          rg.format,
          texType,
          filtering,
        )
      : this.createDoubleFBO(
          simRes.width,
          simRes.height,
          rg.internalFormat,
          rg.format,
          texType,
          filtering,
        )

    // Snapshot buffer for reversible draining (dye resolution).
    if (this.dyeBackup) this.dyeBackup.dispose()
    this.dyeBackup = this.createFBO(
      dyeRes.width,
      dyeRes.height,
      rgba.internalFormat,
      rgba.format,
      texType,
      filtering,
    )
    this.backupAt = -1

    // Scratch buffer for the diffusion blur (dye resolution).
    const scratchSameSize =
      this.scratch &&
      this.scratch.width === dyeRes.width &&
      this.scratch.height === dyeRes.height
    if (this.scratch && !scratchSameSize) this.scratch.dispose()
    this.scratch = scratchSameSize
      ? this.scratch
      : this.createFBO(
          dyeRes.width,
          dyeRes.height,
          rgba.internalFormat,
          rgba.format,
          texType,
          filtering,
        )

    if (this.divergence) this.divergence.dispose()
    if (this.curl) this.curl.dispose()
    if (this.pressure) this.pressure.dispose()

    this.divergence = this.createFBO(
      simRes.width,
      simRes.height,
      r.internalFormat,
      r.format,
      texType,
      gl.NEAREST,
    )
    this.curl = this.createFBO(
      simRes.width,
      simRes.height,
      r.internalFormat,
      r.format,
      texType,
      gl.NEAREST,
    )
    this.pressure = this.createDoubleFBO(
      simRes.width,
      simRes.height,
      r.internalFormat,
      r.format,
      texType,
      gl.NEAREST,
    )
  }

  /* Smoke seeding & refill -------------------------------------------------- */

  fillSmoke() {
    // Seeds both dye buffers with the smoke pattern (uRefill = 1.0).
    const gl = this.gl
    const { refill } = this.programs
    refill.bind()
    gl.uniform1f(refill.uniforms.uRefill, 1.0)
    this.setRefillUniforms(refill)
    gl.uniform1i(refill.uniforms.uTexture, this.dye.read.attach(0))
    this.blit(this.dye.write)
    this.dye.swap()
    gl.uniform1i(refill.uniforms.uTexture, this.dye.read.attach(0))
    this.blit(this.dye.write)
    this.dye.swap()
  }

  setRefillUniforms(refill) {
    const gl = this.gl
    const { config } = this
    gl.uniform1f(refill.uniforms.uTime, this.simTime)
    gl.uniform1f(refill.uniforms.uScale, config.PATTERN_SCALE)
    gl.uniform2f(
      refill.uniforms.uFlow,
      config.PATTERN_FLOW[0],
      config.PATTERN_FLOW[1],
    )
    gl.uniform1f(refill.uniforms.uFloor, config.SMOKE_FLOOR)
  }

  /* Input ------------------------------------------------------------------- */

  bindInput() {
    this.onPointerEnter = (e) => {
      if (e.pointerType === 'mouse') this.pointer.active = true
    }
    this.onPointerLeave = () => {
      this.pointer.active = false
    }
    this.onPointerDown = (e) => {
      if (!e.isPrimary) return
      this.pointer.active = true
      this.pointer.down = true
      const [x, y] = this.eventPos(e)
      this.setPointerPosition(x, y)
      this.burst()
    }
    this.onPointerMove = (e) => {
      if (!e.isPrimary) return
      this.pointer.active = true
      const [x, y] = this.eventPos(e)
      this.movePointer(x, y)
    }
    this.onPointerEnd = (e) => {
      if (!e.isPrimary) return
      this.pointer.down = false
      if (e.pointerType !== 'mouse') this.pointer.active = false
    }
    this.onVisibility = () => {
      if (this.destroyed) return
      if (document.hidden) {
        cancelAnimationFrame(this.raf)
        this.raf = 0
      } else if (!this.raf && !this.paused) {
        this.lastUpdateTime = performance.now()
        this.raf = requestAnimationFrame(this.update)
      }
    }

    this.canvas.addEventListener('pointerenter', this.onPointerEnter)
    this.canvas.addEventListener('pointerleave', this.onPointerLeave)
    this.canvas.addEventListener('pointerdown', this.onPointerDown)
    this.canvas.addEventListener('pointermove', this.onPointerMove)
    this.canvas.addEventListener('pointerup', this.onPointerEnd)
    this.canvas.addEventListener('pointercancel', this.onPointerEnd)
    document.addEventListener('visibilitychange', this.onVisibility)
  }

  eventPos(e) {
    return [
      Math.floor(e.clientX * this.pixelRatio),
      Math.floor(e.clientY * this.pixelRatio),
    ]
  }

  setPointerPosition(posX, posY) {
    const p = this.pointer
    p.texcoordX = posX / this.canvas.width
    p.texcoordY = 1.0 - posY / this.canvas.height
    p.prevTexcoordX = p.texcoordX
    p.prevTexcoordY = p.texcoordY
    p.deltaX = 0
    p.deltaY = 0
    p.moved = false
  }

  movePointer(posX, posY) {
    const p = this.pointer
    p.prevTexcoordX = p.texcoordX
    p.prevTexcoordY = p.texcoordY
    p.texcoordX = posX / this.canvas.width
    p.texcoordY = 1.0 - posY / this.canvas.height
    p.deltaX = correctDeltaX(
      p.texcoordX - p.prevTexcoordX,
      this.canvas.width / this.canvas.height,
    )
    p.deltaY = correctDeltaY(
      p.texcoordY - p.prevTexcoordY,
      this.canvas.width / this.canvas.height,
    )
    // Sub-threshold deltas are sensor/hand jitter, not intent.
    const mag = Math.hypot(p.deltaX, p.deltaY)
    p.moved = mag > this.config.MOVE_EPSILON
  }

  applyInputs() {
    const p = this.pointer
    if (!p.active) return

    // The user takes over: cancel any ambient wind in progress.
    if (this.windEvent || this.introActive) {
      this.windEvent = null
      this.introActive = false
    }

    // Target velocity from the smoothed pointer motion, in UV/second.
    // Smoothing kills the frame-to-frame spikes that made fast motion
    // flicker; the cap keeps a fast flick from overpowering the field.
    const smoothing = this.config.GUST_SMOOTHING
    const rawVx = p.deltaX * 60
    const rawVy = p.deltaY * 60
    this.velX += (rawVx - this.velX) * smoothing
    this.velY += (rawVy - this.velY) * smoothing

    const vx = clamp(this.velX, -2.2, 2.2)
    const vy = clamp(this.velY, -2.2, 2.2)
    const speed = Math.min(Math.hypot(vx, vy) / 1.6, 1)

    // The cursor is a solid body: constant radial displacement...
    const radial = this.config.RADIAL_FORCE * (0.45 + speed * 1.7)
    this.radialPush(p.texcoordX, p.texcoordY, radial, this.config.RADIAL_RADIUS)

    // ...and constant erasing around it, stretched along the travel direction.
    const mag = Math.hypot(p.deltaX, p.deltaY)
    const dir =
      mag > 1e-6 ? [p.deltaX / mag, p.deltaY / mag] : [0, 0]
    const stretch = speed * this.config.ERASE_STRETCH
    this.eraseAt(
      p,
      this.config.ERASE_STRENGTH,
      this.config.ERASE_RADIUS,
      dir,
      stretch,
    )

    // Movement adds the aerodynamic bow shock and widens the carve.
    if (p.moved && speed > 0.02) {
      p.moved = false
      this.shock(p, vx / 1.6, vy / 1.6, speed)
      this.eraseAt(
        p,
        this.config.ERASE_STRENGTH,
        this.config.ERASE_RADIUS * (1 + speed * 0.6),
        dir,
        stretch * 1.5,
      )
    }
  }

  pointerDirection(p) {
    const mag = Math.hypot(p.deltaX, p.deltaY)
    if (mag <= 0) return { dir: [0, 0], mag: 0 }
    return { dir: [p.deltaX / mag, p.deltaY / mag], mag }
  }

  /* Aerodynamic bow shock --------------------------------------------------- */

  /**
   * The cursor is a body moving through gas. Rather than emitting a jet, it
   * deforms the surrounding flow field aerodynamically:
   *   - gas COMPRESSES against the leading tip and is shoved back,
   *   - it EVADES around the flanks (pushed perpendicular to travel),
   *   - and the wake DRAWS it back in behind the body.
   * The result is bidirectional: pressure ahead, suction behind.
   *
   * @param {number} vx normalised travel axis x (-1..1)
   * @param {number} vy normalised travel axis y (-1..1)
   * @param {number} speed 0..1 motion magnitude
   */
  shock(p, vx, vy, speed) {
    const mag = Math.hypot(vx, vy)
    if (mag < 1e-6) return
    const gl = this.gl
    const { shock } = this.programs
    const {
      SHOCK_FORCE,
      SHOCK_SUCTION,
      SHOCK_CORE,
      SHOCK_REACH,
      SHOCK_TRAVEL,
    } = this.config

    // Impulse for this frame. Scaling by travel keeps the disturbance tied to
    // real motion (no accumulation when the cursor sits still), while
    // SHOCK_TRAVEL sets the overall magnitude.
    const travel = Math.min(mag, 1) * speed * SHOCK_TRAVEL

    shock.bind()
    gl.uniform1i(shock.uniforms.uTarget, this.velocity.read.attach(0))
    gl.uniform1f(
      shock.uniforms.aspectRatio,
      this.canvas.width / this.canvas.height,
    )
    gl.uniform2f(shock.uniforms.point, p.texcoordX, p.texcoordY)
    gl.uniform2f(shock.uniforms.uAxis, vx / mag, vy / mag)
    gl.uniform1f(shock.uniforms.uCore, SHOCK_CORE)
    gl.uniform1f(shock.uniforms.uReach, SHOCK_REACH)
    gl.uniform1f(shock.uniforms.uShock, SHOCK_FORCE)
    gl.uniform1f(shock.uniforms.uSuction, SHOCK_SUCTION)
    gl.uniform1f(shock.uniforms.uTravel, travel)
    this.blit(this.velocity.write)
    this.velocity.swap()
  }

  burst() {
    // A short, strong puff on click/touch: blows a pocket of smoke open.
    const { GUST_FORCE, GUST_RADIUS, ERASE_RADIUS } = this.config
    const p = this.pointer
    const dx = GUST_FORCE * 4 * (Math.random() - 0.5)
    const dy = GUST_FORCE * 4 * (Math.random() - 0.5)
    this.splatVelocity(p.texcoordX, p.texcoordY, dx, dy, GUST_RADIUS * 2.2)
    this.eraseAt(p, 1.0, ERASE_RADIUS * 3, [0, 0], 0)
  }

  splatVelocity(x, y, dx, dy, radius) {
    const gl = this.gl
    const { splat } = this.programs
    splat.bind()
    gl.uniform1i(splat.uniforms.uTarget, this.velocity.read.attach(0))
    gl.uniform1f(
      splat.uniforms.aspectRatio,
      this.canvas.width / this.canvas.height,
    )
    gl.uniform2f(splat.uniforms.point, x, y)
    gl.uniform3f(splat.uniforms.color, dx, dy, 0.0)
    gl.uniform1f(splat.uniforms.radius, this.correctedRadius(radius))
    this.blit(this.velocity.write)
    this.velocity.swap()
  }

  /* Cursor exclusion & eraser ---------------------------------------------- */

  radialPush(x, y, strength, radius) {
    const gl = this.gl
    const { radial } = this.programs
    radial.bind()
    gl.uniform1i(radial.uniforms.uTarget, this.velocity.read.attach(0))
    gl.uniform1f(
      radial.uniforms.aspectRatio,
      this.canvas.width / this.canvas.height,
    )
    gl.uniform2f(radial.uniforms.point, x, y)
    gl.uniform1f(radial.uniforms.radius, this.correctedRadius(radius))
    gl.uniform1f(radial.uniforms.strength, strength)
    this.blit(this.velocity.write)
    this.velocity.swap()
  }

  eraseAt(p, strength, radius, dir = [0, 0], stretch = 0) {
    const gl = this.gl
    const { erase } = this.programs
    erase.bind()
    gl.uniform1i(erase.uniforms.uTarget, this.dye.read.attach(0))
    gl.uniform1f(
      erase.uniforms.aspectRatio,
      this.canvas.width / this.canvas.height,
    )
    gl.uniform2f(erase.uniforms.point, p.texcoordX, p.texcoordY)
    gl.uniform1f(erase.uniforms.radius, this.correctedRadius(radius))
    gl.uniform2f(erase.uniforms.uDir, dir[0], dir[1])
    gl.uniform1f(erase.uniforms.uStretch, stretch)
    gl.uniform1f(erase.uniforms.strength, strength)
    this.blit(this.dye.write)
    this.dye.swap()
  }

  correctedRadius(radius) {
    const aspectRatio = this.canvas.width / this.canvas.height
    return aspectRatio > 1 ? radius * aspectRatio : radius
  }

  /* Drain (scroll-scrubbed) ------------------------------------------------ */

  /**
   * The drain is a pure function of a 0..1 ramp handed in by the page, so it
   * is reversible: scrolling back out winds the smoke back in instead of
   * leaving a dead screen behind.
   *
   * Per frame the ramp drives:
   *   1. a vortex impulse (divergence-free, so the projection keeps it);
   *   2. a mass sink in the divergence field — the pressure solve then
   *      manufactures the converging inflow a real drain has;
   *   3. the mouth eraser swallowing what arrives;
   *   4. extra dye dissipation, held back until the flow has read.
   *
   * A solver cannot be rewound, so reversal is a snapshot: while the drain is
   * idle the field is copied every few hundred ms, and as the ramp falls the
   * field is blended back toward that copy.
   */
  captureBackup() {
    if (!this.dyeBackup) return
    const gl = this.gl
    const { copy } = this.programs
    copy.bind()
    gl.uniform1i(copy.uniforms.uTexture, this.dye.read.attach(0))
    this.blit(this.dyeBackup)
    this.backupAt = this.simTime
  }

  restoreFromBackup(amount) {
    if (!this.dyeBackup || amount <= 0.0005) return
    const gl = this.gl
    const { mix } = this.programs
    mix.bind()
    gl.uniform1i(mix.uniforms.uA, this.dye.read.attach(0))
    gl.uniform1i(mix.uniforms.uB, this.dyeBackup.attach(1))
    gl.uniform1f(mix.uniforms.uMix, clamp(amount, 0, 1))
    this.blit(this.dye.write)
    this.dye.swap()
  }

  suctionPass(ramp, dt) {
    const gl = this.gl
    const { suction } = this.programs
    const { config } = this
    suction.bind()
    gl.uniform1i(suction.uniforms.uTarget, this.velocity.read.attach(0))
    gl.uniform1f(
      suction.uniforms.aspectRatio,
      this.canvas.width / this.canvas.height,
    )
    gl.uniform2f(
      suction.uniforms.point,
      this.drain.target[0],
      this.drain.target[1],
    )
    gl.uniform1f(
      suction.uniforms.uStrength,
      config.SUCTION_STRENGTH * (0.35 + ramp) * dt * ramp,
    )
    gl.uniform1f(suction.uniforms.uSwirl, config.SUCTION_SWIRL)
    gl.uniform1f(suction.uniforms.uInflow, config.SUCTION_INFLOW)
    gl.uniform1f(suction.uniforms.uCore, config.SUCTION_CORE)
    this.blit(this.velocity.write)
    this.velocity.swap()
  }

  /** Everything the ramp touches, before the solver step. */
  drainPass(ramp, dt) {
    const { config } = this
    const [tx, ty] = this.drain.target

    // 1. the vortex (divergence-free — survives the projection intact)
    this.suctionPass(ramp, dt)

    // 2. the drain: mass leaves the domain here, so the solver produces the
    //    converging inflow itself (consumed by the divergence pass)
    this.sinkStrength = config.SUCTION_SINK * ramp

    // 3. the mouth swallows what reaches it — same eraser as the cursor
    this.eraseAt(
      { texcoordX: tx, texcoordY: ty },
      0.1 + ramp * 0.45,
      config.SUCTION_MOUTH * (0.22 + ramp * 0.5),
      [0, 0],
      0,
    )

    // 4. the field thins as it is consumed. Held back so the vortex reads
    //    first — a fade from the first frame hides the flow instead of
    //    revealing it.
    const decay = smoothstep01((ramp - 0.55) / 0.45)
    config.DENSITY_DISSIPATION =
      this.baseDissipation + config.SUCTION_DISSIPATION * decay

    // A wide sink puts real curvature in the pressure field; extra iterations
    // keep that from banding into contour rings.
    config.PRESSURE_ITERATIONS = Math.max(this.basePressure, 28)
  }

  getDrainRamp() {
    return this.getDrain ? clamp(this.getDrain(), 0, 1) : 0
  }

  /* Simulation -------------------------------------------------------------- */

  step(dt) {
    const gl = this.gl
    const {
      programs: prg,
      config,
      velocity,
      dye,
      divergence,
      curl,
      pressure,
    } = this

    gl.disable(gl.BLEND)

    // Curl-noise turbulence: multi-scale eddies keep the smoke churning.
    prg.turbulence.bind()
    gl.uniform1i(prg.turbulence.uniforms.uVelocity, velocity.read.attach(0))
    gl.uniform1f(prg.turbulence.uniforms.uTime, this.simTime)
    gl.uniform1f(
      prg.turbulence.uniforms.uForce,
      config.TURBULENCE_FORCE * dt * 60,
    )
    gl.uniform1f(prg.turbulence.uniforms.uScale, config.TURBULENCE_SCALE)
    gl.uniform1f(prg.turbulence.uniforms.uEps, config.TURBULENCE_EPS)
    gl.uniform2f(
      prg.turbulence.uniforms.uDrift,
      config.TURBULENCE_DRIFT[0],
      config.TURBULENCE_DRIFT[1],
    )
    if (this.pointer.active) {
      gl.uniform2f(
        prg.turbulence.uniforms.uPointer,
        this.pointer.texcoordX,
        this.pointer.texcoordY,
      )
    } else {
      gl.uniform2f(prg.turbulence.uniforms.uPointer, -10.0, -10.0)
    }
    gl.uniform1f(
      prg.turbulence.uniforms.uCalmRadius,
      config.CALM_RADIUS,
    )
    this.blit(velocity.write)
    velocity.swap()

    // Buoyancy: denser smoke rises in convective columns.
    prg.buoyancy.bind()
    gl.uniform1i(prg.buoyancy.uniforms.uVelocity, velocity.read.attach(0))
    gl.uniform1i(prg.buoyancy.uniforms.uDye, dye.read.attach(1))
    gl.uniform1f(
      prg.buoyancy.uniforms.uForce,
      config.BUOYANCY * dt * 60,
    )
    gl.uniform1f(prg.buoyancy.uniforms.uBase, config.BUOYANCY_BASE)
    gl.uniform1f(prg.buoyancy.uniforms.uTime, this.simTime)
    gl.uniform2f(
      prg.buoyancy.uniforms.uDrift,
      config.BUOYANCY_DRIFT[0],
      config.BUOYANCY_DRIFT[1],
    )
    this.blit(velocity.write)
    velocity.swap()

    prg.curl.bind()
    gl.uniform2f(
      prg.curl.uniforms.texelSize,
      velocity.texelSizeX,
      velocity.texelSizeY,
    )
    gl.uniform1i(prg.curl.uniforms.uVelocity, velocity.read.attach(0))
    this.blit(curl)

    prg.vorticity.bind()
    gl.uniform2f(
      prg.vorticity.uniforms.texelSize,
      velocity.texelSizeX,
      velocity.texelSizeY,
    )
    gl.uniform1i(prg.vorticity.uniforms.uVelocity, velocity.read.attach(0))
    gl.uniform1i(prg.vorticity.uniforms.uCurl, curl.attach(1))
    gl.uniform1f(prg.vorticity.uniforms.curl, config.CURL)
    gl.uniform1f(prg.vorticity.uniforms.dt, dt)
    this.blit(velocity.write)
    velocity.swap()

    prg.divergence.bind()
    gl.uniform2f(
      prg.divergence.uniforms.texelSize,
      velocity.texelSizeX,
      velocity.texelSizeY,
    )
    gl.uniform1i(prg.divergence.uniforms.uVelocity, velocity.read.attach(0))
    // Mass sink (only during the drain): the pressure solve converts this
    // negative divergence into real converging inflow.
    gl.uniform1f(prg.divergence.uniforms.uSink, this.sinkStrength)
    gl.uniform2f(
      prg.divergence.uniforms.uSinkPoint,
      this.drain.target[0],
      this.drain.target[1],
    )
    gl.uniform1f(
      prg.divergence.uniforms.uSinkRadius,
      config.SUCTION_SINK_RADIUS,
    )
    gl.uniform1f(
      prg.divergence.uniforms.aspectRatio,
      this.canvas.width / this.canvas.height,
    )
    this.blit(divergence)

    prg.clear.bind()
    gl.uniform1i(prg.clear.uniforms.uTexture, pressure.read.attach(0))
    gl.uniform1f(prg.clear.uniforms.value, config.PRESSURE)
    this.blit(pressure.write)
    pressure.swap()

    prg.pressure.bind()
    gl.uniform2f(
      prg.pressure.uniforms.texelSize,
      velocity.texelSizeX,
      velocity.texelSizeY,
    )
    gl.uniform1i(prg.pressure.uniforms.uDivergence, divergence.attach(0))
    for (let i = 0; i < config.PRESSURE_ITERATIONS; i++) {
      gl.uniform1i(prg.pressure.uniforms.uPressure, pressure.read.attach(1))
      this.blit(pressure.write)
      pressure.swap()
    }

    prg.gradientSubtract.bind()
    gl.uniform2f(
      prg.gradientSubtract.uniforms.texelSize,
      velocity.texelSizeX,
      velocity.texelSizeY,
    )
    gl.uniform1i(
      prg.gradientSubtract.uniforms.uPressure,
      pressure.read.attach(0),
    )
    gl.uniform1i(
      prg.gradientSubtract.uniforms.uVelocity,
      velocity.read.attach(1),
    )
    this.blit(velocity.write)
    velocity.swap()

    prg.advection.bind()
    gl.uniform2f(
      prg.advection.uniforms.texelSize,
      velocity.texelSizeX,
      velocity.texelSizeY,
    )
    if (!this.ext.supportLinearFiltering)
      gl.uniform2f(
        prg.advection.uniforms.dyeTexelSize,
        velocity.texelSizeX,
        velocity.texelSizeY,
      )
    const velocityId = velocity.read.attach(0)
    gl.uniform1i(prg.advection.uniforms.uVelocity, velocityId)
    gl.uniform1i(prg.advection.uniforms.uSource, velocityId)
    gl.uniform1f(prg.advection.uniforms.dt, dt)
    gl.uniform2f(prg.advection.uniforms.uClamp, -1000.0, 1000.0)
    gl.uniform1f(
      prg.advection.uniforms.dissipation,
      config.VELOCITY_DISSIPATION,
    )
    this.blit(velocity.write)
    velocity.swap()

    if (!this.ext.supportLinearFiltering)
      gl.uniform2f(
        prg.advection.uniforms.dyeTexelSize,
        dye.texelSizeX,
        dye.texelSizeY,
      )
    gl.uniform1i(prg.advection.uniforms.uVelocity, velocity.read.attach(0))
    gl.uniform1i(prg.advection.uniforms.uSource, dye.read.attach(1))
    gl.uniform2f(prg.advection.uniforms.uClamp, 0.0, 2.0)
    gl.uniform1f(
      prg.advection.uniforms.dissipation,
      config.DENSITY_DISSIPATION,
    )
    this.blit(dye.write)
    dye.swap()

    // Diffusion: softens dye edges, breaking the liquid look.
    this.diffuseDye(dt)

    // Refill: cleared smoke creeps back toward the animated pattern. Skipped
    // while draining — the field is being consumed, not replenished.
    if (!this.draining) {
      prg.refill.bind()
      gl.uniform1i(prg.refill.uniforms.uTexture, dye.read.attach(0))
      gl.uniform1f(
        prg.refill.uniforms.uRefill,
        Math.min(config.REFILL_RATE * dt, 1.0),
      )
      this.setRefillUniforms(prg.refill)
      this.blit(dye.write)
      dye.swap()
    }
  }

  diffuseDye(dt) {
    const { config, gl, dye, scratch } = this
    const { blur, mix, copy } = this.programs
    const k = Math.min(config.DIFFUSION * dt, 0.08)
    if (k <= 0.0001) return

    // Horizontal blur: dye.read → scratch
    blur.bind()
    gl.uniform1i(blur.uniforms.uTexture, dye.read.attach(0))
    gl.uniform2f(blur.uniforms.uOffset, dye.texelSizeX, 0.0)
    this.blit(scratch)

    // Vertical blur: scratch → dye.write
    gl.uniform1i(blur.uniforms.uTexture, scratch.attach(0))
    gl.uniform2f(blur.uniforms.uOffset, 0.0, dye.texelSizeY)
    this.blit(dye.write)

    // Mix blurred back in: scratch = mix(dye.read, dye.write, k)
    mix.bind()
    gl.uniform1i(mix.uniforms.uA, dye.read.attach(0))
    gl.uniform1i(mix.uniforms.uB, dye.write.attach(1))
    gl.uniform1f(mix.uniforms.uMix, k)
    this.blit(scratch)

    // Copy result into dye.read for the refill pass.
    copy.bind()
    gl.uniform1i(copy.uniforms.uTexture, scratch.attach(0))
    this.blit(dye.read)
  }

  render() {
    const gl = this.gl
    // Clear to *transparent* before compositing. The display pass is a blended
    // draw: with no clear, a frame whose smoke has fully drained leaves the
    // previous frame's pixels on the canvas.
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.clearColor(0.0, 0.0, 0.0, 0.0)
    gl.clear(gl.COLOR_BUFFER_BIT)

    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.enable(gl.BLEND)
    this.drawDisplay()
  }

  drawDisplay() {
    const gl = this.gl
    const { display } = this.programs
    const { config, dye } = this
    const width = gl.drawingBufferWidth
    const height = gl.drawingBufferHeight

    display.bind()
    if (config.SHADING) {
      gl.uniform2f(display.uniforms.texelSize, 1.0 / width, 1.0 / height)
      gl.uniform1f(display.uniforms.uTime, this.simTime)
      gl.uniform3f(
        display.uniforms.uLightColor,
        config.LIGHT_COLOR[0],
        config.LIGHT_COLOR[1],
        config.LIGHT_COLOR[2],
      )
      gl.uniform3f(
        display.uniforms.uFarColor,
        config.FAR_COLOR[0],
        config.FAR_COLOR[1],
        config.FAR_COLOR[2],
      )
      gl.uniform2f(
        display.uniforms.uLight,
        config.LIGHT_DIR[0],
        config.LIGHT_DIR[1],
      )
      gl.uniform1f(display.uniforms.uAbsorption, config.ABSORPTION)
      gl.uniform1f(display.uniforms.uAmbient, config.AMBIENT)
      gl.uniform1f(display.uniforms.uFarScale, config.FAR_SCALE)
      gl.uniform1f(display.uniforms.uFarOpacity, config.FAR_OPACITY)
      gl.uniform1f(display.uniforms.uFarLo, config.FAR_LO)
      gl.uniform1f(display.uniforms.uFarHi, config.FAR_HI)
      gl.uniform2f(
        display.uniforms.uFarDrift,
        config.FAR_DRIFT[0] * this.simTime,
        config.FAR_DRIFT[1] * this.simTime,
      )
    }
    gl.uniform1i(display.uniforms.uTexture, dye.read.attach(0))
    this.blit(null)
  }

  /* Frame loop -------------------------------------------------------------- */

  calcDeltaTime() {
    const now = performance.now()
    let dt = (now - this.lastUpdateTime) / 1000
    dt = Math.min(dt, 0.016666)
    this.lastUpdateTime = now
    return dt
  }

  update = () => {
    if (this.destroyed) return
    const frameStart = performance.now()
    const dt = this.calcDeltaTime()

    if (this.resizeCanvas()) {
      this.initFramebuffers()
      // Never reseed mid-drain: the field is being consumed, not rebuilt.
      if (!this.draining) this.fillSmoke()
    }

    this.simTime += dt

    const prev = this.drain.ramp
    const ramp = this.getDrainRamp()
    this.drain.ramp = ramp
    this.draining = ramp > 0.004

    if (this.draining) {
      this.drainPass(ramp, dt)
      this.step(dt)
      // Winding back out only: blend toward the pre-drain snapshot in
      // proportion to how far the ramp fell. Restoring unconditionally would
      // feed pristine smoke back in while scrolling *down*, and the vortex
      // would never form.
      const rewound = prev - ramp
      if (rewound > 0.0005) this.restoreFromBackup(rewound * 2.5)
    } else {
      // Idle: keep the snapshot fresh so the next drain starts from a field
      // that can be returned to.
      if (this.simTime - this.backupAt > 0.6) this.captureBackup()
      this.sinkStrength = 0
      this.config.DENSITY_DISSIPATION = this.baseDissipation
      this.config.PRESSURE_ITERATIONS = this.basePressure
      this.applyInputs()
      this.updateAmbientWind(dt)
      this.step(dt)
    }

    this.render()

    // Adaptive quality: measure the real frame cost and step the dye
    // resolution down (or back up) to hold 60fps on this device.
    const cost = performance.now() - frameStart
    this.frameMs = this.frameMs * 0.95 + cost * 0.05
    this.updateQuality()

    if (!this.paused) this.raf = requestAnimationFrame(this.update)
  }

  /* Ambient wind — welcome sweep + idle gusts ------------------------------ */

  updateAmbientWind(dt) {
    if (this.config.REDUCED_MOTION) return

    // Welcome sweep on load: a gentle gust front crosses the screen.
    if (this.introActive) {
      const T = 1.8
      if (this.simTime < T) {
        const x = this.simTime / T
        const y = 0.55 + 0.12 * Math.sin(this.simTime * 4.2)
        this.splatVelocity(
          x,
          y,
          (this.config.GUST_FORCE / T) * dt,
          0,
          this.config.GUST_RADIUS * 1.6,
        )
      } else {
        this.introActive = false
      }
    }

    if (!this.config.IDLE_WIND) return
    if (this.pointer.active) {
      this.lastInteraction = this.simTime
      return
    }

    // Idle wind: after a quiet period, occasional ambient gusts sweep the
    // smoke — keeps the scene alive without ever fighting the user.
    if (!this.windEvent) {
      if (
        this.simTime - this.lastInteraction > 3 &&
        this.simTime >= this.nextWindAt
      ) {
        this.startWindEvent()
      }
      return
    }

    const e = this.windEvent
    const progress = (this.simTime - e.t0) / e.duration
    if (progress >= 1) {
      this.windEvent = null
      this.nextWindAt = this.simTime + 6 + Math.random() * 10
      return
    }

    const x = e.x0 + (e.x1 - e.x0) * progress
    const y = e.y0 + (e.y1 - e.y0) * progress
    const fx = e.dx * this.config.GUST_FORCE * e.speed * dt
    const fy = e.dy * this.config.GUST_FORCE * e.speed * dt
    this.splatVelocity(x, y, fx, fy, this.config.GUST_RADIUS * 1.4)

    // Turbulent front breaks the gust into eddies.
    const jitter = this.config.GUST_FORCE * e.speed * dt
    this.splatVelocity(
      x + (Math.random() - 0.5) * 0.05,
      y + (Math.random() - 0.5) * 0.05,
      fx * 0.3 + (Math.random() - 0.5) * jitter * 2,
      fy * 0.3 + (Math.random() - 0.5) * jitter * 2,
      this.config.GUST_RADIUS * 0.6,
    )
  }

  startWindEvent() {
    const ang = Math.random() * Math.PI * 2
    let dx = Math.cos(ang)
    let dy = Math.sin(ang) * 0.7 // bias horizontal
    const len = Math.hypot(dx, dy)
    dx /= len
    dy /= len
    this.windEvent = {
      t0: this.simTime,
      duration: 1.1 + Math.random() * 0.6,
      speed: 1.0,
      dx,
      dy,
      x0: 0.5 - dx * 0.65,
      y0: 0.5 - dy * 0.65,
      x1: 0.5 + dx * 0.65,
      y1: 0.5 + dy * 0.65,
    }
  }

  /* Adaptive quality -------------------------------------------------------- */

  updateQuality() {
    if (!this.config.AUTO_QUALITY) return
    const maxTier = this.config.DYE_LEVELS.length - 1

    if (this.frameMs > 26) {
      this.slowStreak += 1
      this.fastStreak = 0
    } else if (this.frameMs < 14) {
      this.fastStreak += 1
      this.slowStreak = 0
    } else {
      this.slowStreak = 0
      this.fastStreak = 0
    }

    if (this.slowStreak > 40 && this.qualityTier < maxTier) {
      this.qualityTier += 1
      this.applyQualityTier()
      this.slowStreak = 0
    } else if (this.fastStreak > 240 && this.qualityTier > 0) {
      this.qualityTier -= 1
      this.applyQualityTier()
      this.fastStreak = 0
    }
  }

  applyQualityTier() {
    this.config.DYE_RESOLUTION = this.config.DYE_LEVELS[this.qualityTier]
    this.config.PRESSURE_ITERATIONS = this.qualityTier >= 2 ? 12 : 20
    this.basePressure = this.config.PRESSURE_ITERATIONS
    this.initFramebuffers()
    this.fillSmoke()
  }

  resizeCanvas() {
    const { canvas } = this
    this.pixelRatio = Math.min(
      window.devicePixelRatio || 1,
      this.config.MAX_DPR,
    )
    const width = Math.floor(canvas.clientWidth * this.pixelRatio)
    const height = Math.floor(canvas.clientHeight * this.pixelRatio)
    if (canvas.width != width || canvas.height != height) {
      canvas.width = width
      canvas.height = height
      return true
    }
    return false
  }

  /* Teardown ---------------------------------------------------------------- */

  /**
   * Stop sampling and drawing without tearing the sim down.
   *
   * The page keeps this engine alive across the whole section so the smoke
   * winds back in when the reader scrolls up; pausing is what stops it costing
   * a frame once the room is covering it.
   */
  setPaused(paused) {
    if (this.destroyed) return
    this.paused = Boolean(paused)

    if (this.paused) {
      cancelAnimationFrame(this.raf)
      this.raf = 0
      return
    }

    if (!this.raf && !document.hidden) {
      // Reset the clock, or the first resumed frame steps by the whole pause.
      this.lastUpdateTime = performance.now()
      this.raf = requestAnimationFrame(this.update)
    }
  }

  destroy() {
    if (this.destroyed) return
    this.destroyed = true
    cancelAnimationFrame(this.raf)

    this.canvas.removeEventListener('pointerenter', this.onPointerEnter)
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave)
    this.canvas.removeEventListener('pointerdown', this.onPointerDown)
    this.canvas.removeEventListener('pointermove', this.onPointerMove)
    this.canvas.removeEventListener('pointerup', this.onPointerEnd)
    this.canvas.removeEventListener('pointercancel', this.onPointerEnd)
    document.removeEventListener('visibilitychange', this.onVisibility)

    const gl = this.gl
    for (const program of Object.values(this.programs))
      gl.deleteProgram(program.program)
    gl.deleteBuffer(this.vertexBuffer)
    gl.deleteBuffer(this.indexBuffer)

    this.dye?.dispose()
    this.velocity?.dispose()
    this.scratch?.dispose()
    this.divergence?.dispose()
    this.curl?.dispose()
    this.pressure?.dispose()
  }
}

/* Small utilities ---------------------------------------------------------- */

function getResolution(gl, resolution) {
  let aspectRatio = gl.drawingBufferWidth / gl.drawingBufferHeight
  if (aspectRatio < 1) aspectRatio = 1.0 / aspectRatio

  const min = Math.round(resolution)
  const max = Math.round(resolution * aspectRatio)

  if (gl.drawingBufferWidth > gl.drawingBufferHeight)
    return { width: max, height: min }
  return { width: min, height: max }
}

function correctDeltaX(delta, aspectRatio) {
  return aspectRatio < 1 ? delta * aspectRatio : delta
}

function correctDeltaY(delta, aspectRatio) {
  return aspectRatio > 1 ? delta / aspectRatio : delta
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value
}

function smoothstep01(value) {
  const t = clamp(value, 0, 1)
  return t * t * (3 - 2 * t)
}
