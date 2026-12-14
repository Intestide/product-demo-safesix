import { useCallback, useRef } from 'react'
import Sheet from '@/components/Sheet.jsx'
import { evidenceCopy } from '@/content'

/**
 * Section 06 — what we tested. A ruled ledger whose figures count themselves
 * in as the section is scrolled through, one row after another.
 *
 * Each row has a local progress `t` (0..1) that starts a tenth of a screen
 * after the row before it; the figure is `value · easeOut(t)` written straight
 * to the DOM node, and `--t` on the row drives its hairline, offset and
 * opacity. The final value is what the markup renders, so nothing depends on
 * the animation to be readable.
 */

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
const easeOut = (t) => 1 - (1 - t) ** 3
const toNumber = (text) => Number(String(text).replace(/,/g, ''))

const ROW_START = 0.05
const ROW_STEP = 0.1
const ROW_SPAN = 0.22

export default function Evidence() {
  const valueRefs = useRef([])
  const rowRefs = useRef([])

  const handleProgress = useCallback((p) => {
    let changed = false
    evidenceCopy.rows.forEach((row, i) => {
      const t = easeOut(clamp01((p - ROW_START - i * ROW_STEP) / ROW_SPAN))
      const node = valueRefs.current[i]
      const wrap = rowRefs.current[i]
      if (wrap) wrap.style.setProperty('--t', t.toFixed(3))
      if (!node) return
      const text = Math.round(toNumber(row.value) * t).toLocaleString('en-US')
      if (node.textContent !== text) {
        node.textContent = text
        changed = true
      }
    })
    return changed
  }, [])

  return (
    <Sheet
      id="evidence"
      variant="night"
      size={2}
      onProgress={handleProgress}
      eyebrow={evidenceCopy.eyebrow}
      title={evidenceCopy.title}
      lead={evidenceCopy.lead}
    >
      <dl className="ledger">
        {evidenceCopy.rows.map((row, i) => (
          <div key={row.label} className="ledger__row" ref={(el) => (rowRefs.current[i] = el)}>
            <dt className="ledger__figure">
              <span ref={(el) => (valueRefs.current[i] = el)}>{row.value}</span>
              <span className="ledger__unit">{row.unit}</span>
            </dt>
            <dd className="ledger__label">{row.label}</dd>
            <dd className="ledger__note">{row.note}</dd>
          </div>
        ))}
      </dl>
      <p className="ledger__foot">{evidenceCopy.note}</p>
    </Sheet>
  )
}
