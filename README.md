# Product Demo

Marketing site for a high-tech emergency mask.

## Section 4 — the threshold

A chamber of air moving in every direction at once, and one scroll that
straightens it. Deliberately built with **no content**: the copy in
`thresholdCopy` (`src/content.js`) is a set of slots for the research team —
three title lines, one lead, three figures — sized so the layout can be judged
before the words exist.

- `src/lib/flow.js` — three ramps over the section's own scroll: `align`
  (turbulence → laminar), `gather` (the plane's presence, the dirty stream
  peeling off), `copy` (type arriving). Pure functions, so the reader can park
  anywhere.
- `src/three/FlowScene.jsx` — one `Points` draw call, 30 000 particles whose
  paths are computed in the vertex shader from a per-particle seed. The CPU
  writes three uniforms per frame and nothing else. The filter plane is a second
  mesh: 64 hatched hairlines and a lit core.
- `src/components/Threshold.jsx` — the sticky stage, 360svh of travel, and the
  copy/figures/rail, all derived from `--align` and `--copy` written once per
  frame on the stage.

The type is part of the mechanism: each title line is thrown sideways by
`(1 - align)`, so the words are buffeted by the same turbulence the field is in
and land flush exactly when the flow straightens.


## Stack

- **React 19** + **Vite 8** (React Compiler enabled)
- **Three.js** with **React Three Fiber** and **Drei**
- **Postprocessing** via `@react-three/postprocessing`
- **Rapier** physics via `@react-three/rapier`
- **GSAP** (`ScrollTrigger`, `SplitText`, `useGSAP`) — registered, not yet used
  by the page
- **Native scroll** with one damped progress value — no smooth-scroll library
- **Space Grotesk** + **Inter** variable fonts, self-hosted via Fontsource
- **Oxlint** for linting

## Scripts

```bash
npm run dev        # start the dev server
npm run build      # one self-contained dist/index.html — double-click it
npm run build:web  # multi-file dist/ for hosting over HTTP
npm run preview    # serve the production build locally
npm run lint       # run oxlint
```

`npm run build` folds everything — JS, CSS, fonts and the one 7 MB model — into
a single `dist/index.html` (~11.5 MB) that runs by double-clicking. The pack is
the team's authored export and is not re-simplified: its pivots and clip are what
both sections are built on. A separate module file
loaded from `file://` is blocked by the browser's CORS rules, which is why the
multi-file build stays blank unless served over HTTP; an all-inline document
fetches nothing. Use `npm run build:web` when deploying: it splits the bundle
into cacheable files and uses relative URLs (`base: './'`), so it also works
from a sub-folder of another site.

## Structure

```text
src/
  App.jsx         page shell: section 1's stage and both of its canvases
  Showcase.jsx    section 3 — its own stage, canvas, sheet and part panel
  content.js      copy for the room's type, the evidence plate and the stops
  components/     CursorFollower, SceneBoundary, ResearchPanel, Showcase
  lib/            scrollDirector, viewState, showcase, modelParts, street, smokeEngine, assets
  styles/         index (imports) · reset · tokens · global · sections
  three/          every canvas in the page
    ProductScene · Product · ProductModel      hero
    RoomScene · Room · Grid · Street
    FireRuin · IsoText · roomShaders           the white room
    ShowcaseScene · Assembly · ContactShadow   the mask, apart
    SmokeScreen                                2D smoke layer
  assets/         teardown.glb (the 47-part pack, both sections), fonts/
models/           CAD sources (model.stp)
PRODUCT.md        product record: users, positioning, constraints, evidence, principles
DESIGN.md         design system: tokens (frontmatter) + colours, type, layout, components
.impeccable/      design.json sidecar and detector config (commit it, not the runtime dirs)
```

Two levels deep at most. `sections/`, `hooks/`, `lib/glow/`, `lib/smoke/` and
`three/room/` are gone: each held one or two files and only made the import
paths longer. The three section stylesheets are one `styles/sections.css`,
because their z-indexes, pointer-event rules and reveal custom properties only
make sense read together.

## The two-act stage

