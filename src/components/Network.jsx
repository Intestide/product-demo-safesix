import Sheet from '@/components/Sheet.jsx'
import { cloudCopy } from '@/content'

/**
 * Section 05 — the cloud.
 *
 * The deck's core: one report becomes a route. Six steps on the left, and on
 * the right a route schematic that draws itself as the reader scrolls: three
 * floors, the stairs between them, one line out to a gate. The line is the
 * section's instrument; everything else is the page's shared atoms.
 */
export default function Network() {
  return (
    <Sheet id="cloud" variant="paper" eyebrow={cloudCopy.eyebrow} title={cloudCopy.title} lead={cloudCopy.lead}>
      <div className="cloud">
        <ol className="cloud__steps">
          {cloudCopy.steps.map((step, index) => (
            <li key={step.n} className="cloud__step" style={{ '--i': index }}>
              <span className="cloud__n">{step.n}</span>
              <span className="cloud__name">{step.name}</span>
              <span className="cloud__text">{step.text}</span>
            </li>
          ))}
        </ol>

        <figure className="cloud__figure">
          {/* The route schematic. Pure SVG, one path: the stroke draws with `--p`. */}
          <svg className="cloud__svg" viewBox="0 0 420 360" role="img" aria-label="A route descending three floors to Gate 7">
            {cloudCopy.floors.map((label, i) => (
              <g key={label} transform={`translate(0 ${52 + i * 96})`}>
                <line x1="24" y1="0" x2="396" y2="0" className="cloud__floor" />
                <text x="24" y="-12" className="cloud__floor-label">{label}</text>
              </g>
            ))}
            {/* stairs: three flights, then the way out */}
            <path
              className="cloud__route"
              d="M 96 52 L 168 52 L 168 148 L 240 148 L 240 244 L 372 244"
              pathLength="1"
            />
            <circle className="cloud__start" cx="96" cy="52" r="5" />
            <circle className="cloud__end" cx="372" cy="244" r="6" />
            <text className="cloud__gate" x="372" y="222" textAnchor="end">{cloudCopy.gate}</text>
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
