import { useEffect, useRef } from 'react'
import { SmokeEngine } from '@/lib/smokeEngine'
import { viewState } from '@/lib/viewState'

/**
 * Smoke screen module — full-bleed interactive fog canvas.
 *
 * Fills its nearest positioned ancestor (the hero stage). The screen starts
 * full of smoke; the cursor displaces it like a solid body moving through gas,
 * and cleared smoke slowly billows back in.
 *
 * The drain out of the scene is scroll-driven: the engine reads the ramp from
 * viewState every frame, so scrolling back up winds the smoke back in.
 */
export default function SmokeScreen({ active = true }) {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    let engine
    try {
      engine = new SmokeEngine(canvas, {
        reducedMotion,
        // The page owns the timing; the engine only samples it.
        getDrain: () => viewState.drain,
      })
    } catch (error) {
      console.error('[SmokeScreen] failed to start the fluid sim:', error)
      return undefined
    }
    engineRef.current = engine
    // Dev handle: lets you inspect the live sim from the console.
    if (import.meta.env.DEV) window.__smoke = engine

    return () => {
      engineRef.current = null
      engine.destroy()
    }
  }, [])

  /* The hero stays mounted for the whole page so the smoke can wind back in;
     this is what stops it costing a frame while the room is covering it. */
  useEffect(() => {
    engineRef.current?.setPaused(!active)
  }, [active])

  return <canvas ref={canvasRef} className="smoke-screen__canvas" />
}
