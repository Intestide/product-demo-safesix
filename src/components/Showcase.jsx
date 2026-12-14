import { useCallback, useEffect, useRef, useState } from 'react'
import SceneBoundary from '@/components/SceneBoundary.jsx'
import ShowcaseScene from '@/three/ShowcaseScene.jsx'
import { ScrollDirector } from '@/lib/scrollDirector'
import { applyShowcaseProgress, showcasePointer, showcaseState } from '@/lib/showcase'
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
 * The unit of selection is a **system**, not a component: pointing at any part
 * lights that whole system, opens its layers and puts the system's record on the
 * table. All three stay when the pointer moves off — until another system is
 * pointed at, the empty stage is clicked, or the reader scrolls back up. It has
 * to latch: a panel that closed on pointer-leave could not be read, every word
 * would sit under the pointer that opened it.
 */
export default function Showcase() {
  const sectionRef = useRef(null)
  const stageRef = useRef(null)

  /* The canvas mounts a viewport early so its shaders compile before it is
   *  looked at, and only renders while the section is actually on screen. */
  const [mounted, setMounted] = useState(false)
  const [active, setActive] = useState(false)

  /* The latched system. React state, because it renders the panel. */
  const [openId, setOpenId] = useState(null)
  const open = openId ? showcaseCopy.groups[openId] ?? null : null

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
    setOpenId(null)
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

  /* The latch. The 3D loop writes the system under the pointer every frame;
     this loop only reacts when that id *changes*, so a hover survives the
     pointer leaving the part, and the panel never re-renders sixty times a
     second. */
  useEffect(() => {
    const stage = stageRef.current
    if (!active || !stage) return undefined
    let raf = 0
    let lastHover = null
    const loop = () => {
      const hovered = showcaseState.hover
      if (hovered !== lastHover) {
        lastHover = hovered
        stage.classList.toggle('is-pick', Boolean(hovered))
        if (hovered) {
          /* Pointing at a part is activating its system: the layers open and
             the system's record arrives. */
          showcaseState.selected = hovered
          setOpenId(hovered)
        }
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      stage.classList.remove('is-pick')
    }
  }, [active])

  /* Escape lets go of the diagram. */
  useEffect(() => {
    if (!openId) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') clear()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [clear, openId])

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

  /* A click reads what is under the pointer: a part activates its system, empty
     stage lets go. A tap has no hover, so the click places the pointer and asks
     the 3D loop for one pick — the same path, a frame later. */
  const handleClick = useCallback(
    (event) => {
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
          const id = showcaseState.hover
          if (!id) {
            clear()
            return
          }
          showcaseState.selected = id
          setOpenId(id)
        })
      })
    },
    [clear],
  )

  return (
    <section ref={sectionRef} className="showcase scene">
      <div
        ref={stageRef}
        className={`showcase__stage${open ? ' is-open' : ''}`}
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
            {Object.entries(showcaseCopy.groups).map(([id, group]) => (
              <li key={id} data-state={openId === id ? 'open' : openId ? 'idle' : 'on'}>
                <span>{group.index}</span>
                {group.label}
              </li>
            ))}
          </ul>
        </header>

        <p className="showcase__hint" data-state={open ? 'hidden' : 'on'}>
          <span className="showcase__hint-dot" />
          {showcaseCopy.hint}
        </p>

        <aside
          className={`part-panel${open ? ' is-open' : ''}`}
          aria-hidden={open ? 'false' : 'true'}
          aria-live="polite"
        >
          {open && (
            <div className="part-panel__inner" key={openId}>
              <header className="part-panel__head">
                <span className="part-panel__cat">
                  {open.index} — {showcaseCopy.chapter.title}
                </span>
                <button className="part-panel__close" type="button" onClick={clear}>
                  Close
                </button>
              </header>

              <h3 className="part-panel__name">{open.label}</h3>
              <p className="part-panel__role">{open.body}</p>

              <dl className="part-panel__meta">
                <div>
                  <dt>Parts</dt>
                  <dd>{open.parts}</dd>
                </div>
                <div>
                  <dt>Evidence</dt>
                  <dd>{open.evidence}</dd>
                </div>
              </dl>
            </div>
          )}
        </aside>
      </div>
    </section>
  )
}
