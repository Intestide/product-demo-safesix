# SafeSix — design document

Competition site for the **6S Super Intelligent Escape Mask** (team Fire
Guardians, Conrad Challenge). Working state, decisions, and the plan for the
remaining sections.

Last updated: end of the session that built the problem section and mapped the
content. Next session starts at §12.

Companion documents:

- `PRODUCT.md` (project root) — the durable product record: users, purpose,
  positioning, constraints, evidence, principles. Normative for claims.
- `DESIGN.md` (project root) — the design system in the DESIGN.md format: tokens
  in frontmatter, then colours, type, layout, depth, shapes, components,
  do's/don'ts. Normative for visual decisions; `.impeccable/design.json` is its
  machine-readable sidecar.
- `docs/CONTENT.md` — every claim with its source and evidence status
  (`[V]` verified, `[M]` marketing, `[X]` do-not-publish)
- `docs/source/` — the 13 Firemask Team Hub documents, unedited
- `README.md` — how to run and build the project

---

## 1. The project in one paragraph

A single-page site for a student-invented escape mask that is donned in six
seconds instead of sixty. The page has to do two jobs: make the danger of smoke
feel immediate, and make the engineering feel real. It opens in black smoke over
a burning ruin, turns the page into a white studio where isometric type states
the problem, and from there the mask itself is taken apart component by
component. No commerce, no certification claims — the audience is a competition
jury, and every claim has to survive a fact-check.

---

## 2. Product and brand

| | |
|---|---|
| Site name | **SafeSix** |
| Product name | 6S Super Intelligent Escape Mask (6S = six seconds) |
| Chinese name | 安智捷 |
| Team | Fire Guardians — Tianxiao Cao (CEO), Tianyi Sun (CTO), Chenming Zhou (CFO) |
| Category | Escape respirator, mass consumer market |
| Price | ¥299 retail, ¥108.4 core component cost |
| Stage | Two years of R&D, working prototype, patent applications filed |

**The mechanism, in the team's own words:** *Fire Escape 1-2-3* — pull
backward, put on your head, breathe safely. Six seconds, no training.

**The problem, in numbers the team can defend:** a traditional escape mask takes
60+ seconds to don; smoke takes about 8 seconds to render a person unconscious;
smoke inhalation causes roughly 53.2% of fire deaths, and homes account for
77.5% of fatalities.

---

## 3. What we are building

A six-section page. Certifications are deliberately absent — no certificate
exists, and the team's own competition plan forbids claiming one. Technology and
specification are merged: the specification *is* the exploded diagram.

| # | Section | Job | Status |
|---|---|---|---|
| 1 | Hero | Name the product, set the tone, bring it in on scroll | **built** |
| 2 | Problem | Smoke kills faster than you can put a mask on | **built** |
| 3 | Showcase / how it works | Take the mask apart; explain each part; play 1-2-3 | **built (design pass done)** |
| 4 | Who it's for | Families, schools, offices — and buyers ≠ payers | ready to build |
| 5 | Who we are / what we've tested | Team, trajectory, software evidence, prototype honesty | ready to build |
| 6 | Close | One clear next action | **undecided** |

Absorbed rather than dropped: the ¥299 price becomes one line inside section 3
or 4; the specificity a spec table would have carried becomes the per-component
facts in section 3.

---

## 4. Section 1 — Hero (built)

**Motion.** The page loads dark and full of smoke with the mask above the top
edge. The first notch of scroll brings it down into frame — small at first and
growing (`INTRO_ZOOM`), turned three-quarter and settling square (`INTRO_TURN`),
eased at both ends by the quintic ramp — and from 0.20 of the section the same
downward pull carries it out of frame. There is no lock and no cue: the page
moves the mask, so the page is the instruction.

**Copy.** `SafeSix` set in the display serif at huge scale, 60% white. Nothing
else. The mask is the sentence.

**Why it is scroll and not a gate.** A lock owns the page until the reader makes
the gesture the designer had in mind, and any disagreement about that gesture
reads as the site refusing to move. Starting the mask off-screen gets the same
fade-in — it is simply out of shot at progress 0 — while every notch of scroll
does exactly what the reader expects.

---

## 5. Section 2 — Problem (built)

