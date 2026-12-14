/**
 * GLSL for the problem/solution room.
 *
 * Everything here is procedural on purpose: the room is flat white, the fire is
 * the only saturated colour on the page, and none of it ships a texture.
 *
 * Blending note: the room sits on a *white* background, so additive blending is
 * wrong for the fire — white plus orange is white. The flames use normal alpha,
 * and the warm light they throw is painted with *multiply* (white times orange
 * is orange), which is the only way to tint a white room without burning it
 * out.
 *
 * Fire model, after how pyro is built by hand rather than by physics: a
 * temperature field, fed at the root, advected upward, and *eroded unevenly by
 * a cooling field*. The erosion is the whole trick — a smooth mask around a
 * rising shape gives a cone or a "glob of toothpaste", while a cooling field
 * that eats the fuel budget at different rates per column ends the flame in
 * separate tongues, at different heights, with dark gaps between them.
 */

/** Value noise + fbm, shared by every shader in the room. */
export const NOISE = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  /* Three octaves for the full-screen passes. The fourth was below a pixel of
     visible difference and these shaders run on every fragment of a large
     plane — the room is covered twice over by plume and flame quads. */
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * vnoise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }
`

/* Type ------------------------------------------------------------------- */

/** Extruded headline type: position in the glyph's own space, for the grid. */
export const TYPE_VERTEX = /* glsl */ `
  varying vec3 vLocal;

  void main() {
    vLocal = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/**
 * The face of the 3D headline.
 *
 * The type is filled with the room's own grid — the same hairlines that are on
 * the floor and the wall, at the same weight — so the headline reads as part of
 * the studio rather than as a logo dropped on top of it. The lines are drawn in
 * the accent, not in grey: on ink, a grey grid disappears and a lime one looks
 * like a technical drawing.
 *
 * `uScan` is a bright band that travels up the line while it arrives. It is
 * written every frame from the reveal ramp, so the sweep is a function of
 * scroll, not a timed animation: scroll back and the band runs back down.
 */
export const TYPE_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform vec3 uInk;
  uniform vec3 uInkDeep;
  uniform vec3 uLine;
  uniform float uSpacing;

  varying vec3 vLocal;

  void main() {
    /* A shallow gradient down the glyph, so the block has a light direction
       even though the face is unlit. */
    vec3 col = mix(uInkDeep, uInk, smoothstep(-0.4, 0.9, vLocal.y / max(uSpacing * 9.0, 1e-4)));

    /* fwidth keeps every line the same weight at any depth (the type is turned
       and extruded), which a fixed-width grid cannot do. The lines are a
       slightly lighter *ink*, not a highlight: matte, tonal, no glow. */
    vec2 g = vLocal.xy / max(uSpacing, 1e-4);
    vec2 w = max(fwidth(g), vec2(1e-5));
    vec2 d = abs(fract(g - 0.5) - 0.5) / w;
    float minor = uSpacing > 0.0 ? 1.0 - min(min(d.x, d.y), 1.0) : 0.0;

    vec2 g5 = g / 5.0;
    vec2 w5 = max(fwidth(g5), vec2(1e-5));
    vec2 d5 = abs(fract(g5 - 0.5) - 0.5) / w5;
    float major = uSpacing > 0.0 ? 1.0 - min(min(d5.x, d5.y), 1.0) : 0.0;

    col = mix(col, uLine, minor * 0.5);
    col = mix(col, uLine, major * 0.8);

    gl_FragColor = vec4(col, 1.0);
  }
`

/* Grid ------------------------------------------------------------------- */

export const GRID_VERTEX = /* glsl */ `
  varying vec3 vWorld;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

/**
 * Two line weights (1 and 5 cells), distance-faded so the plane dissolves into
 * the background instead of ending on a hard edge.
 *
 * uAxis picks the plane: 0 = floor (xz), 1 = wall (xy).
 */
export const GRID_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform vec3 uBase;
  uniform vec3 uHaze;
  uniform vec3 uLine;
  uniform vec3 uLineMajor;
  uniform float uSpacing;
  uniform vec2 uFade;
  uniform float uStrength;
  uniform int uAxis;
  /* 1 = opaque. Section 3 fades its grids up out of the drawing sheet that the
     stage opens on, so the paper has to be able to show through them. */
  uniform float uOpacity;

  /* Firelight. A fire does not just sit in a room, it paints the room: the
     paper near it takes on its colour and the light beats with the flames.
     Done here, in the surface's own shader, rather than as a glow plane laid
     over the scene — a light that is part of the surface can never show the
     edge of its own geometry. */
  uniform vec3 uFirePos;
  uniform vec3 uFireTint;
  uniform float uFireGlow;
  uniform float uFireRadius;

  varying vec3 vWorld;

  float gridMask(vec2 coord, float spacing) {
    vec2 g = coord / spacing;
    // Screen-space derivative keeps the line one pixel wide at every depth.
    vec2 d = abs(fract(g - 0.5) - 0.5) / fwidth(g);
    return 1.0 - min(min(d.x, d.y), 1.0);
  }

  void main() {
    vec2 coord = uAxis == 0 ? vWorld.xz : vWorld.xy;

    float fine = gridMask(coord, uSpacing);
    float major = gridMask(coord, uSpacing * 5.0);

    float dist = distance(vWorld, cameraPosition);
    float fade = 1.0 - smoothstep(uFade.x, uFade.y, dist);

    /* Atmosphere: the paper warms and cools with distance, so the studio has a
       back instead of being one flat value. Subtle on purpose — a few values,
       not a gradient you can point at. */
    vec3 col = mix(uBase, uHaze, smoothstep(uFade.x, uFade.y, dist) * 0.85);
    col = mix(col, uLine, fine * 0.5 * fade * uStrength);
    col = mix(col, uLineMajor, major * 0.85 * fade * uStrength);

    /* Firelight pool: a hard-edged inverse falloff, so it is a pool on the
       floor and a wash up the wall rather than a sphere. Tinting
       multiplicatively is what makes it read on paper — there is no headroom
       to add light to white. */
    float fireDist = distance(vWorld, uFirePos);
    float t = clamp(1.0 - fireDist / uFireRadius, 0.0, 1.0);
    // Smoothstep first, so the falloff reaches zero with a flat gradient and
    // the edge of the pool cannot be seen as a boundary on the paper.
    float pool = t * t * (3.0 - 2.0 * t);
    pool *= pool;
    col *= mix(vec3(1.0), uFireTint, pool * uFireGlow);

    gl_FragColor = vec4(col, uOpacity);
  }
`

/* Fire ------------------------------------------------------------------- */

export const FIRE_VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/**
 * A flame quad.
 *
 * uv.y is the root (0) to the top of the quad (1); uv.x is centred. The whole
 * flame — tongues, flicker, hot core — comes out of one temperature field:
 *
 *   1. fuel: full at the root, spent by the top of the quad;
 *   2. cooling: a noise field advected upward that removes fuel unevenly, so
 *      the columns burn out at different heights;
 *   3. a lateral envelope that narrows with height, so the surviving heat is
 *      carried in a tapering body.
 *
 * Colour is then a blackbody ramp of that temperature: soot red at the fringe,
 * orange in the body, amber only in the core. It never reaches white — the room
 * is white, and a white-hot pixel is a hole in the flame.
 */
export const FIRE_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uIntensity;
  uniform float uSeed;
  uniform float uSpeed;

  varying vec2 vUv;

  ${NOISE}

  /* A blackbody ramp pushed hard towards saturated: soot red at the fringe,
     a broad orange body, amber where the fuel is freshest, and a white-hot
     pinch only in the very core. The previous ramp spent most of its range in
     washed-out oranges, which is what made a whole fire look like a marker
     drawing of one. */
  vec3 blackbody(float t) {
    vec3 c = vec3(0.16, 0.015, 0.008);
    c = mix(c, vec3(0.62, 0.06, 0.010), smoothstep(0.02, 0.14, t));
    c = mix(c, vec3(1.00, 0.18, 0.015), smoothstep(0.12, 0.30, t));
    c = mix(c, vec3(1.00, 0.40, 0.030), smoothstep(0.28, 0.50, t));
    c = mix(c, vec3(1.00, 0.66, 0.090), smoothstep(0.48, 0.74, t));
    c = mix(c, vec3(1.00, 0.92, 0.480), smoothstep(0.76, 1.00, t));
    return c;
  }

  void main() {
    float y = clamp(vUv.y, 0.0, 1.0);
    float x = (vUv.x - 0.5) * 2.0;
    float t = uTime * uSpeed;

    /* Wind. A flame is anchored at its root, so the lean grows with the height;
       three waves out of phase make it sway, shiver and snap instead of
       swinging like a metronome. */
    float lean =
      (sin(t * 0.9 + uSeed * 3.1) * 0.10 +
       sin(t * 2.6 + uSeed) * 0.055 +
       sin(t * 5.7 + uSeed * 2.0) * 0.022) * pow(y, 1.5);
    float px = x - lean;

    /* Two advected fields: the coarse one decides where the fuel runs out (the
       flame ends in separate tongues at different heights instead of a cone)
       and the fine one frays the silhouette, so the outline is torn rather than
       drawn. */
    vec2 q1 = vec2(px * 2.1 + uSeed * 5.0, y * 2.6 - t * 3.0);
    float w1 = fbm(q1 * 1.2 + uSeed * 1.7);
    float carve = fbm(q1 * 2.1 + w1 * 1.5);
    float shred = vnoise(vec2(px * 6.0 + uSeed * 7.0, y * 7.0 - t * 5.4));

    float width = mix(1.0, 0.07, pow(y, 1.1));
    // The fray: a hard-edged tongue needs a broken edge, not a feathered one.
    width *= 0.72 + 0.5 * shred;

    float body = smoothstep(width, width * 0.5, abs(px));

    float fuel = pow(1.0 - y, 0.55);
    float burn = fuel * 1.28 - carve * 0.86;
    // The root is fed whatever the noise says — a fire has a base.
    burn = max(burn, (1.0 - y * 2.6) * 0.85);

    float heat = clamp(burn, 0.0, 1.0) * body;

    /* Internal streaks. A body at one temperature is a cut-out; real flame is
       bands of burning gas with cooler gaps between them. */
    float streak = fbm(vec2(px * 5.4 + uSeed * 9.0, y * 2.0 - t * 4.6));
    heat *= 0.45 + 0.85 * streak;

    /* Hot only at the root, and compressed hard: the gamma is what keeps the
       body orange. Without it every tongue saturates to yellow and the whole
       fire reads as a coloured-in drawing. */
    float core = smoothstep(0.40, 0.0, length(vec2(px * 2.2, y * 1.35)));
    heat = clamp(heat * (0.85 + core * 0.55), 0.0, 1.0);
    heat = pow(heat, 1.55);

    /* Flicker: three incommensurate beats, one of them fast enough to read as
       the crackle rather than as a pulse. */
    float flicker =
      0.90 + 0.07 * sin(t * 14.0 + uSeed * 5.0) +
      0.05 * sin(t * 6.1 + uSeed * 2.0) + 0.03 * sin(t * 23.0 + uSeed);
    heat = clamp(heat * flicker, 0.0, 1.0);

    vec3 col = blackbody(heat);

    /* A narrow, faint skirt around the tongue: on white paper a flame with no
       aura looks pasted on, and this is the cheapest way to give it one that
       cannot show its own geometry edge. Narrow — a wide one is a glow. */
    float halo = smoothstep(1.15, 0.25, abs(px)) * smoothstep(0.85, 0.05, y) * 0.5;
    col = mix(col, vec3(0.95, 0.26, 0.03), clamp(halo, 0.0, 1.0) * 0.5);

    /* Alpha is temperature, plus the skirt. A high exponent is what gives the
       tongue an edge: a soft ramp makes a sail of mist. */
    float alpha = pow(heat, 1.2) * uIntensity;
    alpha = max(alpha, halo * uIntensity * 0.22);
    alpha *= smoothstep(0.0, 0.03, y);

    /* Overdrive: the room is drawn flat, so anything brighter than paper only
       reaches the screen through the bloom pass, and bloom wants HDR values. */
    col *= 1.25 + heat * 0.8;

    gl_FragColor = vec4(col, alpha);
  }
`

/* Smoke ------------------------------------------------------------------ */

export const PLUME_VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/**
 * The smoke column, as a camera-facing impostor rather than a cone mesh.
 *
 * A shell of cones was tried first and looked like pleated cloth: the surface
 * of a low-poly cylinder gives hard vertical bands where it turns edge-on, and
 * the UV noise repeats around the circumference. Since the camera is fixed, an
 * impostor can fake the same volume with a cone-shaped density field eroded by
 * domain-warped noise — soft edges, no bands.
 *
 * It is lit by what it comes from: warm soot near the fire, cool grey as it
 * climbs and cools, and it thins out rather than stopping. Black smoke on white
 * reads as ink, not smoke — that was the previous version's problem.
 *
 * uv.y is the base (0) to the top of the column (1); uv.x is centred.
 */
export const PLUME_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uOpacity;
  uniform float uSeed;

  varying vec2 vUv;

  ${NOISE}

  void main() {
    float h = clamp(vUv.y, 0.0, 1.0);
    float x = (vUv.x - 0.5) * 2.0;

    /* Widens as it rises, and drifts: a column over a fire is not vertical, it
       bends with the wind it makes. */
    float width = mix(0.12, 0.86, pow(h, 0.5));
    float lean = sin(h * 3.0 - uTime * 0.35 + uSeed) * 0.26 * h + h * h * 0.30;
    float px = x - lean;

    // Local cone space, so the noise stretches with the widening column.
    vec2 q = vec2((px / max(width, 0.05)) * 1.7 + uSeed * 3.0, h * 3.1 - uTime * 0.55);

    /* Billows first: a big, strongly warped field makes lobes that read as
       separate puffs rolling into each other. A fine field on top only tears
       the edges — at high weight it turns the column into vertical streaks,
       which is what makes smoke look like a smudge instead of smoke. */
    float warp = fbm(q * 1.5 + vec2(0.0, uTime * 0.22));
    float coarse = fbm(q * 2.1 + warp * 1.7);
    float fine = vnoise(q * 3.6 + vec2(0.0, -uTime * 1.0));

    float n = coarse + fine * 0.14;
    // A hard step: the puffs need edges, not a gradient — a soft one is fog.
    n = smoothstep(0.58, 0.84, n);

    float inside = smoothstep(1.0, 0.42, abs(px) / max(width, 0.001));
    float root = smoothstep(0.0, 0.05, h);
    float head = smoothstep(1.0, 0.42, h);

    float density = inside * n * root * head;

    /* Soot. Warm and nearly black where the fire is still cooking it, cooling
       to charcoal as it climbs, with the lit faces of the billows a little
       lighter. On white paper this is the only value that reads as smoke: a
       mid grey is a stain. */
    vec3 col = mix(vec3(0.28, 0.11, 0.05), vec3(0.055, 0.050, 0.048), smoothstep(0.0, 0.22, h));
    col = mix(col, vec3(0.20, 0.20, 0.21), smoothstep(0.22, 0.75, h));
    col = mix(col, vec3(0.46, 0.46, 0.47), smoothstep(0.55, 0.95, n) * 0.35);

    float alpha = pow(clamp(density * 2.6, 0.0, 1.0), 0.9) * uOpacity;

    gl_FragColor = vec4(col, alpha);
  }
`

/* Embers ----------------------------------------------------------------- */

/**
 * Sparks off the fire, as points.
 *
 * A fire that throws nothing looks like a diagram of a fire. These rise, drift
 * with the same wind the flames lean into, cool from amber to soot red, and
 * wink out — all in the vertex/fragment pair, so a hundred of them are one
 * draw call and no CPU work per frame.
 */
export const EMBER_VERTEX = /* glsl */ `
  attribute vec3 aSeed; // x: phase, y: rise speed, z: size

  uniform float uTime;
  uniform float uSpread;
  uniform float uHeight;

  varying float vLife;
  varying float vHeat;

  void main() {
    float life = fract(uTime * aSeed.y * 0.22 + aSeed.x);
    vLife = life;
    vHeat = 1.0 - life;

    vec3 p = position;
    p.y += life * uHeight * (0.55 + aSeed.y * 0.9);
    p.x += (sin(life * 7.0 + aSeed.x * 41.0) * 0.5 + 0.35) * uSpread * life;
    p.z += cos(life * 5.0 + aSeed.x * 23.0) * uSpread * 0.35 * life;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    /* Perspective size, with the spark shrinking as it cools. The divisor is
       in view units, so a spark is a couple of pixels at the back of the
       street and a few at the front — never a ball. */
    float size = aSeed.z * (1.0 - life * 0.55);
    gl_PointSize = max(1.0, size * (26.0 / max(-mv.z, 0.001)));
  }
`

export const EMBER_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform float uOpacity;

  varying float vLife;
  varying float vHeat;

  void main() {
    vec2 d = gl_PointCoord - 0.5;
    if (dot(d, d) > 0.25) discard;

    float fade = smoothstep(0.0, 0.08, vLife) * (1.0 - smoothstep(0.35, 1.0, vLife));
    // Amber while it is hot, soot red as it cools, then gone.
    vec3 col = mix(vec3(1.0, 0.22, 0.02), vec3(1.0, 0.68, 0.22), vHeat * vHeat);

    gl_FragColor = vec4(col, fade * uOpacity);
  }
`

/* Contact shadow --------------------------------------------------------- */

export const BLOB_VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const BLOB_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d = length(p);
    float a = smoothstep(1.0, 0.15, d) * uOpacity;
    gl_FragColor = vec4(uColor, a);
  }
`
