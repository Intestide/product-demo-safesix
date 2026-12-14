import Sheet from '@/components/Sheet.jsx'
import { priceCopy } from '@/content'

/**
 * Section 07 — price. Two bars fill to their figures as the section is
 * scrolled, then the adoption rows grow one after another and the buyers strip
 * arrives last. All of it is CSS on the stage's `--p`; no per-frame JS.
 */

/* Bar lengths: the hood is ¥67 against ¥299, the adoption bars are spaced on a
   log scale (0.01% → 0.1% → 1.0% step a factor of ten each). */
const PRICE_WIDTHS = [67 / 299, 1]
const ADOPTION_WIDTHS = [0.16, 0.42, 1]

export default function Price() {
  return (
    <Sheet
      id="price"
      variant="paper"
      size={2.2}
      eyebrow={priceCopy.eyebrow}
      title={priceCopy.title}
      lead={priceCopy.lead}
    >
      <div className="price">
        {priceCopy.compare.map((column, i) => (
          <article key={column.name} className="price__column">
            <div className="price__head">
              <h3 className="price__name">{column.name}</h3>
              <p className="price__figure">{column.price}</p>
            </div>
            <div className="price__bar">
              <span style={{ '--w': PRICE_WIDTHS[i] }} />
            </div>
            <ul className="price__lines">
              {column.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="adoption">
        <div>
          <h3 className="adoption__title">{priceCopy.households.title}</h3>
          <p className="adoption__note">{priceCopy.households.note}</p>
        </div>
        <table className="adoption__table">
          <thead>
            <tr>
              <th scope="col">Adoption</th>
              <th scope="col">Masks</th>
              <th scope="col">Device sales</th>
            </tr>
          </thead>
          <tbody>
            {priceCopy.households.rows.map((row, i) => (
              <tr key={row.share}>
                <td>{row.share}</td>
                <td>{row.masks}</td>
                <td>
                  <span>{row.value}</span>
                  <span className="adoption__bar" style={{ '--s': 0.24 + i * 0.1 }}>
                    <i style={{ '--w': ADOPTION_WIDTHS[i] }} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="buyers">
        {priceCopy.buyers.map((buyer, i) => (
          <div key={buyer.name} className="buyers__item" style={{ '--s': 0.42 + i * 0.05 }}>
            <span className="buyers__name">{buyer.name}</span>
            <span className="buyers__text">{buyer.text}</span>
          </div>
        ))}
      </div>
      <p className="buyers__flow">{priceCopy.flow}</p>
    </Sheet>
  )
}