**Motion.** Scroll pulls the mask down and back *under the page* (it is taken
away, not faded), and the white room rises from the bottom of the frame behind a
soft, lit leading edge — the studio itself is the transition, so there is no
moment where the screen is one flat colour. While the paper is still coming up
the studio camera sits close on the burning block, then pulls back to the wide
composition as the stage settles. Left: three low-poly apartment blocks, one on
fire at its windows and roof, black smoke climbing to the top of the frame.
Right: extruded type arriving line by line — matte charcoal faces ruled with a
tonal grid, a thin concrete rim, no accent colour anywhere in the letterforms —
with the evidence beneath it. The evidence is not a panel: four figures at four
sizes, each placed and animated on its own, each counting up as it lands. Then
the second movement: the words leave the frame and the numbers grow into the
space they gave up, so the right of the frame ends on the data while the street
on the left has not moved at all.

**Copy.** `SMOKE / KILLS / IN EIGHT SECONDS` in 3D type, and below it the
research as figures: 8 s to unconsciousness, 60 s+ to don a traditional mask,
53.2 % of fire deaths from smoke inhalation, 77.5 % of fire deaths at home — with
a 0–60 s race bar and a source line that separates the CTIF/MEM statistics from
the team's own numbers.

**Assets.** The street is procedural (`src/lib/street.js`): four apartment
blocks built from boxes, with real window openings — spandrel, lintel, piers,
sill ledge, recessed pane, dark interior — about 1.2k triangles each and three
draw calls for the whole street. Fire and smoke are fully procedural
(`src/three/roomShaders.js`), no textures. First "Ruined Building" (Google Data
Arts, CC-BY) was the right look and the wrong content; then Kenney's city kit
was the right content and the wrong look, because its windows are painted into a
colour atlas. Geometry, in one studio grey, is the only version that is both.

---

## 6. Section 3 — Showcase / how it works (one sandwich, three tiers)

**The rule the motion obeys.** An exploded view reads when every move is one
straight line, nothing rotates except the object the reader is looking at, and
the order of the moves is the order the object was built in. The BSS pack's
authored five-second `Explode` clip breaks all three — every component on its
own vector, its own duration, some of them rotated on the way — and that is
exactly why it read as debris. So the clip is not played; `studioModel.js`
computes the layout.

**The mask is a sandwich, and its own coordinates say so.** The shell spans
z −30…+51 mm, the electronics −19…+43 mm, the back plate −41…+13 mm, and a
cartridge is embedded in each cheek. So the teardown unpacks the object along
exactly that axis, in that order:

1. **the mask turns** from three-quarter to face the reader, tipped about 17°
   down. This is the section's arrival gesture and it is not decoration: a
   teardown read from three-quarter is a stack of overlaps, and a front-facing
   tier is a rectangle in a row;
2. **each cartridge leaves its cheek seat forward** (`+Z`), then travels
   **outward** (`±X`) — perpendicular to the plane it was seated on. Both
   cartridges move at once, so the pair opens symmetrically;
3. **the frame opens along the same axis** — shell forward, back plate backward
   — *while* the cartridges are leaving. 220 mm of slot against 61 mm of
   internals, so the cavity is genuinely revealed;
4. **the internals climb straight up out of the cavity** as one group, clear of
   the frame's handle;
5. **the cartridges drop into the bottom row and the frame shuts to a 56 mm
   seam.** That is the hamburger: internals on top, the frame in the middle, the
   two cartridges as the bottom row — the mask's own construction order, laid
   out for the eye.

**Moves are clumps, not parts.** Eight front-frame parts travel as one body
(shell, faceplate, buttons and everything riveted to them), four back-frame
parts as another, sixteen electronics as a third, and each cartridge as its own.
Nothing scatters, and a six-millimetre button never flies off alone: at this
scale a per-part explosion is debris, not a diagram.

**Two stages, one mechanism.** Scroll runs the whole explosion above. A click
then runs *one* system's own parts out along that system's own axis, inside the
tier it already sits in: the cartridge's eight layers slide out of their own
side (`±X`), the back plate peels off the shell (`-Z`), the boards climb
(`+Y`). Both stages are straight lines; the click is the same mechanism at a
smaller scale.

**Activation is one gesture, and it latches.** Pointing at a part lights it,
opens its system's own layers and puts that part's record on the table — label,
category, what it is, how it is evidenced and where it came from. All three stay
when the pointer moves off, until another part is pointed at or the reader clicks
the empty stage. It has to latch: a panel that closed on pointer-leave could not
be read at all, every word would sit under the pointer that opened it. Because
the activation moves geometry, the scene ignores its own hover while a fan is
still travelling — otherwise the parts leave the pointer, the pick changes, and
the activation flips under the reader's hand. `Escape`, the close button and a
click on empty stage let go, and so does scrolling back up — a fan left open
while the stack is being assembled below it collapses into the wrong pose, since
the parts are travelling home at the same time. A tap has no hover, so a tap
places the pointer and asks the 3D loop for a single pick, which then latches
exactly as hover does.

