---
name: SafeSix
description: Competition site for the 6S Super Intelligent Escape Mask — smoke, then paper.
colors:
  smoked-black: "#06070a"
  charcoal-stage: "#0b0e13"
  studio-paper: "#f8f6f1"
  studio-haze: "#efece4"
  bone-white: "#f4f6f7"
  graphite: "#8c949e"
  hairline: "rgba(255, 255, 255, 0.08)"
  ink-black: "#14161a"
  ink-body: "#22262c"
  ink-label: "#2c3037"
  ink-muted: "#6b7078"
  ink-faint: "#767b82"
  paper-hairline: "rgba(20, 22, 26, 0.12)"
  panel-ink: "#b9c1cb"
  panel-ink-soft: "#a8b1bc"
  panel-ink-dim: "#9aa0a6"
  lime-signal: "#c9f31d"
  lime-deep: "#7f9c12"
  warm-grey: "#8f887a"
  slate-bar: "#262b33"
  sheet-shadow: "rgba(0, 0, 0, 0.45)"
  alarm-red: "#ff3b30"
typography:
  wordmark:
    fontFamily: "'Times New Roman', Times, serif"
    fontSize: "clamp(4rem, 18vw, 20rem)"
    fontWeight: 400
    lineHeight: 0.9
    letterSpacing: "-0.02em"
  display:
    fontFamily: "'Space Grotesk Variable', 'Space Grotesk', system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 1.2rem + 7vw, 9.5rem)"
    fontWeight: 500
    lineHeight: 0.95
    letterSpacing: "-0.02em"
  body:
    fontFamily: "'Inter Variable', 'Inter', system-ui, -apple-system, sans-serif"
    fontSize: "clamp(0.9375rem, 0.9rem + 0.2vw, 1.0625rem)"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "'JetBrains Mono', ui-monospace, 'SFMono-Regular', Consolas, monospace"
    fontSize: "0.7rem"
    fontWeight: 400
    letterSpacing: "0.18em"
rounded:
  xs: "2px"
  sm: "6px"
  md: "12px"
  pill: "999px"
spacing:
  gutter: "clamp(1.25rem, 4vw, 4rem)"
  page-max: "1600px"
components:
  evidence-plate:
    textColor: "{colors.graphite}"
    padding: "0"
  plate-eyebrow:
    textColor: "{colors.graphite}"
    typography: "{typography.label}"
  figure-value:
    textColor: "{colors.bone-white}"
    typography: "{typography.display}"
---

# Design System: SafeSix

## Overview

**Creative North Star: "The Evidence Sheet"**

The page is a filed drawing of the product's case, moved through two states. It
opens as smoke over a burning street — near-black, no chrome, one wordmark — and
then the studio arrives as a lit paper sheet rising from the bottom of the frame,
gridded, warm toward the back, with isometric type standing on it and the numbers
placed like annotations. The third act is the same sheet at night: a near-black
drafting table with a cold hairline grid and the mask taken apart on it.

The aesthetic philosophy is documentary, not promotional: the site behaves like a
submission document with a physics engine. Nothing is boxed that could be placed;
nothing is faded that could be revealed; the type is often real 3D geometry so
that the words participate in the scene they describe. Depth is light, occlusion
and material — not shadow.

**Key Characteristics:**
- Two palettes, one page: smoked black for the hazard, paper white for the argument, meeting only in a masked sweep.
- Procedural everything: street, fire, smoke, grid, extrusion — geometry in one studio grey instead of photography.
- One accent, used as a signal (lime), never as a type colour.
- Data as artefacts: figures placed individually at four sizes with hairline rules, no cards, no panels, no chart furniture.
- Motion is scroll, and scroll is the reader's: no locks, no snap, no smooth-scroll library.

## Colors

Two worlds split by a seam: a black stage where fire is the only warmth, and a
paper studio where the only saturated colour is the signal.

### Primary
- **Lime Signal** (`#c9f31d`, `--accent`): cue glow, selection, hover lift, the
  red-lime rim under the product, the IoT module's identifier in the exploded
  diagram. It appears on ≤10 % of any frame and never inside letterforms.

