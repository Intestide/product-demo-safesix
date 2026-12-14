/**
 * Copy for the page.
 *
 * One place for every string a section draws. Written from the team's
 * consolidated deck (SafeSix_Conrad_Technology_and_AI.pptx) and the evidence
 * ledger in docs/CONTENT.md; the rules for what may be claimed are in
 * docs/PLAN.md §4.
 *
 * Section 3's component records are not here — they come from the model pack,
 * in `src/lib/teardown.js`. What lives here is each section's own copy.
 */

/** Section 2 — the room. */
export const roomCopy = {
  eyebrow: '01 — Problem',
  lines: [
    // `top` is the cap top and `size` the cap height, both as fractions of the
    // stage height — see docs/LAYOUTS.md. The block has to end above the
    // evidence at 36 %.
    { text: 'SMOKE', top: 0.08, size: 0.082 },
    { text: 'KILLS', top: 0.185, size: 0.082 },
    { text: 'IN 8 SECONDS', top: 0.285, size: 0.029 },
  ],
  /**
   * The evidence plate: four figures, a race and the sources. `value` is a
   * number so the DOM can count it; `decimals` is how many places that count
   * keeps.
   */
  evidence: {
    eyebrow: '01 / The evidence',
    lede: 'A mask is an escape route only if it is on before the smoke arrives.',
    stats: [
      {
        id: 'unconscious',
        value: 8,
        decimals: 0,
        unit: 's',
        label: 'to unconsciousness',
        note: 'Smoke incapacitates in about eight seconds.',
      },
      {
        id: 'don',
        value: 60,
        decimals: 0,
        unit: 's+',
        label: 'to don a conventional hood',
        note: 'The equipment most homes and schools stock.',
      },
      {
        id: 'wangfuk',
        value: 168,
        decimals: 0,
        unit: '',
        label: 'lives lost at Wang Fuk Court',
        note: 'Tai Po, Hong Kong, 26 November 2025. Alarms off in 8 of 8 blocks; smoke in the stairs; exits blocked.',
      },
      {
        id: 'survey',
        value: 52,
        decimals: 0,
        unit: '%',
        label: 'had no fire equipment at home',
        note: 'Our own questionnaire, local respondents.',
      },
    ],
    race: {
      title: 'Time to get a mask on',
      scale: 60,
      bars: [
        { label: 'SafeSix', seconds: 6, tone: 'accent' },
        { label: 'Smoke', seconds: 8, tone: 'muted' },
        { label: 'Traditional', seconds: 60, tone: 'ink' },
      ],
    },
    sources:
      'Donning and unconsciousness: team figures. Wang Fuk Court: Hong Kong fire briefing, November 2025. Survey: team questionnaire.',
  },
}

/** Section 3 — the mask, apart. */
export const showcaseCopy = {
  eyebrow: '02 — Components',
  title: 'Components',
  lead: 'Three systems, one six-second mask.',
  chapter: {
    index: '02',
    title: 'Components',
    note: 'Three systems, one mask',
  },
  figure: 'Fig. 02 — exploded assembly · 1:1',
  hint: 'Hover a part to open it — click empty space to close',
  groups: {
    body: {
      index: '01',
      label: 'Frame',
      parts: '12 parts — shell, front panel, support frame, seal, liner, gasket, controls, ear bands, handle',
      evidence: 'Shell and rigid parts: original BSS CAD · soft parts: silicone, illustrative form',
      body:
        'The shell is the original BSS part; the face seal, breathing liner and inner gasket are silicone, so the mask sits against the face instead of clamping to it. Everything else serves the pull: the handle and its grip liner are the donning mechanism, one hand pulling the enclosure back over the head until the seal closes the airpath. That motion is where the six seconds come from. No heat, flame or protection rating is claimed for any of it.',
    },
    filtration: {
      index: '02',
      label: 'Filtration',
      parts: '16 parts — two removable cartridges, eight layers each',
      evidence: 'Housing, rim and grille: original BSS CAD · media layers: illustrative reconstruction',
      body:
        'Two cartridges, each a stack of eight parts: perforated intake grille, nonwoven prefilter, activated-carbon media, backing scrim, rear retainer, seat gasket, rim and housing. The cartridge lifts out for replacement. Filtration performance and service life are not stated anywhere on this site — no qualified-lab data exists — so the stack is shown and nothing is claimed for what it removes.',
    },
    electronics: {
      index: '03',
      label: 'Sensing and alerts',
      parts: '15 parts — main board, radio, three sensors, power, charging, audio',
      evidence: 'ESP32 DevKitC reference: sourced CAD (CC0) · sensors: vendor-referenced · remainder: illustrative',
      body:
        'An ESP32 DevKitC with a WROOM radio module, an ENS160 air-quality sensor, an AHT21 for temperature and humidity and a MAX30105 optical sensor, on a sensor daughterboard beside the power board and a 1,000 mAh pack that charges by coil. A headlamp and a laser locator sit on the front. The board timestamps readings and signs its messages, which is what the cloud receives.',
    },
  },
}