The introduction section is one sticky stage carrying two acts, and page
scroll is the only driver for both. It is 320svh — two pages and a bit of
travel: one screen would make the transition a flicker, much more is an armful
of scrolling.

| Progress | Act |
|--|--|
| `0 → 0.18` | The mask comes down from above the top edge into frame — a small zoom and a quarter turn taken out as it settles (`viewState.intro`). |
| `0.20 → 0.42` | The same downward pull continues: the mask goes out of frame, and the smoke drains with it. |
| `0.10 → 0.48` | The paper **rises**: the room, already in shot, sweeps up over the hero behind a soft, lit leading edge. |
| `0.12 → 0.46` | The studio camera pulls back, from the burning block filling the frame to the wide composition. |
| `0.30 → 0.62` | The room's content arrives: the grid-faced type, the fire swells, the evidence plate. |
| `0.62 → 0.97` | A plotter head runs down the evidence sheet, measuring each block into place. Nothing on the left moves. |
| `1.00` | The end of the section's travel. |

**The entrance is scroll.** Nothing is locked. The mask waits above the top edge
and the first notch of the page brings it down (`viewState.intro`, an ordinary
`ramp()` over page progress) with a zoom from 0.82 and a −0.7 rad turn taken out
as it lands; from 0.20 the same direction continues out of frame. Because every
value is a function of progress, scrolling back up runs the entrance in reverse.

The wash is gone. What replaced it is a **sweep**: the room is not faded in, it is
the finished frame rising from the bottom of the screen, masked with a 14 %
feather so its leading edge is a moving seam of light rather than a border. Two
things follow, and both were the complaint that killed the wash:

- no frame anywhere in the transition is one flat colour. Above the seam is the
  dark stage with smoke still in it; below the seam is a finished studio;
- the two scenes are never composited across the whole frame, which is the grey
  mud a crossfade ends on. The overlap is one moving band.

The camera is the second half of the same move. It sits pushed in on the
burning block while the paper is coming up — `closePos` in `Room.jsx` — and
dollies back to the wide shot by `0.60`. So the reader is not shown two pictures
changing places; they are moved from one building to the room the argument
happens in, and the paper arrives underneath that move.

`.room-layer` is above both hero canvases and carries the mask; `.sweep-edge` is
a blurred, screen-blended highlight pinned to the seam. `--sweep` is written
once per frame on the section, so the paper, the seam and the mask all come from
one number.

`applyScrollProgress()` in `src/lib/viewState.js` decomposes the page progress
once, so the three ramps can never disagree.

**No scroll assistance.** `src/lib/scrollDirector.js` owns the page's scroll
position and nothing else. The page scrolls natively: no
smooth-scroll library, no wheel interception, nothing that writes `scrollTop`
per frame. `position: sticky`, the scrollbar, the keyboard, find-in-page and a
trackpad flick all behave exactly as on a plain document.

What is smoothed is the *value the scenes draw from*, not the page. Raw scroll
progress is driven through a **critically damped spring** once per frame and that
one number drives the sweep, the camera, the mask's exit and the room's content.
A wheel detent is a 120 px jump in scroll position; the spring turns it into
~350 ms of motion that starts and ends at rest.

A spring rather than the exponential filter this used to be, for two reasons:

  - `value += (target - value) * k` has zero velocity the instant the scroll
    lands and full velocity on the next frame. That step is the jerk a reader
    feels — the scene snaps awake, then coasts. A second-order system carries
    velocity across the input, so every notch accelerates out of rest and
    decelerates back into it;
  - ζ = 1 means no overshoot. It never sails past the scroll position and comes
    back, which at this scale reads as the page disagreeing with the wheel.

`a = ω²(target − x) − 2ζω·v` is integrated semi-implicitly in fixed sub-steps
against the real frame delta, so 60 Hz and 144 Hz settle identically and a
stalled tab does not lurch on return.

Three rules keep it off the critical path:

  - geometry (`offsetTop`, `offsetHeight`) is measured on `resize` and by a
    `ResizeObserver`, never read back inside the loop. Reading both per scroll
    event forces a layout in the middle of the gesture;
  - one `rAF` loop, started by a scroll and stopped the frame the spring
    settles — no permanent ticker;
  - one CSS custom property write per animated property per frame, all on the
    section, so the browser restyles the subtree once.

