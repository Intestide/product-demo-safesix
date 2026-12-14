/**
 * Has the model pack arrived?
 *
 * The pack is a 1.6 MB binary fetched once and shared (cached) by the hero and
 * the teardown. Until it lands, any canvas that draws it suspends and shows
 * nothing — so the page tells the reader what it is waiting for. This is the
 * smallest possible signal: a flag, flipped by the first scene that gets its
 * model, and a set of listeners for the DOM note that watches it.
 */
export const modelStatus = { ready: false }

const listeners = new Set()

export function markModelReady() {
  if (modelStatus.ready) return
  modelStatus.ready = true
  for (const listener of listeners) listener(true)
}

export function subscribeModel(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
