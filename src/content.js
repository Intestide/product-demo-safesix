/**
 * Copy for the two built sections.
 *
 * Section 2's type is 3D (`src/three/IsoText.jsx`): `size` is the cap height in
 * world units, `depth` the extrusion, `y` the line's baseline in the type
 * group. Nothing in the 3D code depends on the strings, only on how many lines
 * there are.
 *
 * Section 2's evidence block is DOM (`.evidence`), because it is numbers a
 * reader might want to select or zoom, and because at 11 px a canvas would be
 * a blur. Sources and their status live in `docs/CONTENT.md`; nothing marked
 * `[X]` there appears here, and no performance claim is made on any cell.
 *
 * Section 3's part records are not here: they come from the model pack, in
 * `src/lib/teardown.js`. What lives here is the section's own copy — the
 * chapter card, the title, the count and the one affordance.
 */

/** Section 2 — the white room. Approved copy. */
export const roomCopy = {
  eyebrow: 'Problem — 01',
  lines: [
    // `top` is the cap top and `size` the cap height, both as fractions of the
    // stage height — see docs/LAYOUTS.md. The block has to end above the
    // evidence at 36 %.
    { text: 'SMOKE', top: 0.08, size: 0.082 },
    { text: 'KILLS', top: 0.185, size: 0.082 },
    { text: 'IN 8 SECONDS', top: 0.285, size: 0.029 },
  ],
  /**
   * The evidence sheet: four figures, a race and the sources. `value` is a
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
        label: 'to don a traditional mask',
        note: 'The equipment most homes and schools stock.',
      },
      {
        id: 'smoke',
        value: 53.2,
        decimals: 1,
        unit: '%',
        label: 'of fire deaths are smoke inhalation',
        note: 'The fire is not usually what kills.',
      },
      {
        id: 'home',
        value: 77.5,
        decimals: 1,
        unit: '%',
        label: 'of fire deaths happen at home',
        note: 'Which is where a mask is not worn.',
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
      'CTIF, China MEM. Donning time and unconsciousness: team figures, not third-party measurements.',
  },
}

/** Section 3 — the mask, apart. */
export const showcaseCopy = {
  eyebrow: 'How it works — 02',
  title: 'The mask, apart',
  lead: 'Three systems, one six-second mask.',
  /** Shown in the chapter card that carries section 2 into section 3. */
  chapter: {
    index: '02',
    title: 'Teardown',
    note: 'The mask, three systems at a time',
  },
  /** The figure caption on the drawing sheet, and the stage's affordance. */
  figure: 'Fig. 02 — exploded assembly · 1:1',
  hint: 'Hover a part to open it — click empty space to close',
  /**
   * One record per major group. `body` is the explanation shown in the panel;
   * it is written from `docs/CONTENT.md` and the model pack's own notes, and it
   * may not claim more than either does.
   */
  groups: {
    body: {
      index: '01',
      label: 'Mask body',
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
        'Two cartridges, each a stack of eight parts: perforated intake grille, nonwoven prefilter, activated-carbon media, backing scrim, rear retainer, seat gasket, rim and housing. The cartridge lifts out for replacement, and the expiry reminder lives in the electronics rather than on the part. Filtration performance and service life are not stated anywhere on this site — no qualified-lab data exists — so the stack is shown and nothing is claimed for what it removes.',
    },
    electronics: {
      index: '03',
      label: 'Sensing and alerts',
      parts: '16 parts — main board, radio, three sensors, power, charging, lights, audio',
      evidence: 'ESP32 DevKitC reference: sourced CAD (CC0) · sensors: vendor-referenced · remainder: illustrative',
      body:
        'An ESP32 DevKitC with a WROOM radio module, an ENS160 air-quality sensor, an AHT21 for temperature and humidity and a MAX30105 optical sensor, on a sensor daughterboard beside the power board and a 1,000 mAh pack that charges by coil. A headlamp, a locator and WS2812B warning lights answer the alarm. Firmware configures all of it and 49 independently reviewed software tests pass — that establishes software behaviour, not sensing accuracy in smoke.',
    },
  },
}

/**
 * Section 4 — the threshold.
 *
 * PLACEHOLDER. Every string below is a slot, not copy: the numbers, labels and
 * sentences are the research team's to write. They were kept short and evenly
 * sized so the layout can be judged with the real thing in mind — replace the
 * strings, keep the shape (three title lines, one lead, three figures).
 */
export const thresholdCopy = {
  eyebrow: 'Section 04 — Threshold',
  lines: ['The air', 'has to go', 'somewhere.'],
  lead: 'Copy pending — the research team supplies this paragraph.',
  slots: [
    { id: 'a', label: 'Figure A', value: '—', note: 'Copy pending' },
    { id: 'b', label: 'Figure B', value: '—', note: 'Copy pending' },
    { id: 'c', label: 'Figure C', value: '—', note: 'Copy pending' },
  ],
}
