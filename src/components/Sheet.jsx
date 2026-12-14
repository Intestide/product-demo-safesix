import { useEffect, useRef } from 'react'
import { ScrollDirector } from '@/lib/scrollDirector'

/**
 * A section of the sheet.
 *
 * Two shapes, one component:
 *
 *  - flat (`size` = 1) — the section is one screen. `Sheet` flips `is-in` on it
 *    the first time a third of it is on screen and CSS plays the arrival.
 *  - pinned (`size` > 1) — the section is `size` viewports tall with a sticky
 *    one-screen stage inside. `ScrollDirector` writes the section's scroll
 *    progress to `--p` on the stage once per frame; the section's instrument is
 *    a pure function of that number, so the animation can be scrubbed backwards
 *    and forwards and always agrees with the scrollbar.
 *
 * In both cases the rendered default is the finished state, and every hidden
 * state is gated behind `is-live`, which is added here before the first frame.
 */
export default function Sheet({ id, variant = 'paper', eyebrow, title, lead, children, size = 1, onProgress }) {
  const sectionRef = useRef(null)
  const stageRef = useRef(null)
  const callback = useRef(onProgress)
  callback.current = onProgress

  const pinned = size > 1

  useEffect(() => {
    const section = sectionRef.current
    const stage = stageRef.current
    if (!section || !stage) return undefined

    section.classList.add('is-live')

    if (!pinned) {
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
    }

    const publish = (p) => {
      stage.style.setProperty('--p', p.toFixed(4))
      callback.current?.(p)
    }

    const director = new ScrollDirector({ section, onProgress: publish })
    publish(director.progress)
    return () => director.destroy()
  }, [pinned])

  return (
    <section
      ref={sectionRef}
      className={`sheet sheet--${variant}${pinned ? ' sheet--tall' : ''}`}
      id={id}
      style={pinned ? { '--size': size } : undefined}
    >
      <div ref={stageRef} className="sheet__stage">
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
