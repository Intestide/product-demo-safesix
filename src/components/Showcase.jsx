import { useCallback, useEffect, useRef, useState } from 'react'
import SceneBoundary from '@/components/SceneBoundary.jsx'
import ShowcaseScene from '@/three/ShowcaseScene.jsx'
import { ScrollDirector } from '@/lib/scrollDirector'
import { applyShowcaseProgress, showcasePointer, showcaseState } from '@/lib/showcase'
import { teardownParts } from '@/lib/teardown'
import { groupOfPart } from '@/lib/studioModel'
import { showcaseCopy } from '@/content'

/** Two decimals is all a custom property needs. */
const round = (n) => Math.round(n * 100) / 100

/**
 * Section 3 — the mask, apart.
 *
 * The transition from section 2 is a sheet of the room's paper *under* the
 * model, drawn on with the chapter's number, registration marks and a figure
 * caption, and pulled away as the reader arrives. The mask is above it the whole
 * time, so the paper is not a curtain that reveals a picture — it is the drawing
 * the object is lying on, taken away as the object comes apart.
 *
 * Activation is one state with three readings: pointing at a part lights it,
 * opens its system's layers, and puts that part's record on the table. All
 * three stay when the pointer moves off — until another part is pointed at, or
 * the reader clicks the empty stage. It has to latch: a panel that closed on
 * pointer-leave could not be read, because every word would sit under the
 * pointer that opened it. The scene freezes its own hover while a fan is still
 * moving, so the parts travelling out from under the cursor cannot re-pick and
 * flip the activation mid-animation.
 */
