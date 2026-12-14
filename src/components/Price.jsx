import Sheet from '@/components/Sheet.jsx'
import { priceCopy } from '@/content'

/**
 * Section 07 — the price.
 *
 * Two columns under one title: what a conventional hood costs and what SafeSix
 * costs, then the household scenario (labelled illustrative) and who buys in
 * volume. The price is the instrument; the adoption table is its footnote.
 */
export default function Price() {
  return (
    <Sheet id="price" variant="paper" eyebrow={priceCopy.eyebrow} title={priceCopy.title} lead={priceCopy.lead}>
      <div className="price">
        {priceCopy.compare.map((column) => (
          <article key={column.name} className="price__column">
            <h3 className="price__name">{column.name}</h3>
            <p className="price__figure">{column.price}</p>
            <ul className="price__lines">
              {column.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="adoption">
        <h3 className="adoption__title">{priceCopy.households.title}</h3>
        <table className="adoption__table">
          <thead>
            <tr>
              <th scope="col">Adoption</th>
              <th scope="col">Masks</th>
              <th scope="col">Device sales</th>
            </tr>
          </thead>
          <tbody>
            {priceCopy.households.rows.map((row) => (
              <tr key={row.share}>
                <td>{row.share}</td>
                <td>{row.masks}</td>
                <td>{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="adoption__note">{priceCopy.households.note}</p>
      </div>

      <div className="buyers">
        {priceCopy.buyers.map((buyer) => (
          <div key={buyer.name} className="buyers__item">
            <span className="buyers__name">{buyer.name}</span>
            <span className="buyers__text">{buyer.text}</span>
          </div>
        ))}
      </div>
      <p className="buyers__flow">{priceCopy.flow}</p>
    </Sheet>
  )
}