**Activating must not move the camera.** Opening a system used to grow the
arrangement upward or backward, the fit re-solved a longer distance for it, and
the whole stack zoomed out and slid down while the reader was looking at it. So
the distance is solved from the *shut* arrangement only: framing is a function of
scroll and nothing else. The fans are sized to stay inside that frame and they
run sideways — the one direction a stack that is already tight on height can give
away without the fit changing.

**A fan is a seat, not a nudge.** Offsetting every part sideways from wherever
it happened to sit carried its own height and depth into the result, so the row
came out as a curve and the parts stacked on each other. Each system now gets
the layout its own shape asks for:

- **the frame is dealt like a deck.** Five cards, back to front — the inner
  gasket, the face seal, the breathing liner, the support frame, and the shell
  last — are laid face-up along one line, each turned 40° about the vertical
  axis. The shell is the last card because it carries the front panel, which
  protrudes further than any plate: mid-row it thrusts forward over its
  neighbour, at the end of the deal it faces open space. The turned edge is what makes the
  room between them; a stack of cards sits side by side only because each one is
  angled. The shell takes a seat of its own here: it used to hold still while
  the plates left, which read as three cards moving and one stuck in place.
  Each card turns about its own centre, not its node origin — in this pack a
  node's origin is the assembly origin, so turning the node swings the geometry
  in a wide arc, which is what put one card in the wrong place with fragments
  left floating. The dealt row is centred on its measured, turned extents
  rather than on its pivot points, so the shell's forward faceplate cannot push
  the row off the frame;
- **the internals lie on a flat plane.** The boards keep their own
  constellation, opened out on one plane, then relaxed until no two footprints
  overlap — modules on a bench, not a queue;
- **the cartridges** keep the mirrored side-by-side fan that already read.

**Selection is by system.** A reader points at a part, and the whole system it
belongs to lights, opens and puts *its* record on the table — the component
inventory is not the story yet. The two cartridges keep the side-by-side fan
that already read, only tighter.

**The active part is outlined, not tinted.** An inverted hull — the part's own
geometry drawn from its back faces, pushed out along its normals in view space —
gives a solid lime line of constant weight around the silhouette. A tint on the
material washed the whole part and read as a different colour rather than as a
selection.

**Framing is solved, not authored.** The arrangement is boxed in model metres,
the box's eight corners are projected through the real camera and the distance
is solved in a few passes, so the content lands inside the right-hand part of
the frame — the copy column, and the panel that replaces it, own the left. A
tan() approximation loses a corner as soon as the stack is deeper than it is
wide. On a portrait frame the copy is a band across the top: the fit is
shallower, pushed low, and the vertical moves are damped so the stack still
fits.

**Why not what was there before.** The first pass hand-computed an explosion per
part because the print CAD had no pivots; the second played the pack's whole
clip, which opened everything at once into 47 unlabelled parts; the third split
the clip by system and seeked it; the fourth spread three systems on three
radials and read as three separate objects, because it separated *systems*
without ever opening the object. Unpacking the mask along its own depth axis,
one clump per move, is the only version where the result is the product's
construction rather than a scatter.

**Copy.** The panel carries the research, not the label: what the body is made
of and how it is worn, what the filtration stack is and what may not be claimed
for its life, and what the electronics measure and what has actually been
tested. Written from `docs/CONTENT.md`; none of it outruns the ledger.

---

## 8. Section 5 — Who we are / what we've tested (ready to build)

Two halves, deliberately adjacent: the people, then exactly what has been proven.

**People.** Three roles, two years of R&D, a one-year structured cycle covering
design, hardware, software and IP filing, and an invitation to the Luohu
District Maker Festival reaching 80,000 students. Funding to date: ¥30,000
school grant plus ¥20,000 self-raised.

**Evidence.** The honest version is stronger than the promotional one:

- Offline telemetry simulator, v1.2.0 — **49 passing software tests**, reviewed
  independently, replay-protection restart-safe.
- Development firmware configures an ENS160 TVOC sensor, ten addressable LEDs, an
  alarm output and serial diagnostics.