export default function Showcase() {
  const sectionRef = useRef(null)
  const stageRef = useRef(null)

  /* The canvas mounts a viewport early so its shaders compile before it is
   *  looked at, and only renders while the section is actually on screen. */
  const [mounted, setMounted] = useState(false)
  const [active, setActive] = useState(false)

  /* The latched part. React state, because it renders the panel. */
  const [activeId, setActiveId] = useState(null)

  const part = activeId ? teardownParts[activeId] ?? null : null
  const groupId = part ? groupOfPart(activeId) : null
  const group = groupId ? showcaseCopy.groups[groupId] ?? null : null
  /* The pack's category is the finer address — which cartridge, which kind of
     part — but it repeats the system's own name for filtration, so the side is
     spelled out instead: "Filtration · Right cartridge". */
  const where = part ? part.category.replace(/\s*filtration$/i, ' cartridge') : null

  useEffect(() => {
    const section = sectionRef.current
    if (!section || typeof IntersectionObserver === 'undefined') {
      setMounted(true)
      setActive(true)
      return undefined
    }

    const early = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMounted(true)
          early.disconnect()
        }
      },
      { rootMargin: '100% 0px' },
    )
    const visible = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { rootMargin: '0px' },
    )

    early.observe(section)
    visible.observe(section)
    return () => {
      early.disconnect()
      visible.disconnect()
    }
  }, [])

  /* Letting go of the diagram: the close button, Escape, a click on the empty
     stage — or scrolling back up. */
  const clear = useCallback(() => {
    showcaseState.selected = null
    showcaseState.activePart = null
    setActiveId(null)
  }, [])

  /* Scroll progress → the sheet's lift and the explosion. Scrolling back up
     drops the activation first: a fan left open while the stack is being
     assembled below it collapses into the wrong pose, because the parts are
     travelling back to their homes at the same time. */
  const lastProgress = useRef(0)
  const handleProgress = useCallback(
    (progress) => {
      if (progress < lastProgress.current - 0.0005) clear()
      lastProgress.current = progress
      applyShowcaseProgress(progress)
      const stage = stageRef.current
      if (stage) {
        stage.style.setProperty('--lift', String(round(showcaseState.lift)))
        stage.style.setProperty('--groups', String(round(showcaseState.groups)))
      }
    },
    [clear],
  )

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined

    const director = new ScrollDirector({ section, onProgress: handleProgress })
    if (import.meta.env.DEV) window.__showcaseDirector = director
    handleProgress(director.progress)

    return () => director.destroy()
  }, [handleProgress])

  /* The latch. The 3D loop writes the part under the pointer every frame; this
     loop only reacts when that id *changes*, so a hover survives the pointer
     leaving the part, and the panel is never re-rendered sixty times a second.
     Hovering a part never moves the geometry, so the id under the pointer is
     stable — the diagram cannot flicker itself. */
  useEffect(() => {
    const stage = stageRef.current
    if (!active || !stage) return undefined
    let raf = 0
    let lastHover = null
    let lastPart = null
    const loop = () => {
      const hovered = showcaseState.hover
      if (hovered !== lastHover) {
        lastHover = hovered
        stage.classList.toggle('is-pick', Boolean(hovered))
      }
      const partId = showcaseState.hoverPart
      if (partId && partId !== lastPart) {
        lastPart = partId
        /* Pointing at a part *is* activating it: the system opens to its fan,
           the part lights up and its record arrives. One gesture, three
           readings of the same state — a cursor that only changed the text
           left the reader guessing which of the two a click would do. */
        showcaseState.selected = groupOfPart(partId)
        showcaseState.activePart = partId
        setActiveId(partId)
      } else if (!partId) {
        lastPart = null
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      stage.classList.remove('is-pick')
    }
  }, [active])

  /* Escape and a blank click both let go of the diagram. */
  useEffect(() => {
    if (!activeId) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') clear()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [clear, activeId])

  /* The stage is the pick surface: the canvas itself is pointer-transparent, so
   *  moving, leaving and clicking all land here. */
  const handlePointerMove = useCallback((event) => {
    const stage = stageRef.current
    if (!stage) return
    const rect = stage.getBoundingClientRect()
    showcasePointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    showcasePointer.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1)
    showcasePointer.inside = true
  }, [])

  const handlePointerLeave = useCallback(() => {
    showcasePointer.inside = false
  }, [])

  /* A click reads the part under the pointer and toggles that system's layers.
     A tap has no hover, so the click places the pointer and asks the 3D loop for
     one pick — the same path, with a frame of delay. */
  const handleClick = useCallback(
    (event) => {
      // A click on the panel itself is the panel's business.
      if (event.target.closest?.('.part-panel')) return

      const stage = stageRef.current
      if (!stage || event.clientX === undefined) {
        clear()
        return
      }

      const rect = stage.getBoundingClientRect()
      showcasePointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      showcasePointer.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1)
      showcasePointer.inside = true
      showcaseState.pickRequest = true

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const partId = showcaseState.hoverPart
          if (!partId) {
            clear()
            return
          }
          showcaseState.selected = groupOfPart(partId)
          showcaseState.activePart = partId
          setActiveId(partId)
        })
      })
    },
    [clear],
  )

  return (
    <section ref={sectionRef} className="showcase scene">
      <div
        ref={stageRef}
        className={`showcase__stage${part ? ' is-open' : ''}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={handleClick}
      >
        {/* The drawing sheet. Under the canvas, not over it. */}
        <div className="showcase__sheet" aria-hidden="true">
          <div className="showcase__sheet-grid" />
          <span className="showcase__mark showcase__mark--tl" />
          <span className="showcase__mark showcase__mark--tr" />
          <span className="showcase__mark showcase__mark--bl" />
          <span className="showcase__mark showcase__mark--br" />

          <div className="showcase__sheet-copy">
            <span className="showcase__sheet-index">{showcaseCopy.chapter.index}</span>
            <h2 className="showcase__sheet-title">{showcaseCopy.chapter.title}</h2>
            <p className="showcase__sheet-note">{showcaseCopy.chapter.note}</p>
          </div>

          <p className="showcase__sheet-figure">{showcaseCopy.figure}</p>
        </div>

        {mounted && (
          <SceneBoundary>
            <ShowcaseScene active={active} />
          </SceneBoundary>
        )}

        <header className="showcase__intro">
          <p className="eyebrow">{showcaseCopy.eyebrow}</p>
          <h2 className="showcase__title">{showcaseCopy.title}</h2>
          <p className="showcase__lead">{showcaseCopy.lead}</p>
          <ul className="showcase__index">
            {Object.entries(showcaseCopy.groups).map(([id, entry]) => (
              <li key={id} data-state={groupId === id ? 'open' : groupId ? 'idle' : 'on'}>
                <span>{entry.index}</span>
                {entry.label}
              </li>
            ))}
          </ul>
        </header>

        <p className="showcase__hint" data-state={part ? 'hidden' : 'on'}>
          <span className="showcase__hint-dot" />
          {showcaseCopy.hint}
        </p>

        <aside
          className={`part-panel${part ? ' is-open' : ''}`}
          aria-hidden={part ? 'false' : 'true'}
          aria-live="polite"
        >
          {part && group && (
            <div className="part-panel__inner" key={activeId}>
              <header className="part-panel__head">
                <span className="part-panel__cat">
                  {group.index} — {showcaseCopy.chapter.title}
                </span>
                <button className="part-panel__close" type="button" onClick={clear}>
                  Close
                </button>
              </header>

              <p className="part-panel__sys">
                {group.label}
                {where && where !== group.label ? ` · ${where}` : ''}
              </p>
              <h3 className="part-panel__name">{part.label}</h3>
              <p className="part-panel__role">{part.description}</p>

              <dl className="part-panel__meta">
                <div>
                  <dt>Evidence</dt>
                  <dd>{part.evidence}</dd>
                </div>
                <div>
                  <dt>Source</dt>
                  <dd>{part.source}</dd>
                </div>
              </dl>
            </div>
          )}
        </aside>
      </div>
    </section>
  )
}
