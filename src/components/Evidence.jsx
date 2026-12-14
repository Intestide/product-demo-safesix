import Sheet from '@/components/Sheet.jsx'
import { evidenceCopy } from '@/content'

/**
 * Section 06 — what we tested.
 *
 * A ruled ledger, nothing else: four figures with their units on the digits'
 * baseline, a label and a note each, then one line that says what the numbers
 * are and are not.
 */
export default function Evidence() {
  return (
    <Sheet id="evidence" variant="night" eyebrow={evidenceCopy.eyebrow} title={evidenceCopy.title} lead={evidenceCopy.lead}>
      <dl className="ledger">
        {evidenceCopy.rows.map((row) => (
          <div key={row.label} className="ledger__row">
            <dt className="ledger__figure">
              {row.value}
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
