import { useCallback, useEffect, useRef, useState } from 'react'
import CursorFollower from '@/components/CursorFollower.jsx'
import SceneBoundary from '@/components/SceneBoundary.jsx'
import ResearchPanel from '@/components/ResearchPanel.jsx'
import Showcase from '@/components/Showcase.jsx'
import Threshold from '@/components/Threshold.jsx'
import Network from '@/components/Network.jsx'
import Evidence from '@/components/Evidence.jsx'
import Price from '@/components/Price.jsx'
import Team from '@/components/Team.jsx'
import LoadingNote from '@/components/LoadingNote.jsx'
import ProductScene from '@/three/ProductScene.jsx'
import RoomScene from '@/three/RoomScene.jsx'
import SmokeScreen from '@/three/SmokeScreen.jsx'
import { ScrollDirector } from '@/lib/scrollDirector'
import { roomCopy } from '@/content'
import { HERO_END, applyScrollProgress, ramp, viewState } from '@/lib/viewState'

/** How long the room canvas is allowed to warm up before it is needed. */
const PREWARM_DELAY = 1200

/** Four decimals is more than a screen can show and keeps the CSS text short. */
const round = (n) => Math.round(n * 1e4) / 1e4

/**
 * Where a scene is parked and woken.
 *
 * Both scenes stay mounted for the whole page, and the only work avoided is
 * rendering: a canvas that is fully behind the room is switched to a parked
 * frameloop. Both bands sit *after* the animation that belongs to that scene
 * has finished — the mask's exit ends at 0.24 and the hero parks at 0.3 — so a
 * parked scene always holds a finished pose rather than a frame of motion. A
 * scene parked mid-animation keeps its last frame, which is what a "stuck
 * model" is.
 */
const HERO_PARK_AT = 0.36
const HERO_WAKE_AT = 0.3
const ROOM_WAKE_AT = 0.004

