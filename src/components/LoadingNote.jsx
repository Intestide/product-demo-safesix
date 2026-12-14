import { useEffect, useState } from 'react'
import { useProgress } from '@react-three/drei'

/**
 * The one thing the page says while it is waiting for its own model.
 *
 * The 3D scenes cannot draw the mask until the model pack has arrived, and on
 * a slow line that is tens of seconds of a hero with smoke in it and nothing
 * else. `useProgress` is drei's global loading store — readable from outside a
 * canvas — so a plain DOM caption can report it. It waits 700 ms before it
 * shows, so a cached load never flashes it.
 */
export default function LoadingNote() {
  const { active, progress } = useProgress()
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    if (!active) {
      setSlow(false)
      return undefined
    }
    const timer = setTimeout(() => setSlow(true), 700)
    return () => clearTimeout(timer)
  }, [active])

  const visible = slow && active

  return (
    <p className={`loading-note${visible ? ' is-on' : ''}`} role="status" aria-live="polite">
      {visible ? `Loading the mask ${Math.min(100, Math.round(progress))}%` : ''}
    </p>
  )
}