`prefers-reduced-motion: reduce` skips the spring entirely: the page position
*is* the progress and stopping is instant.

**Nothing unmounts.** Both scenes stay mounted for the whole page and are
parked with `frameloop`. The bands sit *after* the animation that belongs to the
scene: the mask's exit ends at `0.34` and the hero parks at `0.36` (waking at
`0.30`); the room is live from `0.004` because its sweep, camera and fire are
all driven from progress. A scene parked mid-animation keeps its last frame,
which is exactly what a "stuck model" looks like — hence the ordering rule.
Tearing a scene down is what made scrolling back feel jammed: the mask replayed
its entrance and the smoke sim restarted from full.

The room canvas is opaque and is masked by CSS rather than faded, so it arrives
as a full frame with a moving edge. Its custom property lives on the section, not
on the layer, so the value exists before the layer does.

The room is mounted ~1.2 s after load and painted once while the hero still owns
the screen, so its shaders are compiled before the sweep needs them — that,
plus removing the white `background` from `.room-canvas`, is what killed the
blank frame at the start of the transition.

## The room

`src/three/` builds a white studio: a gridded floor and one back wall
(`GridPlane`, shader-drawn lines so they stay one pixel wide and fade out
instead of ending on an edge), a burning street on the left, isometric type on
the right, and the evidence plate in the bottom-right corner.

The paper is not flat white: the grid shader mixes a second base value in with
distance (`haze`), so the room warms towards the back instead of reading as one
even field. It is a few values, not a gradient you can point at.

- **Street** — built from boxes in `src/lib/street.js`, not imported: four
  apartment blocks (3 + 4 + 2 + 4 floors), each with a real facade — spandrel,
  lintel, piers, a sill ledge, a recessed pane and a dark interior behind the
  openings — plus roof slab, parapet, stair head and water tank. About 1.2k
  triangles a block, merged into three draw calls (concrete / interior / glass).
  The data that places the blocks also places the fire, so a flame can only ever
  sit in a window opening.
  Two earlier attempts are deliberately not here. "Ruined Building" (Google Data
  Arts, CC-BY) was a single broken wall: right look, wrong content. Kenney's
  city kit was the right content and the wrong look — its windows live in a
  128 px colour atlas, so with the texture the blocks read as plastic and
  without it they were blank boxes. The studio look only works when the
  openings are geometry.
- **Fire and smoke** — all procedural, no textures (`src/three/roomShaders.js`).
  The flames are crossed quads per tongue, alpha-blended **not** additive: the
  room is paper and additive orange on paper is simply paper. Their positions
  come from a `sites` prop, so the fire climbs out of window openings and over
  the roof rather than sitting in a courtyard: a flame the height of the
  building reads as a streak of paint over the facade.

  The fire is a temperature field, built the way pyro is built by hand: fuel is
  full at the root and spent with height, and a *cooling field* — noise advected
  upward — eats that budget at a different rate per column. That erosion is the
  whole trick. A mask around a rising shape gives a cone or a blob of
  toothpaste; columns that burn out at different heights end the flame in
  fingers, with dark gaps between them. Colour is a blackbody ramp of the same
  temperature (soot red, orange, amber at the core), and it stops short of
  white, because a white-hot pixel on a white room is a hole in the flame.
  Several tongues of different sizes are placed across the courtyard, since one
  silhouette reads as one flame.

  It is a *building* fire: five openings on the main block, one of them on the
  top floor, and two clusters on the roof, all sized so the flames climb past
  their own window and over the facade above. Each cluster is four crossed
  quads at different sizes and speeds, and every site also throws sparks
  (`Ember*` in `roomShaders.js`) — one `points` draw call each, animated
  entirely in the vertex shader, amber for a moment and cooling to soot red.

  Bloom is what makes it read as fire rather than as orange shapes. The flames
  and the sparks write colours above paper white (`col *= 1.25 + heat * 0.8`),
  the paper sits at 0.97, and the composer's threshold is 1.05 — so the fire is
  the only thing in the frame that blooms and it keeps its own light spill while
  the studio stays clean.

  Firelight is the other half. There is no headroom to add light to white, so
  the light is *multiplied into the surfaces*: `GridPlane` takes a `fire` prop
  and the floor and wall shaders tint toward the flame colour from that point,
  with the same two-wave beat as the flames. It is painted into the surface
  rather than laid over the scene as a glow plane, so no edge of geometry can
  ever show.

  The smoke column is a camera-facing impostor with a cone-shaped density field
  eroded by domain-warped noise; a cone *mesh* was tried first and read as
  pleated cloth, because a low-poly cylinder bands hard where it turns edge-on.
  It is warm, almost black where the fire is still cooking it, charcoal as it
  climbs, and its billows are cut with a hard step rather than a gradient: a soft
  one is fog.
