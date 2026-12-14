# SafeSix — product demo

Scroll-driven site for the 6S escape mask and Firemask Cloud: what the mask is
made of, what it measures, and how a device report becomes a route out of a
building.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # one self-contained dist/index.html — opens by double-click
npm run build:web  # multi-file dist/ for hosting over HTTP
npm run lint
```

`npm run build` inlines JS, CSS, fonts and the model into a single file (~11 MB).
Use `npm run build:web` for deployment: cacheable files and relative URLs, so it
also works from a sub-folder.

## The page

| # | Section | What it does |
|---|---|---|
| 01 | Hero + Problem | smoke, the mask, the eight-second clock, the evidence plate |
| 02 | Components | the mask, apart — hover a system to open it |
| 03 | Sensing | the air chamber: ENS160, MAX30105, the NIST replay |
| 04 | Firemask Cloud | six steps and a route drawn down three floors |
| 05 | Evidence | what has been tested, and what the numbers do not claim |
| 06 | Price | ¥299 against the ¥67 hood, adoption, who buys in volume |
| 07 | Team | five names, the filing, the next milestone |

## Stack

React 19 + Vite 8, Three.js with React Three Fiber 9 and Drei, Fontsource
variable fonts (Space Grotesk, Inter, JetBrains Mono), Oxlint. Native scroll
with one critically damped progress value — no smooth-scroll library.

## Structure

```text
src/
  App.jsx          page shell
  content.js       all copy, one file per section's strings
  components/      section components (Showcase, Threshold, Network, Evidence,
                   Price, Team) and the shared Sheet / ResearchPanel
  lib/             studioModel (teardown), scrollDirector, showcase, teardown,
                   viewState, smokeEngine, street, flow
  three/           every canvas: ProductScene, RoomScene, ShowcaseScene, FlowScene
  styles/          tokens · global · sections
  assets/          teardown.glb (team model pack)
docs/              plan, content ledger, layouts, design notes
PRODUCT.md         product record
DESIGN.md          design system
```

## Model and assets

`src/assets/teardown.glb` is the team's own export: 47 parts, each with a label,
group and provenance in `src/lib/teardown.js`. Both the hero and the teardown
draw it from one material table (`src/lib/studioModel.js`); the mask is the red
from the team's deck. Accessories in the pack are hidden.

## Docs

The long-form notes live in `docs/`: `PLAN.md` (sections, style, claim rules),
`CONTENT.md` (evidence ledger and sources), `LAYOUTS.md` (section choreography),
`DESIGN.md` (design notes).
