# Firemask / 6S — content map

Source: the Firemask Team Hub export (13 documents) now in `docs/source/`, snapshot
dated 16 October 2026. This file matches what the documents actually say to the
sections we planned, and separates three kinds of claim:

- **[V]** stated in a source document with a named source
- **[M]** marketing claim from the team's own pitch material — usable in copy,
  but it is a claim, not a measurement
- **[X]** must not be published yet (the team's own competition plan forbids it
  without evidence)

Read the "won't ship" section before writing any headline.

---

## 1. Product, in the team's words

**Name.** Fire Guardians is the team label; the product is the **6S Super
Intelligent Escape Mask**. The site calls it **SafeSix** — same idea, 6 seconds.
Chinese product name: 安智捷 (Anzhijie).

**One line, from the Canvas:** "6s Quick Wear, Smart Escape Guard" / 6秒快戴，
智护逃生.

**Positioning, from the Q&A:** an escape mask for the mass consumer market —
"high-cost-effectiveness intelligent escape device" — not a professional
firefighter respirator.

**Retail price** ¥299/unit; **core component cost** ¥108.4/unit. [M]

---

## 2. Problem–solution section (the room scene)

This is the section already built, and it is the best-supported content in the
whole set. The type on the right should carry the problem; the ruin and the
smoke column are the argument.

**Copy-ready facts**

| Claim | Value | Status |
|---|---|---|
| Fires per year, global | ~6.7 million | [V] CTIF, via description PDF |
| Deaths per year, global | ~170,000 | [V] CTIF |
| Direct losses, global | > $250 billion | [V] CTIF |
| Fires per year, China | 235,000 (5-yr average) | [V] MEM Fire and Rescue Bureau |
| Deaths per year, China | 1,025 | [V] MEM |
| Injuries per year, China | 2,665 | [V] MEM |
| Direct losses, China | ¥3.86 billion | [V] MEM |
| Share of fire deaths in homes | 77.5% | [M] Q&A doc |
| Share of deaths caused by smoke inhalation | 53.2% | [M] Q&A doc |
| Time to unconsciousness in a fire | ~8 seconds | [M] Q&A doc |
| Time to fatal exposure | ~3 minutes | [M] Q&A doc |
| Time to don a traditional escape mask | 60+ seconds | [M] Q&A doc |
| Household mask penetration, China | 11.7% | [M] Q&A doc |
| Same, Europe + North America | 56.2% | [M] Q&A doc |
| Survival gain per second of earlier warning | +12% | [M] "Fire Science Research Institute" |

**The sharpest problem line available** — both numbers are the team's own, and
they sit next to each other in the Q&A:

> A traditional escape mask takes over 60 seconds to put on. You have about 8
> seconds before the smoke takes you.

**Section shape that suits the built scene:** the ruin on fire (the hazard is
real and common) → the black column (smoke is the killer, 53.2% of deaths) →
then the turn into the white room, which is where the solution arrives.

**Note on the type currently in the build** (`src/content.js`): "SMOKE TRAVELS
FASTER THAN YOU" / "CAN RUN" is placeholder. Suggested replacement, same line
count: `PROBLEM — 01` / `SMOKE` / `KILLS` / `IN EIGHT SECONDS`.

---

## 3. Technology section (how it works) — the strongest product story

**The mechanism, verbatim from the pitch:** *Fire Escape 1-2-3* — **1. Pull
backward, 2. Put on your head, 3. Breathe safely.** Six seconds, no training.

**What is inside (Q&A + description):**

- **14 core components**, including a quick-wear head handle and an intelligent
  filter cartridge.
- **IoT module** built in — automatic networked alarm, remote sync, escape-path
  guidance (laser pathfinding), filter-expiry reminder.
- **Emergency lighting** on the mask.
- **Smart filtration** — "intelligent filter cartridge" with an expiry reminder.
- *No complex installation* — the pitch makes a point of this versus building
  fire systems.

**How the IoT loop is drawn in the deck:** terminal (mask) → IoT management
centre → emergency fire dispatch and rescue. Five stages named on the slide:
data collection, automatic response, remote monitoring, terminal test data,
dispatch.