- **Type** — `Text3D` with helvetiker bold (`src/assets/fonts/`), turned on Y so
  the extrusion reads as depth. Three copies of each line: an outline expanded
  outward by a bevel (the accent colour, a hair thick — a *scaled* copy would
  give the outer letters a thick rim and the middle ones none), the face, and
  the extrusion. The face is a shader that fills the glyphs with the room's own
  grid in lime and runs a bright scan band up the line as it arrives; the grid is
  the theme's connective tissue, the same lines that are on the floor and the
  wall. The third line is drawn flat, because a grid at that size aliases into a
  smear.

Copy for the right column lives in `src/content.js`. The 3D type is the approved
line — `SMOKE / KILLS / IN EIGHT SECONDS` — set as three lines. The figures
beside it are DOM (`.evidence` in `sections.css`, `ResearchPanel.jsx`).

It is a data sheet: a ruled 2×2 of figures, the race on one 0–60 s scale, the
sources under a hairline. Nothing fades in — the sheet arrives as an empty form
(rules, cells, tracks, the rail) and is then *measured*, block by block, by a
plotter head.

The head is a hairline tick on the column's left rail that runs from the top to
the bottom of the sheet as `--head` goes (0.62 → 0.97 of page progress). Every
block carries its own `--at` and derives its own `--in` from the head, so the
column lights in reading order: the lede is written left to right behind a clip,
each figure's rule draws out from the left edge, its digits rise out of a
clipped baseline and count up from zero, its label and note settle, and the race
bars fill. Because it is one number moving down the page, a reader can park
mid-scan and see exactly what has been plotted and what has not.

