/**
 * Scroll director — the page's scroll, and nothing else.
 *
 * The page scrolls natively. There is no smooth-scroll library, no wheel
 * interception, no snap, and no tween that takes the page anywhere the reader
 * did not scroll it to: the browser owns the scroll offset, the compositor
 * scrolls it, and `position: sticky`, the scrollbar and the keyboard all behave
 * exactly as on a plain document.
 *
 * What *is* smoothed is the number the scenes are drawn from. Native scroll
 * arrives in notches — a wheel detent, a trackpad flick — and every notch would
 * otherwise teleport the 3D scene. So the raw scroll progress is fed through a
 * critically damped spring and that one value drives everything: the room's
 * sweep, the mask's exit, the camera, the copy.
 *
 * Why a spring and not an exponential filter:
 *
 *  - `value += (target - value) * k` has zero velocity the instant a scroll
 *    lands, then starts moving at full speed on the very next frame. That step
 *    in velocity is what a reader feels as a jerk — the scene snaps awake and
 *    coasts. A second-order system carries velocity across the input, so every
 *    notch begins from rest and ends at rest.
 *  - Critically damped (ζ = 1) means no overshoot: it never sails past the
 *    scroll position and comes back, which at this scale reads as the page
 *    disagreeing with the wheel.
 *  - Integration is semi-implicit and sub-stepped against the real frame delta,
 *    so 60 Hz and 144 Hz settle the same way and a stalled tab does not lurch
 *    on return.
 *
 * Two rules keep it cheap: geometry is measured on resize and by a
 * ResizeObserver, never read back from the layout inside the loop; and the loop
 * runs only while the spring is still moving, then stops.
 */

/** Natural frequency, rad/s — about a third of a second to settle. */
const OMEGA = 13
/** Snap distance / velocity under which the value is settled and the loop stops. */
const SETTLE = 0.00035
const SETTLE_V = 0.0015
/** Longest frame delta integrated, and the largest integration step. */
const MAX_DT = 0.064
const STEP = 1 / 120

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)

export class ScrollDirector {
  constructor({ section, onProgress }) {
    this.section = section
    this.onProgress = onProgress ?? (() => {})
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

    /* Cached geometry: `top` and `travel` of the sticky section. */
    this.top = 0
    this.travel = 1
    /* Where the page is, where the scenes are, and how fast they are getting
       there. `value` is the published progress. */
    this.target = 0
    this.value = 0
    this.velocity = 0
    this.lastEmitted = -1
    this.raf = 0
    this.last = 0

    this.measure()
    this.target = this.read()
    this.value = this.target

    // A scroll is the only thing that can move the value, so it is the only
    // thing that has to start the loop.
    this.onScroll = () => this.wake()
    this.onResize = () => {
      this.measure()
      this.target = this.read()
      this.wake()
    }

    window.addEventListener('scroll', this.onScroll, { passive: true })
    window.addEventListener('resize', this.onResize)

    // Catches what a `resize` event misses: the mobile URL bar changing what
    // `svh` resolves to, a zoom, a font swap changing the document height.
    this.observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(this.onResize)
    this.observer?.observe(section)
  }

  /* Geometry ------------------------------------------------------------- */

  /** The one place layout is read. Never called from the frame loop. */
  measure() {
    this.top = this.section.offsetTop
    this.travel = Math.max(1, this.section.offsetHeight - window.innerHeight)
  }

  /** Raw page progress through the section's travel, 0 → 1. */
  read() {
    return clamp01((window.scrollY - this.top) / this.travel)
  }

  /** The value the scenes draw from — sprung, not the raw scroll position. */
  get progress() {
    return this.value
  }

  /* Frame loop ----------------------------------------------------------- */

  wake() {
    if (this.raf) return
    // Seeding `last` with the current time makes the first frame after an idle
    // gap integrate a delta of ~0 instead of the whole gap.
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }

  tick = (now) => {
    this.raf = 0

    const dt = Math.min(Math.max((now - this.last) / 1000, 0), MAX_DT)
    this.last = now
    this.target = this.read()

    if (this.reduced.matches) {
      // Respecting the preference means not inventing motion: the page
      // position is the progress, stopping is instant, no spring runs.
      this.value = this.target
      this.velocity = 0
    } else {
      /* Semi-implicit Euler, sub-stepped. `a = ω²(target − x) − 2ζω·v` with
         ζ = 1 is the critically damped spring; the explicit form is only
         stable while ω·dt is small, hence the fixed sub-step. */
      const w = OMEGA
      let remaining = dt
      while (remaining > 1e-6) {
        const h = Math.min(remaining, STEP)
        const accel = w * w * (this.target - this.value) - 2 * w * this.velocity
        this.velocity += accel * h
        this.value += this.velocity * h
        remaining -= h
      }
      // The spring cannot leave the section's travel, whatever the maths says.
      if (this.value < 0) {
        this.value = 0
        this.velocity = 0
      } else if (this.value > 1) {
        this.value = 1
        this.velocity = 0
      }
    }

    const settled =
      Math.abs(this.target - this.value) < SETTLE && Math.abs(this.velocity) < SETTLE_V
    if (settled) {
      this.value = this.target
      this.velocity = 0
    }
    if (this.value !== this.lastEmitted) {
      this.lastEmitted = this.value
      this.onProgress(this.value)
    }
    if (!settled) this.raf = requestAnimationFrame(this.tick)
  }

  destroy() {
    window.removeEventListener('scroll', this.onScroll)
    window.removeEventListener('resize', this.onResize)
    this.observer?.disconnect()
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
  }
}