**Evidence that exists for the *software*, and only the software:**

- An offline telemetry simulator, v1.2.0, with **49 passing software tests**
  and an independent review. [V — but explicitly "synthetic software"]
- The development unit's firmware configures an **ENS160 TVOC sensor**, ten
  addressable LEDs, an alarm output and 9600-baud serial diagnostics. [V]
- Authenticated messages use **HMAC**; replay protection is implemented and
  restart-safe. [V]

**What the team's own review says this proves:** "These results establish
software behavior, not physical sensing accuracy or mask protection." Quote it
or don't claim sensing at all.

**Honest framing for the site:** "Pull, put on, breathe — six seconds, no
training" is defensible as a design claim [M]. "Detects smoke and guides you
out" is not yet evidence-backed for a physical unit [X].

---

## 4. Specification section — deliberately thin

The documents contain **almost no publishable specification**. What exists:

| Attribute | Value | Status |
|---|---|---|
| Donning time | 6 seconds (design target) | [M] |
| Reduction vs traditional | 90% less wearing time | [M] |
| Components | 14 | [M] |
| Sensor | ENS160 TVOC | [V] firmware config |
| Indicators | 10 addressable LEDs | [V] firmware config |
| Comms | HMAC-authenticated messages, 9600-baud serial diagnostics | [V] |
| Price | ¥299 retail / ¥108.4 component cost | [M] |

**Missing for a real spec table:** filter class and chemistry, protection
duration (15/30/45/60 min), breathing resistance, field of view, weight,
dimensions, sizes, operating temperature and humidity, shelf life / service
interval, storage conditions, standards (NIOSH 42 CFR 84 / EN 136 / EN 403 /
NFPA 1994), certification body and certificate numbers.

**This matters:** the competition plan says plainly — *"No filtration,
toxic-gas, heat/flame, certification, or life-safety performance claim without
applicable qualified testing."* Build the section, leave the cells as "to be
tested", or omit it. Do not fill it from the pitch deck.

---

## 5. Market section

**Segments (Canvas + Q&A, consistent):**

1. **Families** — residential fire deaths dominate.
2. **Schools** — primary, secondary, universities; fire education plus emergency
   stock.
3. **Offices and commercial buildings** — dense occupancy, strict compliance.

**Early adopters named by the team:** Shenzhen Luohu District primary and
secondary schools (existing Maker Festival relationship), residents of old
housing estates, small office tenants.

**Buyer ≠ payer.** Buyers: families, schools, enterprises, property management.
Potential payers: government emergency-management departments (centralised
procurement) and insurers (fire-safety service procurement). Worth its own block
on the market page — it is the most strategically interesting thing in the doc.

**Channels:** Taobao / JD / WeChat mini-program plus short-video and livestream;
offline fire-equipment shops and home-improvement stores; campus and community
experiential pilots; government and property strategic partnerships.

**Policy hooks named:** the 14th Five-Year Plan national emergency-system plan,
local fire codes, Shenzhen smart-home subsidy. [M — no citation given]

**Market size:** the documents give **penetration, not market size** — 11.7% vs
56.2%. Any TAM figure on the site has to be built or sourced separately.

---

## 6. About section

**Team** (from the Q&A, English names as written):

- **Tianxiao Cao** — CEO; project planning, development and team operations.
- **Tianyi Sun** — CTO; core technology R&D, iteration and verification.
- **Chenming Zhou** — CFO; cost accounting, budgets, profit model.

Four students are named in the competition plan (Andy Sun as leader, plus Lancy
Lai, Ray Chen, David Cao) — the two lists do not match, so confirm before
publishing names.

**Trajectory:** two years of R&D; one-year structured development cycle covering
design, hardware, software, prototype testing and IP filings; invited to the
**Luohu District Maker Festival**, reaching **80,000 students**, for fire-safety
outreach.

**IP:** 3 utility-model patents *applied for*, plus a national novelty-search
certification. [M — and see below]