Everything is a pure function of two custom properties written once per frame
(`--rc` for the sheet's arrival, `--head` for the scan), so it unwinds exactly
on the way back — except the numbers, which hold their value instead of counting
down. The street and the type on the left never move at all.

### Evidence plate

| Figure | Value | Framing |
|---|---|---|
| Time to unconsciousness | `8 s` | team figure, Q&A |
| Donning a traditional mask | `60 s+` | team figure, Q&A |
| Fire deaths from smoke inhalation | `53.2 %` | team figure, Q&A |
| Fire deaths at home | `77.5 %` | team figure, Q&A |

No filtration, duration or protection claim appears on the plate; the sources
line names CTIF and China MEM for the fire statistics and says plainly that the
donning and unconsciousness figures are the team's own.

### Uniforms

R3F **clones** the `uniforms` prop, so a material can never hold a reference to
a shared `{ value }` object. `roomClock` in `src/lib/viewState.js` is a module singleton for
the opposite reason: every material pulls from it in its own frame callback, and
because it is at module scope it survives the room unmounting.

Screen-space gotchas already paid for: a scalar `rotation={0}` on a mesh makes
R3F write NaN into the matrix and the object silently disappears — always pass
an array. And a local `const URL = new URL(...)` shadows the global constructor
inside the initialiser (TDZ), so asset URLs are named `MAIN_URL` etc.

## Section 3 — the mask, apart

The mask comes apart, and stays apart — the section is a thing to inspect, not a
loop to watch. One sticky stage (`900svh`), its own scroll director, its own
canvas. It is **not** the same room as section 2: the stage is near-black paper
with a cold hairline grid, one pool of light under the product and a lime rim —
the surface a mask is taken apart on, rather than the studio it is presented in.

**The transition between the sections is the first beat of section 3, and it is
a drawing sheet being pulled away.** The stage opens on a sheet of section 2's
own paper — the chapter's `02`, `Teardown`, registration crosses in the four
corners, a quarter-grid and a `FIG. 02 — exploded assembly` caption — with the
mask *lying on it*, above the sheet, not hidden behind it. Scrolling pulls the
sheet up and out (a small turn as it goes), the ink of the table fades up behind
it, and the assembly begins to open while the paper is still leaving, so the
drawing opens through the gap the sheet is making.

Two consequences worth knowing: the canvas is transparent and its grids carry a
`uOpacity` (`ink` in `ShowcaseScene`) held at zero until the sheet is most of the
way gone — otherwise the dark room tints the paper grey as it develops; and the
sheet is *under* the canvas in z-order, which is what lets the model be on the
paper rather than revealed by it.

| Progress | Beat |
|--|--|
| `0 → 0.08` | The drawing sheet is pulled up and out. |
| `0.10 → 0.32` | The mask turns from three-quarter to face the reader, tipped down. |
| `0.33 → 0.50` | The cartridges leave their cheek seats forward; the frame opens with them. |
| `0.47 → 0.64` | Each cartridge travels outward, perpendicular to the plane it was seated on. |
| `0.58 → 0.79` | The internals climb out of the open cavity. |
| `0.70 → 0.94` | The cartridges drop into the bottom row and the frame shuts to a seam: the stack. |

**One motion, one order.** An exploded view reads when every part travels in a
straight line, nothing rotates, and the object's own construction order is the
order the eye gets. The pack's authored five-second `Explode` clip is the
opposite — every component on its own vector and timing — so it is not played
at all. `studioModel.js` computes the layout instead, from five movable clumps:

- **the mask is a sandwich**, and the pack's own coordinates say so: the shell
  spans z −30…+51 mm, the internals −19…+43 mm, the back plate −41…+13 mm, with
  a cartridge in each cheek. So the teardown unpacks it along that depth axis:
  shell forward, back plate backward, internals up and out;
- **every move is a clump, never a part**: eight front-frame parts travel as
  one body, four back-frame parts as another, sixteen electronics as a third,
  and each cartridge as its own. Nothing scatters;
- **the two separations that are in Z are read through the pose**: the mask
  faces the reader so the tiers are rectangles in rows, and it tips down about
  17° so a move along the view axis still has a screen direction;
- **the frame opens wider than the internals are deep** (220 mm against 61 mm),
  so the boards can climb straight up out of the cavity without clipping the
  shell, and then the frame shuts to a 56 mm seam — one tier, with the gap the
  internals came out of still legible;
- **the stack is read top to bottom**: internals, frame, cartridges — the
  order the eye is given is the order the mask is built in, reversed;
- **activation** (hover, or a tap) runs one system's own parts out sideways,
  inside the tier it already sits in: the cartridge's eight layers slide out of
  their own side (`±X`), the back plate comes out to the right, the boards run
  out to the right. Sideways on purpose — a fan that grows upward or deeper
  makes the camera solve a longer distance and the whole stack zooms and slides
  while the reader is looking at it, so the fit is solved from the shut
  arrangement and the fans stay inside it;
- **a fan is a seat** — the frame is dealt like a deck (five cards on one line,
  each turned ~40° so the turned edges make the room), the internals lie on one
  flat plane relaxed until no two footprints overlap, and the cartridges keep
  their mirrored side-by-side fan;
- **selection is by system** — pointing at a part lights its whole system, opens
  its layers and shows that system's record (the warning LEDs are removed from
  the model);
- **the active part is outlined** with an inverted hull — its own geometry from
  the back, pushed out along the normals — a solid lime line, not a tint;
- **the same gesture lights, opens and explains.** Pointing at a part lights it,
  opens its system and puts that part's record in the panel (label, category,
  record); all three stay when the pointer moves off, until another system is
  pointed at, the empty stage is clicked, or the reader scrolls back up.
  The scene freezes its hover while a fan travels, so the parts cannot re-pick
  themselves mid-animation.

