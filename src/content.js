/**
 * Copy for the page.
 *
 * Written from the team's deck (SafeSix_Conrad_Technology_and_AI.pptx) and the
 * evidence ledger in docs/CONTENT.md. Claim rules: docs/PLAN.md §4.
 *
 * The tone is the team talking about their own work: short sentences, plain
 * words, no dashes, nothing said twice.
 *
 * Section 3's component records are not here — they come from the model pack,
 * in `src/lib/teardown.js`.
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
  evidence: {
    eyebrow: '01 / The evidence',
    lede: 'A mask only helps if it is on before the smoke gets there.',
    stats: [
      {
        id: 'unconscious',
        value: 8,
        decimals: 0,
        unit: 's',
        label: 'to unconsciousness',
        note: 'Smoke knocks you out in about eight seconds.',
      },
      {
        id: 'don',
        value: 60,
        decimals: 0,
        unit: 's+',
        label: 'to pull on a normal escape hood',
        note: 'The kind most homes and schools keep in a cupboard.',
      },
      {
        id: 'wangfuk',
        value: 168,
        decimals: 0,
        unit: '',
        label: 'lives lost at Wang Fuk Court',
        note: 'Tai Po, Hong Kong, 26 November 2025. In all eight blocks the alarms stayed off, smoke came up the stairwells and debris blocked the exits.',
      },
      {
        id: 'survey',
        value: 52,
        decimals: 0,
        unit: '%',
        label: 'have no fire equipment at home',
        note: 'No extinguisher, no mask, nothing. From the survey we ran ourselves.',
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
      'Donning and unconsciousness: team figures. Wang Fuk Court: Hong Kong fire briefing, November 2025. Survey: our own questionnaire.',
  },
}

/** Section 3 — the mask, apart. */
export const showcaseCopy = {
  eyebrow: '02 — Components',
  title: 'Components',
  lead: 'Three systems go into the six-second mask.',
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
        'The shell is the original BSS part. The face seal, breathing liner and inner gasket are silicone, so the mask rests against the face instead of clamping onto it. The handle and its grip are the whole donning mechanism: one hand pulls the enclosure back over the head until the seal closes. That single pull is where the six seconds come from. We claim no heat, flame or protection rating for any of it.',
    },
    filtration: {
      index: '02',
      label: 'Filtration',
      parts: '16 parts — two removable cartridges, eight layers each',
      evidence: 'Housing, rim and grille: original BSS CAD · media layers: illustrative reconstruction',
      body:
        'Two cartridges, each a stack of eight parts: perforated intake grille, nonwoven prefilter, activated-carbon media, backing scrim, rear retainer, seat gasket, rim and housing. The cartridge lifts out when it needs replacing. We have no qualified-lab data on what the media removes or how long it lasts, so the site puts no number on it.',
    },
    electronics: {
      index: '03',
      label: 'Sensing and alerts',
      parts: '15 parts — main board, radio, three sensors, power, charging, audio',
      evidence: 'ESP32 DevKitC reference: sourced CAD (CC0) · sensors: vendor-referenced · remainder: illustrative',
      body:
        'An ESP32 DevKitC with a WROOM radio module, an ENS160 air-quality sensor, an AHT21 for temperature and humidity and a MAX30105 optical sensor. They sit on a sensor daughterboard next to the power board and a 1,000 mAh pack that charges by coil. A headlamp and a laser locator are on the front. The board timestamps every reading and signs it before sending, and that signed reading is what the cloud receives.',
    },
  },
}

/** Section 4 — the threshold: a chamber of air that straightens. */
export const thresholdCopy = {
  eyebrow: '03 — Sensing',
  lines: ['It reads', 'the air', 'around you.'],
  lead:
    'An ENS160 reads the gases and a MAX30105 counts particles. Temperature and humidity keep the gas reading honest.',
  slots: [
    { id: 'ens160', label: 'ENS160', value: 'VOC', note: 'Rises above the room baseline' },
    { id: 'max30105', label: 'MAX30105', value: '18-bit', note: 'Measures the light that particles scatter back' },
    { id: 'nist', label: 'NIST replay', value: '6 / 6', note: 'Fire trials crossed the threshold. 11 of 12 cooking trials stayed below it.' },
  ],
}

