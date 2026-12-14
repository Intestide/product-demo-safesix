import { useEffect, useRef } from 'react'
import { viewState } from '@/lib/viewState'

/**
 * Cursor follower — a small lime accent that trails the pointer.
 *
 * Deliberately not a replacement for the native cursor: the canvas already
 * uses `crosshair` and the product `pointer`, and losing those cues hurts more
 * than a custom cursor helps. This is an echo on top: a dot that tracks almost
 * exactly and a ring that lags, so the pointer leaves a wake through the smoke.
 *
 * Driven by a single rAF on two DOM nodes (transform only) — no React state,
 * no layout. Renders nothing on coarse pointers.
 */
export default function CursorFollower() {
  const dotRef = useRef(null)
  const ringRef = useRef(null)

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return undefined

    const dot = dotRef.current
    const ring = ringRef.current
    if (!dot || !ring) return undefined

    let x = window.innerWidth / 2
    let y = window.innerHeight / 2
    let ringX = x
    let ringY = y
    let scale = 1
    let visible = false
    let raf = 0

    const show = (state) => {
      if (state === visible) return
      visible = state
      dot.style.opacity = state ? '1' : '0'
      ring.style.opacity = state ? '1' : '0'
    }

    const onMove = (event) => {
      x = event.clientX
      y = event.clientY
      show(true)
    }
    const onLeave = () => show(false)

    const loop = () => {
      // The dot rides the pointer; the ring chases it with a long leash.
      ringX += (x - ringX) * 0.16
      ringY += (y - ringY) * 0.16

      const target = viewState.hoverProduct ? 1.7 : 1
      scale += (target - scale) * 0.12

      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) scale(${scale.toFixed(3)})`
      raf = requestAnimationFrame(loop)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerout', onLeave)
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerout', onLeave)
    }
  }, [])

  return (
    <div className="cursor-follower" aria-hidden="true">
      <div ref={ringRef} className="cursor-follower__ring" />
      <div ref={dotRef} className="cursor-follower__dot" />
    </div>
  )
}
