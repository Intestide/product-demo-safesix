import Sheet from '@/components/Sheet.jsx'
import { teamCopy } from '@/content'

/**
 * Section 08 — team and next step. Flat, one screen: five names arrive one
 * after another (a list appearing as a list), then the facts, the milestone
 * and the sign.
 */
export default function Team() {
  return (
    <Sheet id="team" variant="night" eyebrow={teamCopy.eyebrow} title={teamCopy.title}>
      <ul className="team">
        {teamCopy.people.map((person, i) => (
          <li key={person.name} className="team__person" style={{ '--i': i }}>
            <span className="team__name">{person.name}</span>
            <span className="team__role">{person.role}</span>
            <span className="team__area">{person.area}</span>
          </li>
        ))}
      </ul>

      <dl className="team__facts">
        {teamCopy.facts.map((fact) => (
          <div key={fact.label} className="team__fact">
            <dt className="team__fact-label">{fact.label}</dt>
            <dd className="team__fact-value">{fact.value}</dd>
            <dd className="team__fact-note">{fact.note}</dd>
          </div>
        ))}
      </dl>

      <p className="team__next">{teamCopy.next}</p>
      <p className="team__sign">{teamCopy.sign}</p>
    </Sheet>
  )
}
