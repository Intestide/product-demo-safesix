import { useCallback, useEffect, useRef, useState } from 'react'
import SceneBoundary from '@/components/SceneBoundary.jsx'
import FlowScene from '@/three/FlowScene.jsx'
import { ScrollDirector } from '@/lib/scrollDirector'
import { applyFlowProgress, flowState } from '@/lib/flow'
import { thresholdCopy } from '@/content'

const round = (n) => Math.round(n * 100) / 100

/**
 * Section 4 — the threshold.
 *
 * After the mask has been taken apart, the page stops being a diagram and
 * becomes an instrument: a chamber of air moving in every direction at once,
 * and one scroll that straightens it. The reader drives the alignment; the
 * filter plane only becomes visible as the flow finds it.
 *
 * Deliberately no content: every string here is a slot for the research team
 * (see `thresholdCopy`), and the layout is built to hold short display type on
 * the left and a column of figures on the right, both of which are marked as
 * pending rather than invented.
 */
export default function Threshold() {
  const sectionRef = useRef(null)
  const stageRef = useRef(null)

  const [mounted, setMounted] = useState(false)
  const [active, setActive] = useState(false)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || typeof IntersectionObserver === 'undefined') {
      setMounted(true)
      setActive(true)
      return undefined
    }
    // Mounted a viewport early so the shaders compile before they are looked at.
    const early = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMounted(true)
          early.disconnect()
        }
      },
      { rootMargin: '100% 0px' },
    )
    const visible = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting))
    early.observe(section)
    visible.observe(section)
    return () => {
      early.disconnect()
      visible.disconnect()
    }
  }, [])

  const handleProgress = useCallback((progress) => {
    applyFlowProgress(progress)
    const stage = stageRef.current
    if (!stage) return
    stage.style.setProperty('--align', String(round(flowState.align)))
    stage.style.setProperty('--gather', String(round(flowState.gather)))
    stage.style.setProperty('--copy', String(round(flowState.copy)))
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined
    const director = new ScrollDirector({ section, onProgress: handleProgress })
    if (import.meta.env.DEV) window.__flowDirector = director
    handleProgress(director.progress)
    return () => director.destroy()
  }, [handleProgress])

  return (
    <section ref={sectionRef} className="threshold scene">
      <div ref={stageRef} className="threshold__stage">
        <div className="threshold__glow" aria-hidden="true" />

        {mounted && (
          <SceneBoundary>
            <FlowScene active={active} />
          </SceneBoundary>
        )}

        <div className="threshold__copy">
          <p className="eyebrow">{thresholdCopy.eyebrow}</p>
          <h2 className="threshold__title">
            {thresholdCopy.lines.map((line) => (
              <span key={line} className="threshold__line">
                {line}
              </span>
            ))}
          </h2>
          <p className="threshold__lead">{thresholdCopy.lead}</p>
        </div>

        <div className="threshold__slots">
          {thresholdCopy.slots.map((slot) => (
            <article key={slot.id} className="threshold__slot">
              <span className="threshold__slot-label">{slot.label}</span>
              <span className="threshold__slot-value">{slot.value}</span>
              <span className="threshold__slot-note">{slot.note}</span>
            </article>
          ))}
        </div>

        {/* The rail the reader is pulling: three ticks that straighten as the
            field does. Decorative, but it is the only place the progress is
            legible without reading the type. */}
        <div className="threshold__rail" aria-hidden="true">
          <span className="threshold__rail-line" />
          <span className="threshold__rail-tick threshold__rail-tick--a" />
          <span className="threshold__rail-tick threshold__rail-tick--b" />
          <span className="threshold__rail-tick threshold__rail-tick--c" />
        </div>
      </div>
    </section>
  )
}
