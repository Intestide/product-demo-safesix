# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: a competition jury** for the Conrad Challenge. They read fast, are
  technically literate, and check claims. Their job is to judge whether the
  invention is real, is needed, and could reach a market.
- **Secondary: the buyers named in the team's own material** — families,
  schools (primary through university), offices and commercial buildings, and
  the property managers who specify for them. They are who the product is for;
  the site is not a shop and takes no orders.

## Product Purpose

The site presents **SafeSix**, the 6S Super Intelligent Escape Mask: an escape
respirator donned in about six seconds instead of the sixty a traditional escape
mask needs. It exists to make the danger of smoke feel immediate and the
engineering feel real, in that order, on one page.

Success is a jury that understands the problem in seconds, believes the six-
second mechanism is a real physical design target, and trusts the evidence
because the page refused to overclaim.

## Positioning

**Fire Escape 1-2-3, in the team's own words: pull backward, put on your head,
breathe safely.** Six seconds, no training.

The defensible claim is the *mechanism and the design target*, not the
protection performance: the head-and-face enclosure closes the airpath in one
one-handed motion, so donning time — the binding constraint when smoke
incapacitates in about eight seconds — is designed out. No neighbouring product
can copy that story without copying the handle and seal geometry that makes the
motion possible.

## Operating Context

- The source material is a private team workspace: **13 documents** in
  `docs/source/Firemask Team Hub/` (competition plan, innovation canvas, Q&A,
  BSS materials, review tracker, start-here brief). They are the authority for
  every number on the site.
- `docs/CONTENT.md` is the claim ledger: each fact carries `[V]` verified,
  `[M]` marketing/team material, or `[X]` do-not-publish.
- The site has to work as a **double-clickable single file** for offline
  judging, and as a normal multi-file build when deployed. Both builds come from
  the same Vite config.
- Audience may first meet it on a school laptop with no GPU headroom, so the
  page degrades instead of trapping (see Accessibility).

## Capabilities and Constraints

- **Six sections, one page, native scroll.** Built: 1 Hero, 2 Problem, 3
  Showcase / teardown. Ready to build: 4 Who it's for, 5 Who we are / what
  we've tested. Undecided: 6 Close — no cart, no pricing CTA.
- **Product facts the site may state:** name (`SafeSix`, 6S, 安智捷 /
  Anzhijie), team (Fire Guardians — Tianxiao Cao CEO, Tianyi Sun CTO, Chenming
  Zhou CFO), two years of R&D with a working prototype, ¥299 retail and ¥108.4
  core component cost, patent applications filed, novelty search obtained, 49
  passing software tests (described as software).
- **Hard content bans, from the team's own review:** any filtration, gas, heat,
  flame or protection-time figure; any certification claim (a novelty search is
  not a certificate); "detects smoke" / "cloud connected" as shipped capability;
  patent *granted* status. Certification is absent by design.
- **Undecided product facts** (blocking full copy): which of the 14 components
  exist in current hardware; filter class, chemistry and rated duration; patent
  filed vs granted; which student names go public (documents disagree); whether
  ¥299 is China launch only; whether any third-party test exists; who the first
  buyer is.
- **Terminology that must survive:** "six seconds" as the model name and the
  claim; "teardown" for section 3; "the evidence" for section 2's plate.

## Brand Commitments

- **Name**: SafeSix on the site; 6S Super Intelligent Escape Mask as the product;
  安智捷 in Chinese. Team label: Fire Guardians.
- **Voice**: a written submission, not an advertisement. Short declarative claims,
  sourced numbers, no superlatives. The honest version of the evidence is treated
  as the stronger one (an earlier development prototype is stated as such).
- **No commerce**: no price badge, no cart, no "buy", no scarcity language. Price
  appears at most as one line of market context.

## Evidence on Hand

- `docs/CONTENT.md` — the full claim ledger with source and status per fact.
- `docs/source/Firemask Team Hub/` — 13 source documents: `Competition
  submission plan`, `Offline telemetry simulator — verification summary`,
  `Fire Guardians Innovation Canvas`, `Fire Guardians Q&A Document`, BSS materials
  (including the 6S description PDF and a data-compliance letter), `Team Notes`,
  `Review Tracker`, `Start Here`.
- **Verified statistics** (safe to state with source named): CTIF global fires
  ~6.7 M/yr, ~170,000 deaths/yr, > $250 bn losses; China MEM Fire and Rescue
  Bureau over a five-year average — 235,000 fires, 1,025 deaths, 2,665 injuries,
  ¥3.86 bn losses.
- **Team figures** (label as the team's own): 8 s to unconsciousness, ~3 min to
  fatal exposure, 60 s+ to don a traditional mask, 53.2 % of fire deaths from
  smoke inhalation, 77.5 % of fire deaths at home, 11.7 % household mask
  penetration in China vs 56.2 % in Europe and North America.
- **Software proof**: offline telemetry simulator v1.2.0 — 49 passing tests,
  independently reviewed, replay-protection restart-safe. Development firmware
  configures an ENS160 TVOC sensor, ten addressable LEDs, an alarm output and
  serial diagnostics.
- **Absences future work must not fill in**: no third-party lab report, no
  certification, no measured protection duration, no working sensor-to-cloud
  pipeline, no current-hardware video.
- Working documents: `docs/DESIGN.md` (build journal and decisions),
  `docs/LAYOUTS.md` (per-section placement spec), `README.md` (how to run).

## Product Principles

1. **The evidence is the design.** Numbers, part names and test counts are placed
   as artefacts on a sheet, not decoration around a claim. Nothing is invented to
   fill a slot: a missing fact stays missing, visibly.
2. **Show the hazard, then the studio.** The danger arrives as smoke and fire,
   the argument arrives as paper, type and a teardown. Order matters; the reader
   is moved from the problem into the room where it is solved.
3. **Never outclaim the team.** Anything the source documents hedge, the site
   hedges or omits. Rigour reads better than promotion to this audience.
4. **The mechanism is the story.** Six seconds is the product; every section
   either makes that number matter or shows the parts that deliver it.
5. **Scroll is the reader's.** Nothing is gated, snapped, or taken away. Any
   scroll position is a valid frame to stop and read.

## Accessibility & Inclusion

- The page ships a WebGL-dependent experience and must not trap a reader without
  it: no context means a gate opens and one line explains why.
- `prefers-reduced-motion: reduce` removes the damped scroll value: page position
  *is* progress and stopping is instant.
- Motion is scroll-derived, so no animation can run that the reader did not
  cause; nothing loops on its own.
- Body copy and evidence are real DOM text (selectable, zoomable, find-in-page
  works); 3D type is used for display statements only.