- The inspected 3D-printed unit is an **earlier development prototype**, not the
  current factory hardware — stated openly, which reads as rigour, not weakness.
- Patent applications filed; novelty-search certification obtained.

The team's own review draws the line we should draw: *"These results establish
software behavior, not physical sensing accuracy or mask protection."*

---

## 9. Section 6 — Close (undecided)

Options, in order of how well they fit a competition jury:

1. **Read the Innovation Brief** — matches what Conrad actually asks for.
2. **Talk to the team** — simple contact, works for a jury and a school.
3. **Watch the 1-2-3 demo** — needs a real recording; the export has video but
   none is verified as current hardware.

No cart, no pricing CTA. Pick one before building.

---

## 10. Content rules

Full ledger in `docs/CONTENT.md`. The short version:

**Safe to state.** Fire statistics with named sources (CTIF, China MEM Fire and
Rescue Bureau). The mechanism and the design target of six seconds. Team,
trajectory, price, cost. The 49 software tests, described as software.

**State carefully.** The 27-second evacuation simulation and the +12% survival
per warning second are the team's own material; label them as simulation and
attribution respectively, or leave them out.

**Do not publish.** Any filtration, gas, heat or flame performance figure. Any
protection duration. Any certification claim — a novelty search is not a
certificate. "Detects smoke" or "cloud connected" as shipped capability. Patent
*granted* status (the documents contradict themselves between 3 patents and
"apply for 2").

---

## 11. Design system in use

| Token | Value | Use |
|---|---|---|
| `--bg` | `#06070a` | hero stage |
| paper | `#f4f4f1` | the room, grid base |
| `--accent` | `#c9f31d` | cue glow, selection |
| display | Space Grotesk | headings |
| body | Inter | prose |
| mono | system mono | eyebrows, cue, labels |

**Two palettes, one page.** Act 1 is near-black and smoked; act 2 is paper white
with graphite type and one fire. The crossfade between them is the only place
they mix, and it is brief on purpose.

**Cursor — open decision.** The current lime screen-blend dot disappears on
white, which is why it is switched off in the room. Five directions were
proposed and none chosen:

- **A. Inverse lens** — one disc that inverts what it covers; legible on both
  backgrounds. Recommended if a signature cursor is wanted.
- **B. Instrument reticle** — hairline crosshair to the frame edges; matches the
  grid.
- **C. Aperture ring** — current design, tightened, no blend.
- **D. Ember trail** — three lagging dots, orange in the room.
- **E. No custom cursor** — native cursor, hover ring drawn in 3D around the
  mask. Most restrained.

Recommendation on record: **E with a piece of B**.

---

## 12. Technical state

**Stack.** React 19 + Vite 8, React Three Fiber, GSAP (registered, unused by the
page), oxlint, `node:test`. No smooth-scroll library.

**Structure.**

```
src/
  App.jsx          stage, both canvases, section wiring
  content.js       copy for the room's 3D type and the eight stops
  components/      CursorFollower, SceneBoundary, Showcase
  lib/             gsap, viewState, scrollDirector, showcase, modelParts, smokeEngine
  styles/          index · reset · tokens · global · sections
  three/           ProductScene, Product, ProductModel, RoomScene, Room,
                   Grid, Ruin, FireRuin, IsoText, roomShaders, SmokeScreen,
                   ShowcaseScene, Assembly (the teardown), ContactShadow
  assets/          teardown.glb (the 47-part pack, both sections), fonts/
docs/              CONTENT.md, DESIGN.md, source/
```

**Scroll is the reader's.** One sticky stage, 300svh, two acts.
`src/lib/scrollDirector.js` reads the page's native scroll position and nothing
else: no smooth-scroll library, no wheel interception, no snap to an anchor, no
release timer, no tween that takes the page somewhere the reader did not scroll
it to, no scroll cue. They can stop anywhere and the frame holds where they left
it.

iOS-style paging — drag follows, release commits or returns — was built first
and removed. A wheel has neither a finger nor a release velocity, so "did that
gesture commit?" has to be guessed from a timer and a distance, and every guess
that disagrees with the reader reads as the page refusing to move.

