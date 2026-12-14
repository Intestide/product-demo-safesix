/**
 * Section 4 — the threshold.
 *
 * A chamber full of air moving the wrong way: turbulent, unreadable, going
 * everywhere. Scroll does one thing to it — it *aligns* it — until the flow is a
 * single laminar stream through a filter plane, and everything that is not
 * clean has been peeled off at the surface.
 *
 * Three ramps, all pure functions of scroll, so the reader can park anywhere and
 * the chamber holds that frame:
 *
 *   align  — turbulence damping: the field stops swirling and starts running
 *            straight. The scene's only motion vocabulary, used on everything.
 *   gather — the plane's presence: it fades in, the dirty stream peels away from
 *            it, and the clean stream brightens as it passes through.
 *   settle — the type arrives on a finished frame.
 *
 * Nothing here is content. The numbers and words are the research team's; this
 * module is the choreography they hang it on.
 */
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10)
const ramp = (value, start, end) => ease(clamp01((value - start) / (end - start)))

export const ALIGN_START = 0.04
export const ALIGN_END = 0.58
export const GATHER_START = 0.3
export const GATHER_END = 0.78
export const COPY_START = 0.62
export const COPY_END = 0.86

/** Read by the scene every frame; written once per scroll. */
export const flowState = {
  progress: 0,
  align: 0,
  gather: 0,
  copy: 0,
}

export function applyFlowProgress(progress) {
  const p = clamp01(progress)
  flowState.progress = p
  flowState.align = ramp(p, ALIGN_START, ALIGN_END)
  flowState.gather = ramp(p, GATHER_START, GATHER_END)
  flowState.copy = ramp(p, COPY_START, COPY_END)
}
