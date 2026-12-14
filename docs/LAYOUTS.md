# Layouts — section 2 and section 3

Working spec. Every position on this page is authored as a **fraction of the
stage**, never as a pixel offset, because the stage is `100svh` and the same
design has to hold at 1440×900, 1280×800, 1024×768 and 390×844. Where a value
has to reach the 3D scene it is converted from a screen fraction through the
camera (`visibleHeight = 2 · distance · tan(fov / 2)`), so the type and the
street are placed by the same number the DOM is placed by.

---

## Section 2 — the room

### Desktop (aspect ≥ 1.05)

```
┌──────────────────────────────────────────────────────────────────────┐
│ 0%     ┌─────── 3D HEADLINE ───────┐                                 │
│ 10%    │  SMOKE                  │                    ← right col    │
│        │  KILLS                  │                      60% → 96%     │
│ 34%    │  IN EIGHT SECONDS       │                                 │
│        └─────────────────────────┘                                 │
│ 38%    ─────────────────────────  hairline, 1px, 12% ink            │
│        THE EVIDENCE — 01                                            │
│ 44%    An escape mask is only an escape route if it is on           │
│        before the smoke reaches you.                                │
│ 52%    ┌──────────┬──────────┐   2 × 2 figures, 8% gutter          │
│        │ 8 s      │ 60 s+    │                                      │
│        │ ─────    │ ─────    │                                      │
│ 62%    │ 53.2 %   │ 77.5 %   │                                      │
│        └──────────┴──────────┘                                      │
│ 72%    TIME TO GET A MASK ON                                        │
│        SafeSix   ▏                                                 │
│ 80%    Smoke    ▏▏                                                 │
│        Traditional ▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏               │
│ 86%    Sources · CTIF · China MEM · team figures                    │
└──────────────────────────────────────────────────────────────────────┘
   street: centred at x 26%, standing on the floor line (≈ y 77%),
   roof ≈ y 52%, width ≈ 42% of the frame.
```

Rules:

- **One column, top to bottom.** The headline and the plate share the right
  column (60 %→96 %); nothing is placed beside anything else, so nothing can
  collide as the type arrives.
- **The type is 3D** and placed by screen fraction: `SMOKE` cap top at 8 %,
  `KILLS` at 18.5 %, `IN EIGHT SECONDS` at 28.5 %. Sizes are fractions of the
  visible height (8.2 %, 8.2 %, 2.9 %), not fixed world units.
- **The evidence is DOM and unboxed**: four figures placed individually between
  33.5 % and 93.5 % of the stage, no panel behind them. `8 s` top-left, `60 s+`
  right, `53.2 %` left, `77.5 %` right — a loose scatter, deliberately not a
  grid, so it does not read as a table. The race is three hairlines at 78 %.
  On a stage shorter than 880 px the figures tighten; on a portrait frame they
  fall into a two-column block under the street and the race goes.
- **Proof against the grid.** The studio grid is a whisper (line contrast ~4 %)
  so type sits on paper; the only rules in the plate are the ones drawn by the
  plate itself.
- Nothing in the plate is smaller than 10 px, and every figure has its unit on
  the same baseline as the digits.

### Portrait (aspect < 1.05)

```
┌────────────────────────┐
│ SMOKE                  │   type: 3 lines, 12%–34%
│ KILLS                  │   (centred; the street below it)
│ IN EIGHT SECONDS       │
│      ↕ street          │   street: 42%–62%
│                        │
├────────────────────────┤
│ 8 s    │ 60 s+        │   figures 2 × 2, 66%–88%
│ 53.2 % │ 77.5 %       │
└────────────────────────┘
```

The race and the per-figure notes are dropped below 900 px; the figures keep
their numbers and their one-line labels.

---

## Section 3 — the drafting table

### Desktop

```
┌──────────────────────────────────────────────────────────────────────┐
│ 9%   THE MASK, APART                                                 │
│      ─────────────            ┌─ panel (on click) ───────────┐      │
│      Eight components.        │ 01  Outer shell        CLOSE │      │
│ 26%                           │ Head-and-face enclosure      │      │
│                               │ TO BE IMPLEMENTED …          │      │
│ 40%        the exploded       └──────────────────────────────┘      │
│            diagram owns the                                          │
│            whole frame: the shell sits at x 54 %, y 50 %,            │
│            the filter stack fans left, the plates hang below,        │
│            the IoT module and membrane sit right                     │
│ 76%                                                                  │
│ 90%   ● CLICK A COMPONENT                                            │
└──────────────────────────────────────────────────────────────────────┘
   intro: x 4%–30%, y 9%–26%     panel: x 68%–96%, y 16%–46%
```

Rules:

- The diagram owns the frame once the sheet is gone; the only thing it must
  keep clear of is the intro block in the top left. `PART_EXPLODE` in
  `modelParts.js` is authored on a single vertical pole (world units on screen):
  stations 0.26 apart from +1.05 to −1.05, mirrored pairs at ±0.38, lifted clear
  of the table by `POLE_LIFT` as it opens.
- Nothing in the canvas is labelled: the parts are the controls, and the copy
  lives in the panel (top right) so it can carry more than a leader line could.
- The panel never covers the part it describes — it sits top right, the diagram
  is centred slightly left, and it opens over empty stage.

### Portrait

Intro at the top, diagram in the middle at 0.68 scale, panel as a bottom sheet
over the lower third.

---

## Cross-section transitions

| Boundary | What carries it |
|---|---|
| 1 → 2 | The mask is pulled down and back under the page; the room's paper rises over it behind a lit seam; the studio camera dollies back from the burning block. |
| 2 → 3 | The stage opens covered in section 2's paper, titled `02 / Teardown`; scrolling lifts the sheet away. |

The paper is never blank once it is up. The room's content ramp runs
`0.30 → 0.62` and the camera's pull-back finishes at `0.46`, both before the
sweep ends at `0.48`: by the time the last of the paper arrives the headline is
in, so the frame the reader can park on is never an empty sheet. The second movement runs `0.58 → 0.98`, after everything it contains has
arrived, and never moves the left of the frame. The DOM plate is gated on the
*sweep* rather than on that ramp, because it is not under the
room's mask and must not float over the dark hero.
