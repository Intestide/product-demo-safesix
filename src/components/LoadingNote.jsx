import { useEffect, useState } from 'react'
import { modelStatus, subscribeModel } from '@/lib/modelStatus'

/**
 * The one thing the page says while it is waiting for its own model.
 *
 * The 3D scenes cannot draw the mask until the model pack has arrived, and on
 * a slow line that is tens of seconds of a hero with smoke in it and nothing
 * else. `modelStatus` is the flag the first scene to get the model flips; this
 * caption reads it and shows after 700 ms, so a cached load never flashes it.
 */
export default function LoadingNote() {
  const [ready, setReady] = useState(modelStatus.ready)
  const [slow, setSlow] = useState(false)

  useEffect(() => subscribeModel(setReady), [])

  useEffect(() => {
    if (ready) {
      setSlow(false)
      return undefined
    }
    const timer = setTimeout(() => setSlow(true), 700)
    return () => clearTimeout(timer)
  }, [ready])

  const visible = slow && !ready

  return (
    <p className={`loading-note${visible ? ' is-on' : ''}`} role="status" aria-live="polite">
      {visible ? 'Loading the mask' : ''}
    </p>
  )
}
