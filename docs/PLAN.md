# SafeSix — site plan and style

Working plan for the product-demo site after the team's consolidated deck
(`SafeSix_Conrad_Technology_and_AI.pptx`, CONRAD CHALLENGE CHINA). The deck tells
one story — the 6S mask plus **Firemask Cloud**, a closed loop from a device
report to a route out. The site follows that story with fewer numbers than the
deck and none of its slide order.

---

## 1. What the site is

A product demo for a jury and a school safety lead: the mask you can take apart,
the cloud that routes a building, and the numbers that say what has and has not
been tested. No shop, no login, no claim the team has not made.

## 2. Sections

Eight, top to bottom. Each one answers one question and hands the next its
subject. Copy for all of them lives in `src/content.js`.

| # | Section | Question it answers | Built? | Own instrument |
|---|---|---|---|---|
| 01 | Hero | What is this? | built | smoke, the mask, the wordmark |
| 02 | Problem | Why does it matter? | built | 3D type over a burning street + evidence plate |
| 03 | Components | What is the mask made of? | built | exploded 3D model, hover any system |
| 04 | Sensing | What does it measure? | built (recopy) | a chamber of air that straightens on scroll |
| 05 | The cloud | How does it get you out? | **new** | route schematic: floors, stairs, one line out |
| 06 | Evidence | What have you tested? | **new** | a ruled ledger of numbers |
| 07 | Price | Who buys it, and for how much? | **new** | a two-column price sheet and an adoption table |
| 08 | Team | Who made it, and what is next? | **new** | five names, one filing number, one next step |

Cut from the deck on purpose: market sizing beyond the household scenario,
unit-cost lines (ten rows is a spreadsheet, not a page), the individual sensor
datasheets, the California fire's acreage, the policy citations, the closing
vision diagram. Each of those is a slide a reader can ask for; none is a section.

### 05 The cloud — the one to build

The deck's core and the page's only real gap. Six steps, one loop:

1. **Report** — the mask or a fixed collector sends device ID, time and sensor
   data.
2. **Floor** — height and a reference reading narrow it to a floor.
3. **Building** — footprints, heights and floor plans give the building context.
4. **Route** — stairs, exits and closures become candidate paths; hazard data
   weights them.
5. **Guide** — the mask speaks the next instruction; responders get the same
   record.
6. **Review** — every drill updates the building record.

Three numbers carry it: **1,525** building footprints mapped in Futian; a route
that leaves 3F west by the east stairs and reaches Gate 7; one spoken line.

## 3. Style — one sheet, four instruments

The site is a single document ("The Evidence Sheet") read in daylight and at
night. Every section uses the same atoms; each section owns one instrument.

**Palette — the team's deck** (taken from `SafeSix_Conrad_Technology_and_AI.pptx`,
not invented):

- navy `#101C35` (night ground), panel `#14223C`, haze `#182A47`
- cream `#FFFDF8` (paper ground), mist `#EEF1F6` (ink on navy)
- red `#BC202A` — the signal on paper: route, active step, rules, labels
- yellow `#FFD454` — the signal on navy: highlight outline, roles, active marks

No green, no lime, nothing outside this set except the fire itself. The landing
page stays black (#06070A): the smoke in section 1 was cut against black, and
the navy begins where the deck's slides begin, with the mask itself. The mask
itself is the deck's red (#B01F2A enamel, #B3252F moulded polymer, dark-red
grilles, white silicone seal) in the hero and in the teardown alike — both draw
it from the same `STUDIO` material table in `src/lib/studioModel.js`.

**Atoms, used everywhere**

- **Grid** — one 12-column page, gutter `clamp(1.25rem, 4vw, 4rem)`, max 1600px.
- **Section head** — mono index (`03`), mono eyebrow (`SENSING`), display title
  (one to three words), one-sentence lead. Same order, every section.
- **Figures** — display type, unit on the digits' baseline, mono note below.
  Never a card, never a box; a hairline above is the only frame.
- **Rules** — 1px hairlines only: `rgba(20,22,26,.12)` on paper,
  `rgba(255,255,255,.10)` on night.
- **One accent per ground** — red on cream, yellow on navy — only for the live
  thing: the hovered system, the active step, the one number that matters.
- **Type** — Space Grotesk display, Inter body, JetBrains Mono for labels and
  sources. Three faces, no more.
- **Motion** — one scroll ramp per section, Perlin smootherstep, pure function of
  progress. A section never moves a neighbour.

**Two grounds, alternating by argument**

- **Night** (`#08090b`) — things you measure or operate: hero, components,
  sensing, evidence.
- **Paper** (`#f8f6f1`) — things you argue: problem, the cloud, price, team.

**Instruments, one per section** — the individualisation. Each is allowed to be
elaborate; none may leave the atoms or add a fourth typeface, a second accent,
or motion the ramp does not drive.

| Section | Instrument | Ground |
|---|---|---|
| 02 | 3D extruded type + a live fire | paper |
| 03 | the exploded mask (its own canvas, its own scroll ramp) | night |
| 04 | a particle field that straightens | night |
| 05 | a route schematic that draws itself down three floors (pinned, scroll-driven) | paper |
| 06 | a ruled ledger whose figures count in (pinned, scroll-driven) | night |
| 07 | bars that fill to their price / adoption share (pinned, scroll-driven) | paper |
| 08 | five names arriving one after another | night |

Sections 05–07 are pinned: the section is 2–3 viewports tall, the stage is
`position: sticky` at 100svh, and `ScrollDirector` writes the scroll progress
to `--p` on the stage. Every animated value in them is a function of that one
number, so the animation scrubs backwards as cleanly as forwards. Section 08 is
one screen and plays its stagger once. Below 900px the pinned stages unpin and
flow, because a fixed-height box cannot hold the content on a phone.

**Transitions.** No wipes, no curtains. A section ends on its own rule and the
next starts on the same grid; the ground flips with the section edge. The one
carried transition stays in place (the drawing sheet pulled out from under the
mask, section 02 → 03).

## 4. Claims we keep straight

From the team's own deck, and the earlier evidence rules:

- Software numbers are software results. They say nothing about sensing accuracy
  or protection.
- No filtration, duration, certification or life-safety claim appears anywhere.
- Adoption figures are labelled illustrative; the cost figures are estimates and
  say so.
- The patent line is "application filed", with the number the deck gives
  (202522476454.2); the novelty search is a search, not a certificate.
- 6 s donning and the 8 s / 60 s comparison are the team's figures and are
  labelled as such.