export default function App() {
  const sectionRef = useRef(null)
  const directorRef = useRef(null)

  /* True when the hero's renderer could not start at all. */
  const [heroBroken, setHeroBroken] = useState(false)

  /* Both scenes stay mounted for the whole page and are parked with
     `frameloop` when they are covered — tearing them down is what made
     scrolling back replay the mask's entrance. */
  const [heroActive, setHeroActive] = useState(true)
  const [roomActive, setRoomActive] = useState(false)
  const bands = useRef({ hero: true, room: false, roomClass: false })

  /* Section 1's stage is one viewport tall. Once it is off screen there is
     nothing to draw for it, whatever the progress says — and the showcase below
     wants the frame budget. */
  const [roomOnScreen, setRoomOnScreen] = useState(true)
  useEffect(() => {
    const section = sectionRef.current
    if (!section || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(([entry]) => setRoomOnScreen(entry.isIntersecting))
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  /* Paint the room once while the hero still owns the screen, so its shaders
     are compiled before the sweep needs them. */
  const [roomReady, setRoomReady] = useState(false)
  useEffect(() => {
    // Warm the room when the main thread is free: creating the context and
    // compiling its shaders is the single biggest stall on this page, and
    // doing it mid-scroll is what made the transition stutter on slower GPUs.
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => setRoomReady(true), { timeout: 4000 })
      : window.setTimeout(() => setRoomReady(true), PREWARM_DELAY)

    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle)
      window.clearTimeout(idle)
    }
  }, [])

  /* Scroll progress is the single input to both scenes. Everything below is a
     pure function of where the page is, so the reader can stop anywhere. */
  const handleProgress = useCallback((progress) => {
    applyScrollProgress(progress)

    const section = sectionRef.current
    if (!section) return

    /* One write per animated property, all on the section and all before any
       read: the browser restyles the subtree once per frame instead of once
       per property. The properties live on the section rather than on the
       layers so the values exist before a layer does. */
    section.style.setProperty('--sweep', String(round(viewState.sweep)))
    section.style.setProperty('--rc', String(round(viewState.roomContent)))
    section.style.setProperty('--head', String(round(viewState.scan)))
    section.style.setProperty('--hero-copy', String(round(1 - ramp(progress, 0, 0.1))))

    // Two thresholds per band: one would thrash if the reader parked on it.
    if (bands.current.hero && progress > HERO_PARK_AT) {
      bands.current.hero = false
      setHeroActive(false)
    } else if (!bands.current.hero && progress < HERO_WAKE_AT) {
      bands.current.hero = true
      setHeroActive(true)
    }

    // The room is live from the first millimetre of travel: its sweep, its fire
    // and its camera are all driven from progress now, so a parked room would
    // hold a blank frame instead of rising.
    if (!bands.current.room && progress > ROOM_WAKE_AT) {
      bands.current.room = true
      setRoomActive(true)
    }

    // A class on <html> invalidates the whole document, so it is only worth
    // writing when it actually changes.
    const isRoom = progress > HERO_END
    if (isRoom !== bands.current.roomClass) {
      bands.current.roomClass = isRoom
      document.documentElement.classList.toggle('is-room', isRoom)
    }
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined

    const director = new ScrollDirector({ section, onProgress: handleProgress })
    directorRef.current = director
    if (import.meta.env.DEV) window.__director = director
    handleProgress(director.progress)

    return () => {
      director.destroy()
      directorRef.current = null
    }
  }, [handleProgress])

  const handleSceneError = useCallback(() => {
    setHeroBroken(true)
  }, [])

  /* Ask the browser directly whether it will give us a WebGL context, before
     any scene tries. Three's failure path is not something to rely on: when the
     GPU is refusing contexts the canvas can end up present but empty, with no
     error to catch — which reads as "the mask and the smoke are gone". */
  useEffect(() => {
    let available = false
    try {
      const probe = document.createElement('canvas')
      const gl = probe.getContext('webgl2') || probe.getContext('webgl')
      available = !!gl
      // Release it immediately; it is a probe, not a scene.
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      available = false
    }

    if (!available) {
      console.warn('[boot] WebGL unavailable — running without the 3D scenes')
      handleSceneError()
    }
  }, [handleSceneError])

  const handlePointerMove = useCallback((event) => {
    viewState.pointerX = (event.clientX / window.innerWidth) * 2 - 1
    viewState.pointerY = -(event.clientY / window.innerHeight) * 2 + 1
  }, [])

  const handlePointerLeave = useCallback(() => {
    // Park the pointer outside NDC so the raycast can't stay "hovered".
    viewState.pointerX = -2
    viewState.pointerY = -2
  }, [])

  return (
    <>
      <main id="app" className="app-main">
        <section ref={sectionRef} className="introduction scene scene--two-acts">
          <div
            className="stage"
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
          >
            <div className="backdrop">
              <SmokeScreen active={heroActive} />
            </div>

            <SceneBoundary onError={handleSceneError}>
              <ProductScene active={heroActive} />
            </SceneBoundary>

            {/* The paper. It rises over the hero as a full frame — soft, lit
                leading edge, the burning block already in shot — instead of a
                wash of flat white: see `.room-layer` in sections.css. */}
            <div className="room-layer">
              {roomReady && !heroBroken && (
                <SceneBoundary>
                  <RoomScene active={roomActive && roomOnScreen} />
                </SceneBoundary>
              )}
            </div>

            {/* The paper's leading edge, so the seam is light rather than a
                border. Sits above the room, below the copy. */}
            <div className="sweep-edge" aria-hidden="true" />

            <ResearchPanel />

            <div className="hero-copy">
              <h1 className="title">SafeSix</h1>
            </div>

            {heroBroken && (
              <p className="scene-warning">
                This browser could not start WebGL, so the 3D scenes are off.
              </p>
            )}

            {/* The room's type is 3D, so it has no DOM text of its own. */}
            <div className="sr-only">
              <p>{roomCopy.eyebrow}</p>
              {roomCopy.lines.map((line) => (
                <p key={line.text}>{line.text}</p>
              ))}
            </div>
          </div>
        </section>

        <Showcase />

        <Threshold />

        <Network />
        <Evidence />
        <Price />
        <Team />
      </main>

      <LoadingNote />

      <CursorFollower />
    </>
  )
}
