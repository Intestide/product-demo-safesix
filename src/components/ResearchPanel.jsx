import { useEffect, useRef } from 'react'
import { roomCopy } from '@/content'
import { viewState } from '@/lib/viewState'

/**
 * The evidence sheet — section 2's research, as a data sheet.
 *
 * Four figures in a ruled 2×2, a race against time on a shared 0–60 s scale,
 * and the sources. DOM, not canvas: at this size the numbers have to stay crisp
 * at any DPR and a reader may want to select a source.
 *
 * **The second half of the section is a plotter head.** Once the sheet has
 * arrived, a hairline runs down its left rail (`--head`, 0.58 → 0.96 of page
 * progress) and each block lights as the head reaches it: the rules draw out
 * from their left edge, the digits rise out of a clipped baseline, the numbers
 * count up from zero, and the race bars fill. Nothing fades in — every block is
 * *measured* into place, in reading order, by one line moving down the page.
 * The street and the type on the left never move at all.
 *
 * It is a pure function of two custom properties written once per frame by App
 * (`--rc` for the sheet's arrival, `--head` for the scan), so scrolling back up
 * runs the head back to the top and the numbers hold — they do not count down.
 */

/** A number that counts up as the plotter head passes its block. */
function Count({ value, decimals = 0, at }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined

    let raf = 0
    const step = () => {
      raf = 0
      // The same ramp the block's own reveal uses, so the digits and the rule
      // they sit above arrive together.
      const raw = (viewState.scan - at) / 0.09
      const t = raw < 0 ? 0 : raw > 1 ? 1 : raw
      const eased = t * t * (3 - 2 * t)
      const text = (value * eased).toFixed(decimals)
      if (el.textContent !== text) el.textContent = text
      // Stops at its value: a number that counts back down is a number the
      // reader has to watch twice.
      if (t < 1) raf = requestAnimationFrame(step)
    }

    raf = requestAnimationFrame(step)
    return () => {
      if (raf) cancelAnimationFrame(raf)
    }
  }, [value, decimals, at])

  return (
    <span className="figure__digits" ref={ref}>
      0
    </span>
  )
}

export default function ResearchPanel() {
  const { evidence } = roomCopy
  const { race } = evidence

  return (
    <aside className="plate" aria-label="The problem in figures">
      {/* The head: a rail down the column's left edge, and the tick that
          travels it. Both are one pixel, both are the same lime as the mask's
          rim. */}
      <div className="plate__rail" aria-hidden="true">
        <span className="plate__rail-fill" />
        <span className="plate__rail-tick" />
      </div>

      <header className="plate__head" style={{ '--at': 0.02 }}>
        <p className="plate__eyebrow">{evidence.eyebrow}</p>
        <p className="plate__lede">{evidence.lede}</p>
      </header>

      <ul className="figures">
        {evidence.stats.map((stat, index) => (
          <li
            className="figure"
            key={stat.id}
            style={{ '--i': index, '--at': 0.14 + index * 0.07 }}
          >
            <span className="figure__value">
              <Count value={stat.value} decimals={stat.decimals} at={0.14 + index * 0.07} />
              <span className="figure__unit">{stat.unit}</span>
            </span>
            <span className="figure__label">{stat.label}</span>
            <span className="figure__note">{stat.note}</span>
          </li>
        ))}
      </ul>

      <div className="race" style={{ '--at': 0.46 }}>
        <p className="race__title">{race.title}</p>
        <ul className="race__rows">
          {race.bars.map((bar, index) => (
            <li
              className={`race__row race__row--${bar.tone}`}
              key={bar.label}
              style={{ '--w': bar.seconds / race.scale, '--i': index, '--at': 0.5 + index * 0.05 }}
            >
              <span className="race__label">{bar.label}</span>
              <span className="race__track">
                <span className="race__bar" />
              </span>
              <span className="race__value">{bar.seconds}s</span>
            </li>
          ))}
        </ul>
        <div className="race__ticks" aria-hidden="true">
          {[0, 10, 20, 30, 40, 50, 60].map((tick) => (
            <span className="race__tick" key={tick}>
              {tick}
            </span>
          ))}
        </div>
      </div>

      <p className="plate__sources" style={{ '--at': 0.78 }}>
        {evidence.sources}
      </p>
    </aside>
  )
}