**Framing is solved every frame.** The arrangement is boxed in model metres, the
box's eight corners are projected through the real camera, and the distance is
solved in a few passes so the content lands in the right-hand part of the frame
(the copy column, and the panel that replaces it, own the left). Fitting a
projection by tan() alone loses a corner as soon as the stack is deep. On a
portrait frame the copy is a band across the top, so the fit is shallower and
pushed low, and the systems travel less.

**The interface is three systems, not 47 parts.** A raycast against the part
meshes maps the hit to its system, and the group opens. A tap has no hover, so a
click without one places the pointer and asks the 3D loop for a single pick
(`showcaseState.pickRequest`) — otherwise the section would be dead on touch.

The panel is React state, because it renders DOM — the one thing in this section
that does. It survives scrolling (`Escape`, the close button, or a click on the
empty stage close it), and the model never packs itself back up.

The accessories in the pack (goggles, charging dock) are hidden outright: they
are a separate group and belong in their own section, not in the teardown.

**Budget.** This is the fourth WebGL context on the page, so the section mounts
its canvas one viewport early (shaders compile before it is looked at) and only
renders while it is on screen; section 1's room is parked by an
`IntersectionObserver` the moment it leaves the viewport.

### Gotchas already paid for

- **A paused action still needs a zero-length update.** `mixer.setTime()` drives
  the mixer's own clock, which a paused action ignores; the seek is
  `action.time = t; mixer.update(0)`, with `LoopOnce` + `clampWhenFinished` so
  the open end holds instead of wrapping back to assembled.
- **React runs the prepare memo twice in development.** Preparing the model
  mutates the loaded scene (materials, indexing), so the second pass found its
  own materials where it expected the pack's and mapped every part to the
  fallback — the whole assembly rendered one clay grey. The prepared result is
  cached in a `WeakMap` against the scene, so the work happens once.
- **Materials are identification colour, not design.** The pack's 25 materials
  are named by what they mean to the BSS team (`6S red enamel`, `Deep burgundy
  sensor board`); every one is remapped to the sheet's studio scale at load.
- **One material can span two ideas.** `Warning lens` is the LED dome *and* the
  battery's charge window, so the loud lime is applied per part
  (`PART_OVERRIDE`), never per material.
- **Measure, don't author, the camera.** The first fitting used a bounding
  sphere; the pack spreads sideways and barely vertically, so a sphere wasted
  half the frame. The second used the raw box; the pose rotates it, so the
  rotated extents are what get fitted, with per-axis margins.

## The product model

`src/assets/teardown.glb` is the BSS team's own web export
(`BSS-6S-Exploded-Web-Pack.zip`: Blender source, 47 component GLBs,
`components.json` with each part's label, group and provenance). Both sections
draw it: the hero holds it shut, the teardown opens it in stages. The older
print-derived `model.glb` has been deleted; `models/model.stp` remains the CAD
source of record, and the pack's part records live in `src/lib/teardown.js`. The pipeline is Python + [cascadio] (OpenCascade's glTF writer) followed by
[gltf-transform]'s simplifier:

The pipeline above is kept for reference: it is how the retired hero model was
made from `models/model.stp`, and it still works if the pack ever needs replacing
with a fresh CAD export. Nothing in the app reads `model.glb` any more.

Note for this machine: PyPI through the default index stalls (a 12 MB numpy
wheel took ~9 minutes); use the mirror —
`pip install -i https://pypi.tuna.tsinghua.edu.cn/simple cascadio` — and give
native tools `C:/...` paths, not MSYS `/c/...` ones (they get resolved relative
to the current drive, which is how a stray `Y:\c` tree appears).

[cascadio]: https://pypi.org/project/cascadio/
[gltf-transform]: https://gltf-transform.dev/

## Conventions

- Import with the `@/` alias (maps to `src/`).
- Import GSAP from `@/lib/gsap` so plugins are registered once.
- Keep canvases and their scenes under `src/three/`; everything else is at most
- Design tokens live in `src/styles/tokens.css`; prefer them over hard-coded
  colour, spacing and motion values.