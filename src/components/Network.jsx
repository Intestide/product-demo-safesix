import { useCallback, useRef } from 'react'
import Sheet from '@/components/Sheet.jsx'
import { cloudCopy } from '@/content'

/**
 * Section 05 — Firemask Cloud, the pinned one.
 *
 * The instrument: a route that draws itself down three floors as the reader
 * scrolls, with the six steps of the loop lighting in the same order. Scroll
 * progress `p` (0..1 over the section's three screens) drives everything:
 *
 *   p 0.06 → 0.66   the route is drawn 0 → 1 and a marker walks its length
 *   p 0.055 + i·0.1  step i turns on
 *   p 0.66+          the marker has reached the gate; the spoken line arrives
 *
 * The step thresholds sit inside the draw window on purpose: the step that
 * names the floor lights up while the marker is passing that floor.
 */

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)

const DRAW_START = 0.06
const DRAW_SPAN = 0.6
const STEP_START = 0.055
const STEP_STEP = 0.1

/* The route, in the schematic's own units: 3F → 2F → 1F → Gate 7. */
const ROUTE = 'M 84 40 H 168 V 140 H 252 V 240 H 372'
const FLOORS = [40, 140, 240]

export default function Network() {
  const pathRef = useRef(null)
  const travellerRef = useRef(null)
  const figureRef = useRef(null)
  const stepRefs = useRef([])
  const lengthRef = useRef(0)

  const handleProgress = useCallback((p) => {
    const path = pathRef.current
    const dot = travellerRef.current
    if (!path || !dot) return

    const draw = clamp01((p - DRAW_START) / DRAW_SPAN)
    if (!lengthRef.current) lengthRef.current = path.getTotalLength()
    const point = path.getPointAtLength(draw * lengthRef.current)
    dot.setAttribute('transform', `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`)

    if (figureRef.current) {
      figureRef.current.style.setProperty('--draw', draw.toFixed(4))
      figureRef.current.classList.toggle('is-arrived', draw > 0.995)
    }
    stepRefs.current.forEach((el, i) => {
      if (el) el.classList.toggle('is-on', p >= STEP_START + i * STEP_STEP)
    })
  }, [])

  return (
    <Sheet
      id="cloud"
      variant="paper"
      size={3}
      onProgress={handleProgress}
      eyebrow={cloudCopy.eyebrow}
      title={cloudCopy.title}
      lead={cloudCopy.lead}
    >
      <div className="cloud">
        <ol className="cloud__steps">
          {cloudCopy.steps.map((step, i) => (
            <li key={step.n} className="cloud__step" ref={(el) => (stepRefs.current[i] = el)}>
              <span className="cloud__n">{step.n}</span>
              <span className="cloud__name">{step.name}</span>
              <span className="cloud__text">{step.text}</span>
            </li>
          ))}
        </ol>

        <figure className="cloud__figure" ref={figureRef}>
          <svg className="cloud__svg" viewBox="0 0 420 300" role="img" aria-label="A route descending three floors to Gate 7">
            {cloudCopy.floors.map((label, i) => (
              <g key={label}>
                <line className="cloud__floor" x1="20" y1={FLOORS[i]} x2="400" y2={FLOORS[i]} />
                <text className="cloud__floor-label" x="20" y={FLOORS[i] - 10}>
                  {label}
                </text>
              </g>
            ))}

            {/* stair flights between 3F/2F and 2F/1F — a thin ladder each */}
            {[168, 252].map((x, k) => (
              <g key={x} className="cloud__stairs">
                <line x1={x - 9} y1={FLOORS[k]} x2={x - 9} y2={FLOORS[k + 1]} />
                <line x1={x + 9} y1={FLOORS[k]} x2={x + 9} y2={FLOORS[k + 1]} />
                {Array.from({ length: 6 }, (_, r) => (
                  <line
                    key={r}
                    x1={x - 9}
                    x2={x + 9}
                    y1={FLOORS[k] + (r + 1) * ((FLOORS[k + 1] - FLOORS[k]) / 7)}
                    y2={FLOORS[k] + (r + 1) * ((FLOORS[k + 1] - FLOORS[k]) / 7)}
                  />
                ))}
              </g>
            ))}

            <path ref={pathRef} className="cloud__route" d={ROUTE} pathLength="1" />
            <circle className="cloud__start" cx="84" cy="40" r="4.5" />
            <circle className="cloud__end" cx="372" cy="240" r="6.5" />
            <text className="cloud__gate" x="372" y="218" textAnchor="end">
              {cloudCopy.gate}
            </text>
            <circle ref={travellerRef} className="cloud__traveller" cx="0" cy="0" r="7" />
          </svg>

          <blockquote className="cloud__quote">{cloudCopy.quote}</blockquote>
          <figcaption className="cloud__quote-note">{cloudCopy.quoteNote}</figcaption>
        </figure>
      </div>

      <dl className="cloud__facts">
        {cloudCopy.facts.map((fact) => (
          <div key={fact.label} className="cloud__fact">
            <dt className="cloud__fact-value">{fact.value}</dt>
            <dd className="cloud__fact-label">{fact.label}</dd>
            <dd className="cloud__fact-note">{fact.note}</dd>
          </div>
        ))}
      </dl>
    </Sheet>
  )
}