**Funding to date:** ¥30,000 school grant + ¥20,000 self-raised.

**The honest line the team itself wrote:** as a student innovation project,
brand awareness and production scale are the open weaknesses. On a public page
that reads as credibility ("built by students, tested in the open"), not as a
gap.

---

## 7. Validation and progress — what can be shown as proof

- **Escape simulation:** "wearing, pathfinding and safe evacuation took 27
  seconds, while traditional equipment had not finished being worn at 20
  seconds." [M — no test record in the export]
- **Novelty search:** national-level, no similar reports on the core
  technology. [M — certificate not in the export]
- **Software:** 49 passing tests, independently reviewed; replay protection
  restart-safe. [V]
- **Prototype:** the inspected 3D-printed unit is an **earlier development
  prototype**, expressly not the newest factory hardware. [V — Andy, 16 Oct 2026]

---

## 8. Claims that must not ship (from the team's own competition plan)

These come from the team's internal review, not from me. Publishing any of them
creates a liability the project has already flagged.

- **Patent status.** "3 utility model patents" and "apply for 2" appear in
  different documents. The plan: *"Do not state granted/pending status without
  filing records."* Marketing material should say "patent applications filed"
  at most, and only if the team confirms.
- **Any protective performance.** No filtration efficiency, gas coverage,
  protection time, heat or flame resistance, or "life-safety" claim. None of it
  has qualified-lab evidence in the export.
- **Certification.** No NIOSH / EN / NFPA / CCCF certificate exists in the
  material. The only "certification" mentioned is a novelty-search report, which
  is not a product certification.
- **Sensing and cloud.** "Detects smoke," "real-time monitoring," "cloud
  connected" — the software is simulated; a working sensor-to-cloud pipeline is
  explicitly not claimed.
- **The 27-second evacuation and +12% survival figures** are worth labelling if
  used at all: one is a team simulation, the other is attributed to a research
  institute without a citation.

---

## 9. Section map (remapped)

Six sections. Certifications is dropped — this is a competition site, not a
retail product page, and no certificate exists to show. Technology and spec are
merged into one showcase section, because the specification is exactly the
exploded diagram: each part, what it does, and its one hard number.

| # | Section | Job | Content status |
|---|---|---|---|
| 1 | **Hero** | SafeSix, pull the mask down, click through | built |
| 2 | **Problem** | Smoke kills in eight seconds; masks take sixty | built |
| 3 | **Showcase / how it works** | Exploded model → component tour → Fire Escape 1-2-3 | to build; content in §3 + §4 |
| 4 | **Who it's for** | Families, schools, offices; buyer ≠ payer | ready (§5) |
| 5 | **Who we are / what we've tested** | Team, trajectory, software evidence, prototype honesty | ready (§6, §7) |
| 6 | **Close** | Where it goes next; contact / brief | thin — needs a decision |

Absorbed, not deleted: the ¥299 price lives inside section 3 or 4 as one line,
not as a pricing page. The specificity that a spec table would have carried
becomes the per-component facts in section 3.

## 10. Questions for the team (blocking real content)

1. What is the current hardware revision, and which of the 14 components are in
   it? (The inspected unit is an earlier prototype.)
2. Is there a filter spec — class, chemistry, rated duration?
3. Patent status: applications filed, or granted? Any filing numbers?
4. Which names and roles go public?
5. Is ¥299 the launch price for China only?
6. Does any third-party test exist — even an informal one — that can be cited?
7. Who is the intended first buyer: a family, a school, or a procurement office?
   The site currently speaks to all three.

---

## 11. Section 3 spec — the exploded showcase

**The idea.** The mask arrives whole and turning. As the reader scrolls, it
comes apart along its own axes into a diagram, each component stepping out with
a leader line and a one-line function. It reassembles, and the last beat is the
wear sequence: pull, put on, breathe.