### Neutral
- **Smoked Black** (`#06070a`, `--bg`): the hero stage and every act-1 surface.
- **Charcoal Stage** (`#0b0e13`, `--bg-elevated`): panels and layers that lift off `--bg` without going lighter than the smoke.
- **Studio Paper** (`#f8f6f1`): the room's base plane and section 3's chapter sheet opening.
- **Studio Haze** (`#efece4`): the room's second base value, mixed in with distance so the paper warms toward the back instead of reading as one even field.
- **Bone White** (`#f4f6f7`, `--fg`): act-1 ink and the figure values on paper.
- **Graphite** (`#8c949e`, `--fg-muted`, and `#5b6068` for eyebrows on paper): secondary text, sources, eyebrows.
- **Hairline** (`rgba(255,255,255,0.08)`, `--line`; `rgba(255,255,255,0.16)` for `--line-strong`; `#cdcdc7` / `#b2b2aa` for the grid's minor and major rules): every divider, every grid line, every cell rule.

### On paper
The room and the plate need an ink scale of their own: a near-black for values, a body grey, and two greys descending into sources and units — none of them a tint of the act-1 neutrals.
- **Ink Black** (`#14161a`): figure values, plate headings, the sheet's own type.
- **Ink Body** (`#22262c`): lede and note copy on paper.
- **Ink Label** (`#2c3037`): race-row labels.
- **Ink Muted** (`#6b7078`): units, mono labels, values in the right column.
- **Ink Faint** (`#767b82`): sources and the smallest annotations.
- **Paper Hairline** (`rgba(20,22,26,0.12)`): cell rules and race tracks. The same ink appears at six alphas (0.06 / 0.09 / 0.12 / 0.14 / 0.16 / 0.4) — one ink, six weights, never a second hue.
- **Slate Bar** (`#262b33`), **Warm Grey** (`#8f887a`): the two non-accent race bars. The warm grey is one step darker than the palette grey it replaced, because a bar at 1.9:1 on the paper is a bar nobody sees; it still reads as the quieter of the two without going red.

### On the dark panels
- **Panel Ink** (`#b9c1cb`), **Panel Ink Soft** (`#a8b1bc`), **Panel Ink Dim** (`#9aa0a6`): three steps for the part panel and its controls, all cooler than the paper inks.

### Accent on both grounds
- **Lime Deep** (`#7f9c12`): the lime that survives on paper — the rail tick, the SafeSix race bar, the glow's shadow, `rgba(127,156,18,0.45)` for its bloom. `#c9f31d` is used on the dark stage only; on paper it drops to this value rather than being tinted lighter.

### Named Rules
**The Two Worlds Rule.** Act 1 is near-black and smoked; act 2 is paper white with graphite type and one fire. They never crossfade across the whole frame — the room is *masked* and rises behind a lit seam, so no frame is ever one flat colour.

**The Signal Rarity Rule.** Lime marks state (hover, selection, the sensor), never voice. No accent colour may appear in a letterform, a body-copy span, or a plate border.

**The Material Map Rule.** The assembly carries its own material palette in `src/lib/studioModel.js`: the pack's 25 named materials are remapped to studio values (`#101317`–`#e9e5dc`, metals at `#8d9a58`/`#98a5b4`/`#a8b1bd`, one lime `#c9f31d` on the warning LED only). That table is a material map for the pack's names, not a token scale: a value is chosen so the part reads under the room's light, and none of them may be reused as UI ink or surface. It sits outside the frontmatter palette on purpose — it belongs to the object, not to the page.

**The Scene Colour Rule.** Procedural fire, smoke, sky and glass colours live in `src/three/` (shaders and scene files) and are lighting, not palette. They are chosen against the paper and the smoke at the moment they appear, and they never travel into DOM. Conversely no DOM token may be used to tint a flame.

## Typography

**Display Font:** Space Grotesk Variable (system-ui fallback) — headings, section titles, figure values.
**Wordmark Font:** Times New Roman (the one unthemed accent) — the single hero wordmark.
**Body Font:** Inter Variable (system-ui fallback) — prose and evidence copy.
**Label/Mono Font:** JetBrains Mono — eyebrows, sources, numeric labels, rail ticks.

**Character:** A geometric grotesk and a neutral text face do the arguing, with
monospace treating every label as a filed annotation. The hero breaks the rule on
purpose: one word set in a plain serif at 18 vw, 78 % white — a specimen label on
the dark, not a brand typeface. It was 60 %, which measured 2.3:1 against the
old mid-grey smoke; with the stage pulled back to a dark field it measures 6.3:1
at 78 % and keeps the half-present quality the hero was drawn for.

### Hierarchy
- **Wordmark** (400, `clamp(4rem, 18vw, 20rem)`, 0.9, −0.02em): the hero. One word, `SafeSix`, and nothing else.
- **Display** (500, `clamp(2.75rem, 1.2rem + 7vw, 9.5rem)`, 0.95): section statements. On section 2 this exists only as 3D extruded geometry ruled with a tonal grid, never as DOM text.
- **Headline** (500, `clamp(2rem, 1.4rem + 2.6vw, 4rem)`): section 3's sheet title and panel headings.
- **Title** (500, `clamp(1.5rem, 1.2rem + 1.2vw, 2.25rem)`): stop names in the teardown.
- **Body** (400, `clamp(0.9375rem, 0.9rem + 0.2vw, 1.0625rem)`, 1.45): prose; measure held at 42ch for the plate lede, 65–75ch elsewhere.
- **Label** (400, 0.7rem, 0.18em, uppercase, mono): eyebrows, sources, rail ticks, figure units.

### Named Rules
**The Three Sizes of One Figure Rule.** In the evidence plate, each of the four figures is placed and animated on its own at its own size — 8 s and 60 s+ carry weight, 53.2 % and 77.5 % are set smaller. No uniform grid of equal-weight stats.

**The Local Display Rule.** Section headings and figure values carry their own fluid clamp instead of a global step, because every one of them is placed as a fraction of the stage: figure values `clamp(2.1rem, 3.4vw, 3.2rem)`, sheet titles `clamp(4rem, 14vw, 11rem)`, panel headings `clamp(1.25rem, 1.8vw, 1.6rem)`. The mono label step is 0.58–0.86rem and is chosen per annotation. These are intentional per-section steps, not drift from the ramp; anything below 0.58rem does not exist in the system.

## Layout

Everything is authored as a **fraction of the stage**, never as a pixel offset:
the stage is `100svh` and the same design must hold at 1440×900, 1280×800,
1024×768 and 390×844. Where a fraction has to reach the 3D scene it converts
through the camera (`visibleHeight = 2 · distance · tan(fov / 2)`), so DOM and
geometry are placed by the same number.

- **Container:** one page column, `--page-max` 1600px, gutter `clamp(1.25rem, 4vw, 4rem)`.
- **Sections:** full-viewport sticky stages; the two-act introduction is 320svh of travel, section 3 is its own stage. Progress, not position, drives every layer.
- **Section 2 composition:** one column top-to-bottom in the right 60 %→96 % — 3D headline, hairline, eyebrow, lede, 2×2 figures with a 8 % gutter, race bars, sources — with the street centred at x 26 % standing on the floor line. Nothing sits beside anything else, so nothing can collide as type arrives.
- **Section 3 composition:** three tiers stacked vertically in the right-hand part of the frame — internals, frame, cartridges, top to bottom — facing the reader and tipped 17° down, with the copy column owning the left. The tier gaps are constant in model metres and the camera distance is solved per frame, so the stack stays legible at every aspect ratio.
- **Responsive:** below aspect 1.05 the room's single column re-centres and the street drops behind the copy; the teardown keeps its screen-space spread and loses leader lines before it loses legibility.

## Elevation & Depth

**Almost flat, and never by blur.** Depth comes from four real things — a lit
plane with distance haze, occlusion between 3D parts, a contact shadow under the
product, and the mask/feather seam where the room rises over the hero. Panels
(the research panel, the part panel) are flat charcoal with a hairline edge, and
their depth reads from the scene behind them.

The DOM carries exactly two shadows, and both are named here:

- **The accent glow** — zero offset, lime, no blur radius to speak of: `0 0 12px var(--accent)` on the cue dot and the status chip, `0 0 10px var(--accent)`, `0 0 8px rgba(127,156,18,0.45)` on the plate's rail tick. It marks a live element; it never imitates depth.
- **The sheet lift** — `0 30px 70px rgba(0, 0, 0, 0.45)` under the chapter sheet only, while section 3's sheet is being pulled away. A real offset with a real blur, and it is the one place a drop shadow is allowed, because the sheet is physically leaving the stack.

**The Two Shadows Rule.** A shadow either glows from a point (zero offset, accent) or lifts a sheet off the page (offset, black). Anything else — ambient card shadows, soft elevation halos, drop shadows on type — does not belong to this system.

## Shapes

Canvas subject first, UI second. In the 3D layer the form language is the CAD's
own: filleted shells, concentric cartridge rings, one straight line per clump
for the explosion, one-pixel shader-drawn grid lines that fade instead of ending
on an edge.

In the DOM, radii are quiet and small — 2px (`--radius-xs`) on the focus ring so the
outline follows a text box, 6px (`--radius-sm`) for controls and
chips, 12px (`--radius-md`) for panels, pill (999px) only for the cue dot and
status chips. No cards with rounded corners ever carry content: figures, stops
and sources are placed on the sheet with hairline rules, not boxed.

**The Focus Ring Rule.** Keyboard focus is a 2px lime outline, offset 3px, radius 2px — visible on both grounds, and the only place a border is drawn on a text element.

## Components

### Evidence plate
The section-2 data sheet. Unboxed by design: a mono eyebrow (`01 / The evidence`), a 42ch lede clipped left-to-right as the plotter head passes, four figures at four sizes with hairline cell rules that draw out from the left, a 0–60 s race bar with filled ticks, and a sources line. Copy arrives as written, not faded.

### Figures
Value in Space Grotesk at display size with the unit in mono alongside; label in mono uppercase; a note line at body size. Each counts up as it lands. Values are real DOM text so they can be selected, zoomed and found.

### Race bars
Three rows — SafeSix, Smoke, Traditional — sharing one 0–60 s scale, ticks filled from the left as progress passes. This is the only chart in the system and it carries the product's core comparison.

### Teardown group
One of the three systems the mask is made of — body, filtration, sensing and alerts — each a clump of 12–16 parts. **One straight line, no rotation, one fixed reference:** the body's plates peel front-to-back with the shell held still, each cartridge's layers slide out of its own side, the boards climb in depth order. Stations are evenly spaced, and parts that sit on the same plane share one. Stage one (scroll) slides each whole system away along its own direction; stage two (a click) runs that system's parts out to their stations. Selection is a toggle — clicking a system opens it, clicking it again closes it — because a hover that opens geometry moves it out from under the pointer and flickers. Hover changes the cursor only. There are no leader lines and no parts list: three systems, named, is the whole index.

### Group panel
Flat charcoal, hairline edge. The system's number and the chapter as a mono kicker, Space Grotesk label, one paragraph on what the system is and what may be claimed for it, then **Parts** and **Evidence** rows. Opens on click only, closes on Escape, the close button or a click on the empty stage; scrolling never closes it.

### Cue
A single lime dot, screen-blended, with a mono hint. Switched off in the paper room because a screen-blend dot disappears on white — the cursor direction is still an open decision (`docs/DESIGN.md` §11).

## Do's and Don'ts

### Do:
- **Do** spread the teardown in two stages — the whole explosion by scroll (turn, cartridges out, frame open, internals up, stack), then one system's own parts by click — and never open more than one at a time. Hover activates a part — light, fan, record — and it latches until another part or an empty click; activation never moves the camera.
- **Do** keep act 1 near-black and act 2 paper, and let them meet only in the masked sweep with its 14 % feather.
- **Do** place content on the sheet with hairline rules and measured fractions.
- **Do** use real DOM for anything a reader may need to read carefully (body copy, figures, sources, labels); reserve 3D type for statements.
- **Do** derive every animated value from one scroll progress number, so scrolling back unwinds it exactly.
- **Do** let a scene finish before its replacement's copy arrives: the teardown's sheet carries its own chapter title until it is off the frame, and only then does the drawing table's copy fade in at 88 % of the lift.
- **Do** park an inactive scene only after the animation that belongs to it has finished.
- **Do** state the team's own figures as the team's own, and leave a banned claim out entirely.

### Don't:
- **Don't** fade between the two worlds; the room is a mask on a layer, never an opacity wash over the whole frame.
- **Don't** put an accent colour inside letterforms, and don't use accent for anything but state.
- **Don't** add cards, bordered boxes, or chart furniture around content that can be placed.
- **Don't** add leader lines in DOM; draw them in SVG over the canvas.
- **Don't** add commerce: no price badge, no cart, no scarcity language, no certification badge.
- **Don't** smooth-scroll, snap, lock, or write `scrollTop` — the page position is the browser's.
- **Don't** publish a protection, filtration, sensing or certification claim, or any figure marked `[X]` in `docs/CONTENT.md`.