- The page position is the browser's. What is smoothed is the *derived* progress,
  through a critically damped spring: `a = ω²(target − x) − 2ζω·v`, ζ = 1,
  ω = 13, integrated semi-implicitly in sub-steps from the frame delta. A wheel
  detent then moves the scenes over ~350 ms, accelerating out of rest and
  decelerating back into it, and the rate is identical on 60 Hz and 144 Hz. A
  first-order `value += (target − value) * k` was tried and rejected: it jumps
  from zero velocity to full velocity on the first frame after every scroll,
  which is the jerk that reads as "not smooth".
- Geometry is measured on `resize` and by a `ResizeObserver` — never inside the
  loop, and never per scroll event as it was before. `scrollY` itself is a
  scroll offset, not a measurement, so the per-frame read cannot force a layout.
- One `rAF`, started by a scroll and stopped the frame it settles. Nothing ticks
  while the reader reads.
- Everything drawn is a pure function of that one number, so scrolling back up
  unwinds it exactly.
- `prefers-reduced-motion: reduce` removes the damping: position is progress.

**Ramps** (`src/lib/viewState.js`): mask exit `0.05–0.34`, smoke drain
`0.06–0.54`, paper sweep `0.10–0.48`, studio camera `0.12–0.60`, room content
`0.52–0.97`. The smoke outlives the mask on purpose, so the frame the paper rises
over is still smoke and not a black stage.

The sweep is a *mask* on the room layer, not an opacity: the finished studio
rises from the bottom of the frame with a 14 % feather and a blurred, lit seam.
No frame in the transition is one flat colour, and the two scenes are never
composited across the whole frame — the overlap is one moving band, which is what
the earlier opaque white wash could not do without a full second of white screen.

Every ramp is Perlin smootherstep (quintic), not cubic smoothstep. Both start
and end at zero slope, but the cubic's curvature steps at each cut point, and a
1/12-of-a-frame acceleration step is exactly what reads as "not smooth" on a
2-viewport transition. The old wash also ran through `pow(x, 0.8)` to brighten
its first frames; that has an infinite slope at zero, so it snapped on.

**Performance budget.** Three canvases maximum (smoke, product, room), room DPR
1, park inactive scenes with `frameloop`, room prewarmed on
`requestIdleCallback`. A scene may only be parked *after* the animation that
belongs to it has finished — the mask's exit ends at `0.34`, the hero parks at
`0.36` — because a parked scene holds its last frame, and a frame of a
half-exited mask is the "stuck model" bug. The room is live from `0.004`: its
sweep, camera and fire are all driven from progress.

**Gotchas already paid for — do not relearn these.**

- R3F **clones** the `uniforms` prop; materials cannot share uniform objects.
  The fire reads its clock from `roomClock` each frame instead.
- A scalar `rotation={0}` on a mesh writes NaN into the matrix and the object
  vanishes silently. Always pass an array.
- `new URL('../assets/…', import.meta.url)` paths break when a file moves; they
  are not rewritten by the move.
- The smoke engine's display shader had an undeclared `suv` and had been failing
  to compile — the hero was showing the flat fallback branch. Fixed; the smoke
  now uses its shaded path and reads lighter.
- If WebGL is unavailable, the page must not trap the reader: App probes for a
  context, opens the gate if there is none, and shows one line of explanation.

---

## 13. Next session, in order

1. ~~**Swap the room copy** to `SMOKE / KILLS / IN EIGHT SECONDS`~~ — done; the
   room now carries the approved line.
2. ~~**Design pass on section 3**~~ — rebuilt twice: first on the pack's whole
   clip, then as a two-stage group expansion. What is left is the **1-2-3 wear
   beat** at the end and the question of whether the three groups want their own
   small legend on the sheet (the numbered list under the lead does that job for
   now).
3. **Decide the cursor** (§11) before section 4, because section 4 is the first
   section that will be read rather than watched.
4. **Build section 4**, then 5.
5. **Decide section 6** — one option, then build it.
6. **Pass for copy** against §10 before anything ships.
7. **Check the evidence plate's sourcing** with the team: the four figures are
   their own Q&A numbers, and the plate says so, but a jury may ask for the
   underlying study.

**Open questions blocking content** (from `docs/CONTENT.md` §10):

1. Which parts of the 14-component list exist in the current hardware?
2. Filter class, chemistry and rated duration — anything at all?
3. Patent status: filed or granted, any numbers?
4. Which names go public — the Q&A names three roles, the competition plan names
   four students, and they do not match.
5. Is ¥299 the China launch price only?
6. Does any third-party test exist, even informally?
7. Who is the first buyer: a family, a school, or a procurement office?