/** Section 5 — the cloud. */
export const cloudCopy = {
  eyebrow: '04 — The cloud',
  title: 'Firemask Cloud',
  lead: 'A reading comes in, the cloud finds where it is, and works out a way out.',
  steps: [
    { n: '01', name: 'Report', text: 'The mask or a fixed collector sends its ID, the time and the sensor readings.' },
    { n: '02', name: 'Floor', text: 'How high the mask is, plus a reference reading, narrows it to one floor.' },
    { n: '03', name: 'Building', text: 'Footprints, heights and floor plans tell the cloud what the building looks like.' },
    { n: '04', name: 'Route', text: 'Stairs, exits and closed doors become candidate paths. Smoke and heat decide which one still works.' },
    { n: '05', name: 'Guide', text: 'The mask reads the next instruction out loud. Responders see the same record.' },
    { n: '06', name: 'Review', text: 'Every drill feeds back into the building record.' },
  ],
  facts: [
    { value: '1,525', label: 'building footprints mapped in Futian', note: 'Public footprints and heights, plus floor-level venue plans' },
    { value: '3F → 1F', label: 'a route recomputed as smoke spreads', note: 'Simulated on the Shenzhen Convention & Exhibition Center: smoke on 3F west, out by Gate 7' },
  ],
  quote: '"Walk 10 metres, then turn right. Take the east stairs down to Level 1."',
  quoteNote: 'Browser speech demo. Azure Neural TTS is planned for the mask.',
  floors: ['3F', '2F', '1F'],
  gate: 'Gate 7',
}

/** Section 6 — what we tested. */
export const evidenceCopy = {
  eyebrow: '05 — Evidence',
  title: 'What we tested',
  lead: 'These are software results. They say nothing yet about how the sensors behave in a real fire.',
  rows: [
    { value: '514', unit: 'runs', label: 'software test runs', note: 'Counted across the whole build' },
    { value: '124', unit: 'checks', label: 'passed by the five-mask suite', note: 'Rerouting around smoke, voice cues, reaching the checkpoint' },
    { value: '210', unit: 'pairs', label: 'CAD part-pair checks, zero clashes', note: 'Every part in the 6S assembly against every other' },
    { value: '1,400', unit: 'floors', label: 'modelled storey estimates', note: 'What the cloud map is built from' },
  ],
  note: 'The offline telemetry simulator (v1.2.0) passes 49 tests, reviewed independently. Messages are signed with HMAC, and replay protection survives a restart.',
}

/** Section 7 — the price. */
export const priceCopy = {
  eyebrow: '06 — Price',
  title: '¥299',
  lead: 'One mask, filters you replace, electronics you recharge. Part of the price pays for the cloud service.',
  compare: [
    {
      name: 'Conventional hood',
      price: '¥67',
      lines: ['About three years in the sealed pack', 'At expiry you throw the whole thing away', 'No sensors, no route'],
    },
    {
      name: 'SafeSix 6S',
      price: '¥299',
      lines: ['Target retail price', 'About ¥108.40 to build', 'Leaves ¥190.60 before tooling, certification, sales, warranty and the cloud'],
    },
  ],
  households: {
    title: 'Households in China: 514.65 million',
    note: 'If one home in a thousand buys a mask. Illustrative only.',
    rows: [
      { share: '0.01%', masks: '51,465', value: '¥15.39M' },
      { share: '0.1%', masks: '514,650', value: '¥153.88M' },
      { share: '1.0%', masks: '5,146,500', value: '¥1.54B' },
    ],
  },
  buyers: [
    { name: 'Schools', text: 'Masks for staff, and enough for a drill' },
    { name: 'Malls', text: 'Staff cover and tenant drills' },
    { name: 'Convention centres', text: 'Stewards on every hall' },
    { name: 'Hospitals', text: 'Wards that have to empty fast' },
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
    { label: 'Filing', value: 'CNIPA 202522476454.2', note: 'Mask structure, filed 2025' },
    { label: 'Novelty search', value: 'No identical approach', note: 'Domestic search' },
    { label: 'Outreach', value: '80,000 students', note: 'Luohu District Maker Festival' },
  ],
  next: 'Next: supervised site pilots in Shenzhen.',
  sign: 'SafeSix · CONRAD CHALLENGE CHINA',
}
