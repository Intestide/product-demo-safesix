/**
 * Showcase state — section 3's scroll and its expansion stages.
 *
 * The section is read in two moves, and both are explicit:
 *
 *  1. **Scroll** runs the whole explosion (see `studioModel.js`): the mask turns
 *     to face the reader, the two cartridges leave their cheek seats, the frame
 *     opens, the internals climb out, and the three tiers settle into the
 *     hamburger. Every phase below is one of those moves, as a ramp of page
 *     progress — so scrolling back up assembles the mask again.
 *  2. **A click** opens one system's own layers, inside the tier it sits in.
 *     It is an interaction, so it is eased in the 3D loop rather than derived
 *     from scroll.
 *
 * Nothing else moves: the pose at a given scroll position is the same whether
 * the reader arrived from above or below.
 */
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)

/** Perlin smootherstep: zero slope *and* zero curvature at both ends. */
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10)

const ramp = (value, start, end) => ease(clamp01((value - start) / (end - start)))

/** The drawing sheet is pulled out from under the model — the transition from
 *  section 2. */
export const LIFT_END = 0.08

/* The explosion, in the order it happens.
 *
 * The turn finishes before anything separates: a mask that is still turning
 * while its parts leave cannot be read, because the whole diagram is moving
 * sideways at the same time as it opens. The cartridges then leave *sideways
 * and alone* — the frame only starts to open a beat later, so the two solids
 * never travel through each other, and the socket is empty before the shell
 * moves forward past it. */
export const TURN_START = 0.1
export const TURN_END = 0.32

/** Each cartridge slides out of its socket, perpendicular to the cheek plane. */
export const OUTWARD_START = 0.32
export const OUTWARD_END = 0.46

/** The frame opens behind them: shell forward, back plate backward. */
export const OPEN_START = 0.38
export const OPEN_END = 0.58

/** The internals climb out of the open cavity, clear of the frame's handle. */
export const RISE_START = 0.6
export const RISE_END = 0.8

/** The cartridges drop into the bottom row — the move that turns three
 *  separated systems into a stack the eye reads top to bottom. */
export const DROP_START = 0.64
export const DROP_END = 0.84

/** … and the frame shuts behind them, leaving a hairline seam. */
export const SHUT_START = 0.78
export const SHUT_END = 0.92

export const showcaseState = {
  /** Page progress through the section, 0 → 1. */
  progress: 0,
  /** 0..1 while the chapter sheet is still covering the stage. */
  lift: 0,
  /** 0..1 of the whole explosion — drives the stage's affordance, nothing in
   *  the 3D scene. */
  groups: 0,
  /** The explosion, one number per move. `studioModel.js` consumes this object
   *  directly, so the names here are the names in the clump table. */
  phase: { open: 0, outward: 0, rise: 0, drop: 0, shut: 0 },
  /** The mask's own turn, 0 (three-quarter) → 1 (facing the reader). */
  turn: 0,
  /** The system under the pointer (an id), or null. Written by the 3D loop. */
  hover: null,
  /** The part under the pointer (a part id), or null. Written by the 3D loop;
   *  the section latches it into the panel. */
  hoverPart: null,
  /** The part that is activated — lit, fanned out with its system, and the
   *  record on the table. Latched by the section, not by the pointer. */
  activePart: null,
  /** The system whose own layers are open, or null. */
  selected: null,
  /** Set by a click when no hover exists (a tap): one pick at the pointer. */
  pickRequest: false,
}

// Dev handle: lets the pose and the picked group be inspected from the console.
if (import.meta.env.DEV) window.__showcaseState = showcaseState

/** Write every value section 3 draws from for one page progress. */
export function applyShowcaseProgress(progress) {
  const p = clamp01(progress)
  showcaseState.progress = p
  showcaseState.lift = ramp(p, 0, LIFT_END)
  showcaseState.turn = ramp(p, TURN_START, TURN_END)
  showcaseState.groups = ramp(p, OUTWARD_START, DROP_END)
  showcaseState.phase.open = ramp(p, OPEN_START, OPEN_END)
  showcaseState.phase.outward = ramp(p, OUTWARD_START, OUTWARD_END)
  showcaseState.phase.rise = ramp(p, RISE_START, RISE_END)
  showcaseState.phase.drop = ramp(p, DROP_START, DROP_END)
  showcaseState.phase.shut = ramp(p, SHUT_START, SHUT_END)
}

/**
 * Pointer position over the showcase stage, in NDC (-1..1). Written by the
 * stage's own listeners, read by the 3D loop for picking — never React state,
 * because it changes every time the mouse moves.
 */
export const showcasePointer = { x: -2, y: -2, inside: false }