**Why it works here.** The CAD keeps every part as a named node
(`00-01` shell, `00-05` inner frame, `00-06` cartridge body, `00-00-061` seal
ring, `00-00-062` filter element, `00-00-03` membrane, `00-00-11` base plate,
`00-00-02` cartridge module ×2, plus brackets and a detail part). An exploded
view is per-node translation away — the parts are already individually
addressable, which is exactly what `ProductModel.jsx` was written to preserve.

**Tour stops — eight, in assembly order.** Part numbers are from the CAD;
functions are from the Q&A and the firmware record. Everything marked *confirm*
is my mapping, not the team's.

| # | Part (CAD id) | Function — proposed | Fact to show |
|---|---|---|---|
| 1 | `00-01` outer shell | Head-and-face enclosure; the thing you pull over your head | 1 of the 3 wear steps is this part |
| 2 | `00-00-061` seal ring | Face seal — keeps the filtered airpath closed | *confirm* |
| 3 | `00-06` + `00-00-062` cartridge body + filter element | Intelligent filter cartridge; the "breathe" in pull-wear-breathe | filter-expiry reminder lives here |
| 4 | `00-00-03` membrane | Membrane disc, seated on the shell | *confirm role* |
| 5 | `00-05` inner frame + `00-00-11` base plate | Structural frame the cartridge seats into | *confirm* |
| 6 | IoT module (not a visible CAD part) | ENS160 TVOC sensor, 10 addressable LEDs, alarm output | 49 software tests, independently reviewed |
| 7 | Head handle / strap | The "pull backward" step — one-handed donning | 6 s donning target |
| 8 | Battery + PCBA | Powers the sensing and lighting | *confirm capacities — no data in the export* |

**Layout.** Numbered list on one side, model on the other, 1:1 linked: scrolling
lights the list row and pulls that part further out of the assembly. Leader
lines are drawn in the canvas, not the DOM, so they track the parts as they move.

**Constraints that matter**

- Eight stops maximum. The CAD has 11 distinct parts plus duplicates; more than
  eight labels turns into a diagram nobody reads.
- Every stop needs a *confirmed* function. I can build it against the mapping
  above, but items 2, 4, 5 and 8 are inferences and would be corrected later.
- No performance claims on any stop: "this is the filter" is fine, "filters 30
  minutes of CO" is not (see §8).
- The IoT module has no geometry in the GLB. Either it gets a simple proxy box
  in the scene, or its stop is text-only while the camera holds on the interior.

**Sequencing, in scroll terms**

  0.00–0.25  model turns, assembled
  0.25–0.70  explode, stops 1→8, list rows and leader lines stagger
  0.70–0.85  reassemble
  0.85–1.00  Fire Escape 1-2-3 beats over the whole mask

## Source ledger

| Document | What it is worth |
|---|---|
| `01 AI Research/Competition submission plan` | The honesty constraints; site is a required deliverable; what counts as evidence |
| `01 AI Research/Offline telemetry simulator` | Software evidence: 49 tests, HMAC, replay — software only |
| `02 BSS/00 BSS Materials Index` | Inventory of 158 items, 2.66 GB; what else exists but is not here |
| `02 BSS/6S-基于AI物联网…docx` | 19-slide business-plan outline, Chinese; section order for the pitch |
| `02 BSS/Fire Guardians Innovation Canvas` | The 12-box canvas: concept, problem, alternatives, segments, channels, cost, revenue |
| `02 BSS/Fire Guardians Q&A Document` | **Richest source.** All the numbers, team, market, competition, pricing |
| `02 BSS/suntianyi-6S-Description.pdf` | Pitch deck text: Fire Escape 1-2-3, global/China statistics, IoT topology |
| `03 Team/Firemask Team Notes` | Empty template — no decisions recorded |
| `Firemask Start Here` | Orientation; confirms prototype status and evidence categories |
| `Firemask Review Tracker.xlsx` | 8 pending reviews, 6 tasks needing action, blocker list |

Not extracted (large media, available in the zip): two pitch decks
(`6s-0228.pptx` 88 MB, `6S-MIT - Public Redacted.pptx` 80 MB), product renders,
cutaways, CAD, roadshow videos. If the spec section is going to be built, the
CAD and the render cutaways are the next thing to open.
