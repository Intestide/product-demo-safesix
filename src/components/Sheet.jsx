import { useEffect, useRef } from 'react'

/**
 * A plain section of the sheet: heading block, body, and a reveal.
 *
 * Sections 05–08 are read, not performed — no canvas, no 3D, no scroll ramp.
 * Each sizes to its content (the global `section { height: 100svh }` rule is
 * overridden in CSS) and reveals its instrument once, when a third of it is on
 * screen: one class flip on the section, everything else is CSS transitions.
 * Nothing here reacts to scroll position, so a section can never move a
 * neighbour.
 */
export default function Sheet({ id, variant = 'paper', eyebrow, title, lead, children }) {
  const sectionRef = useRef(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined
    if (typeof IntersectionObserver === 'undefined') {
      section.classList.add('is-in')
      return undefined
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in')
            observer.disconnect()
          }
        }
      },
      { threshold: 0.28 },
    )
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  return (
    <section ref={sectionRef} className={`sheet sheet--${variant}`} id={id}>
      <div className="sheet__stage">
        <header className="sheet__head">
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="sheet__title">{title}</h2>
          {lead && <p className="sheet__lead">{lead}</p>}
        </header>
        {children}
      </div>
    </section>
  )
}