/** Section 4 — the threshold: a chamber of air that straightens. */
export const thresholdCopy = {
  eyebrow: '03 — Sensing',
  lines: ['It reads', 'the air', 'around you.'],
  lead:
    'Two sensors: an ENS160 for gases, a MAX30105 for particles. Temperature and humidity compensate the gas reading.',
  slots: [
    { id: 'ens160', label: 'ENS160', value: 'VOC', note: 'Rises above the room baseline' },
    { id: 'max30105', label: 'MAX30105', value: '18-bit', note: 'Light scattered back by particles' },
    { id: 'nist', label: 'NIST replay', value: '6 / 6', note: 'Fire trials crossed the threshold · 11 / 12 cooking trials stayed below' },
  ],
}

/** Section 5 — the cloud. */
export const cloudCopy = {
  eyebrow: '04 — The cloud',
  title: 'Firemask Cloud',
  lead: 'One report, tied to a building, becomes a route out.',
  steps: [
    { n: '01', name: 'Report', text: 'The mask or a fixed collector sends device ID, time and sensor data.' },
    { n: '02', name: 'Floor', text: 'Mask height and a reference reading narrow it down to a floor.' },
    { n: '03', name: 'Building', text: 'Footprints, heights and floor plans give the building its context.' },
    { n: '04', name: 'Route', text: 'Stairs, exits and closures become candidate paths. Hazards weight them.' },
    { n: '05', name: 'Guide', text: 'The mask speaks the next instruction. Responders get the same record.' },
    { n: '06', name: 'Review', text: 'Every drill updates the building record.' },
  ],
  facts: [
    { value: '1,525', label: 'building footprints mapped in Futian', note: 'Public footprints and heights, with floor-level venue plans' },
    { value: '3F → 1F', label: 'a route recomputed as smoke spreads', note: 'Shenzhen Convention & Exhibition Center simulation: 3F west, out by Gate 7' },
  ],
  quote: '“Walk 10 metres, then turn right. Take the east stairs down to Level 1.”',
  quoteNote: 'Browser speech demo. Azure Neural TTS is planned for the mask.',
  floors: ['3F', '2F', '1F'],
  gate: 'Gate 7',
}

/** Section 6 — what we tested. */
export const evidenceCopy = {
  eyebrow: '05 — Evidence',
  title: 'What we tested',
  lead: 'Software results. They establish software behaviour, not sensing accuracy or protection.',
  rows: [
    { value: '514', unit: 'runs', label: 'software test runs', note: 'Team tally across development' },
    { value: '124', unit: 'checks', label: 'passed in the five-mask suite', note: 'Smoke rerouting, voice cues and checkpoint arrival' },
    { value: '210', unit: 'pairs', label: 'CAD part-pair checks, zero clashes', note: 'The 6S assembly' },
    { value: '1,400', unit: 'floors', label: 'modelled storey estimates', note: 'For the cloud map; research output' },
  ],
  note: '49 passing tests from the offline telemetry simulator, v1.2.0, reviewed independently. Signed messages use HMAC; replay protection is restart-safe.',
}

/** Section 7 — the price. */
export const priceCopy = {
  eyebrow: '06 — Price',
  title: '¥299',
  lead: 'One mask, replaceable filters, rechargeable electronics — and the cloud service it funds.',
  compare: [
    {
      name: 'Conventional hood',
      price: '¥67',
      lines: ['About 3 years sealed shelf life', 'Replace the whole unit at expiry', 'No sensing, no route'],
    },
    {
      name: 'SafeSix 6S',
      price: '¥299',
      lines: ['Target retail', '¥108.40 estimated build cost', '¥190.60 before tooling, certification, sales, warranty and cloud'],
    },
  ],
  households: {
    title: 'Households in China — 514.65 million',
    note: 'Illustrative adoption, one mask per household',
    rows: [
      { share: '0.01%', masks: '51,465', value: '¥15.39M' },
      { share: '0.1%', masks: '514,650', value: '¥153.88M' },
      { share: '1.0%', masks: '5,146,500', value: '¥1.54B' },
    ],
  },
  buyers: [
    { name: 'Schools', text: 'Staff stock and student drills' },
    { name: 'Malls', text: 'Tenant drills and staff stock' },
    { name: 'Convention centres', text: 'Steward coverage by hall' },
    { name: 'Hospitals', text: 'Ward evacuation preparedness' },
  ],
  flow: 'Choose quantities → buy masks → enrol the site → run a drill',
}

/** Section 8 — the team and what is next. */
export const teamCopy = {
  eyebrow: '07 — Team',
  title: 'SafeSix',
  people: [
    { name: 'Andy Sun', role: 'CEO', area: 'Strategy & cloud' },
    { name: 'David Cao', role: 'CTO', area: 'Hardware & sensing' },
    { name: 'Kevin Liu', role: 'CPO', area: 'Product & website' },
    { name: 'Ray Chen', role: 'CMO', area: 'Market & outreach' },
    { name: 'Lancy Lai', role: 'CFO', area: 'Finance & pricing' },
  ],
  facts: [
    { label: 'Filing', value: 'CNIPA 202522476454.2', note: 'Mask structure, 2025' },
    { label: 'Novelty search', value: 'No identical approach', note: 'Domestic search' },
    { label: 'Outreach', value: '80,000 students', note: 'Luohu District Maker Festival' },
  ],
  next: 'Next milestone — supervised site pilots in Shenzhen.',
  sign: 'SafeSix · CONRAD CHALLENGE CHINA',
}
