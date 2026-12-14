/**
 * Mutable cross-layer state.
 *
 * Written by DOM events and the scroll director, read inside
 * requestAnimationFrame loops (R3F, WebGL). Kept outside React so a 60fps
 * pointer or scroll stream never triggers a re-render — only discrete state
 * (e.g. "the hero is off screen") belongs in component state.
 */
export const viewState = {
  /** Page progress through the whole two-act section, 0 → 1. */
  page: 0,
  /** Pointer position in NDC (-1..1), for raycasting without stealing events. */
  pointerX: 0,
  pointerY: 0,
  /** True while the pointer is over the product mesh. */
  hoverProduct: false,
  /**
   * How far the mask has come down into frame, 0..1 — the entrance. It is
   * ordinary page progress now: the mask waits above the top edge, the first
   * notch of the page brings it down, and it keeps travelling down again on the
   * way out. No lock, no gesture of its own.
   */
  intro: 0,
  /**
   * The paper sweeping up over the hero, 0 (dark stage) → 1 (the room is the
   * background). This is the whole transition: no white wash, no crossfade.
   */
  sweep: 0,
  /**
   * The studio camera, 1 (pushed in on the burning block) → 0 (wide).
   * It is the reason the transition reads as one camera move instead of two
   * pictures changing places.
   */
  zoom: 1,
  /** Fire and smoke arrival, lags the sweep slightly. */
  roomReveal: 0,
  /** Room content reveal, drives the isometric type, the evidence and the fire. */
  roomContent: 0,
  /**
   * The plotter head, 0..1 — a hairline that travels down the evidence column
   * once it has arrived, lighting each block as it passes. It is the second
   * half of the section: the street on the left holds still while the right is
   * read from top to bottom.
   */
  scan: 0,
  /** The smoke being taken out by the mask, 0..1. */
  drain: 0,
  /** The mask itself leaving the frame, downward and back, 0..1. */
  heroExit: 0,
}

/* The section is one sticky stage with two acts. These are cut points in the
   *page* progress — the sprung progress the scroll director emits, not raw
   scrollY; everything downstream reads the derived values above.

   The choreography, in order, and why it is in this order:

   1. the mask is pulled down and back out of frame (it is "taken back under"
      the page), taking the smoke with it — 0.03 → 0.24;
   2. the paper rises from the bottom edge of the frame to meet it — 0.00 →
      0.42. The leading edge is soft and lit, so the frame is never a flat
      colour: at every instant there is dark stage above the edge and finished
      studio below it;
   3. the studio camera, which is already pushed in on the burning block at the
      moment the paper arrives, pulls back to the full composition — 0.10 →
      0.54. The zoom is what carries the eye from "one building, burning" to
      "the room the argument happens in";
   4. the copy arrives on the finished stage — 0.30 → 0.62, and then a plotter
      head runs down the evidence column — 0.62 → 0.97 — lighting each block as
      it passes, while the street and the type on the left hold still.

   Before any of it, the mask comes down from above the frame: 0 → 0.18 it is
   pulled into place with a slow ease, a small zoom and a turn, and from 0.2 it
   continues down and out of frame until the paper takes the stage.

   Every value is a pure function of page progress, so scrolling back up
   unwinds the same choreography in reverse. */

/** The mask's entrance: it waits above the top edge at 0 and is in place at the
 *  end. A little over a sixth of the travel, eased by the quintic below — slow
 *  out, slow in, no gear change. */
export const INTRO_START = 0
export const INTRO_END = 0.18
/** Then it keeps going: the same downward pull, continued, so the entrance and
 *  the exit read as one gesture with one direction. */
export const EXIT_START = 0.2
export const EXIT_END = 0.42
/** The smoke it takes with it. Slower than the mask, so the frame the paper
 *  rises over is still smoke and not a black stage. */
export const DRAIN_START = 0.06
export const DRAIN_END = 0.54
/** The paper's leading edge: bottom of the frame (0) to past the top (1). */
export const SWEEP_START = 0.1
export const SWEEP_END = 0.48
/** The studio camera: pushed in on the block, then back to the wide shot. */
export const ZOOM_START = 0.12
export const ZOOM_END = 0.46
/** Fire and smoke arrive a beat behind the paper's edge, so they are lit. */
export const REVEAL_START = 0.04
export const REVEAL_END = 0.44
/** Copy, evidence, type: it starts while the paper's edge is still travelling,
 *  so the frame the reader can park on is never a blank sheet. */
export const CONTENT_START = 0.3
export const CONTENT_END = 0.62
/** The plotter head's travel: after the column has arrived, so a figure is
 *  never being measured while it is still counting up. */
export const SCAN_START = 0.62
export const SCAN_END = 0.97
/** Progress at which the page stops being the hero (cursor, classes). */
export const HERO_END = 0.34

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)

/**
 * Ease between two page-progress cut points.
 *
 * Quinterp — Ken Perlin's smootherstep — not the cubic smoothstep. Both start
 * and end at zero slope, but the cubic starts and ends with a non-zero *second*
 * derivative, which is a visible rate-of-change step the moment a ramp engages
 * or hands over to the next one: the frame accelerates out of nothing. With the
 * quintic the velocity and the acceleration are both continuous, so a ramp can
 * begin, hold and hand over without any frame where the motion changes gear.
 */
export function ramp(value, start, end) {
  const t = clamp01((value - start) / (end - start))
  return t * t * t * (t * (t * 6 - 15) + 10)
}

/** Scroll progress → smoke drain ramp (0..1). */
export function drainFromScroll(progress) {
  return ramp(progress, DRAIN_START, DRAIN_END)
}

/** Scroll progress → the mask's exit ramp (0..1). */
export function exitFromScroll(progress) {
  return ramp(progress, EXIT_START, EXIT_END)
}

/** Scroll progress → the paper's leading edge, 0 (below frame) → 1 (past top). */
export function sweepFromScroll(progress) {
  return ramp(progress, SWEEP_START, SWEEP_END)
}

/**
 * Write every derived value for a page progress. One call site (App's
 * scroll callback) so the ramps can never disagree.
 */
export function applyScrollProgress(progress) {
  const p = clamp01(progress)
  viewState.page = p
  viewState.sweep = sweepFromScroll(p)
  viewState.zoom = 1 - ramp(p, ZOOM_START, ZOOM_END)
  viewState.roomReveal = ramp(p, REVEAL_START, REVEAL_END)
  viewState.roomContent = ramp(p, CONTENT_START, CONTENT_END)
  viewState.scan = ramp(p, SCAN_START, SCAN_END)
  viewState.drain = drainFromScroll(p)
  viewState.intro = ramp(p, INTRO_START, INTRO_END)
  viewState.heroExit = exitFromScroll(p)
}

/* Room shader clock -------------------------------------------------------
   Shared uniform objects for the room's fire and smoke. Module scope, not
   component state: R3F clones a material's `uniforms` prop, so the materials
   pull these values in their own frame callbacks rather than holding the
   objects — and one write per frame still reaches all of them. */
export const roomClock = {
  time: { value: 0 },
  /** 0..1 as the room crossfades in — the smoke waits for it. */
  reveal: { value: 0 },
  /** 0..1, lags `reveal` slightly so the fire swells after the room arrives. */
  intensity: { value: 0 },
}

// Dev handle: lets the live uniform state be inspected from the console.
if (import.meta.env.DEV) window.__clock = roomClock
