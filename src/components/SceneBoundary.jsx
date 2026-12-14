import { Component } from 'react'

/**
 * Keeps one scene's failure from taking the page with it.
 *
 * A WebGL context that cannot be created (blocklisted GPU, exhausted contexts,
 * a driver that gives up) throws inside R3F's tree. Without a boundary React
 * unmounts everything and the page goes black; with one, the scene drops out
 * and the rest of the stage — smoke, type, cue — keeps working.
 */
export default class SceneBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error('[scene] renderer failed, continuing without it:', error)
    // The page has to stay usable: if this was the scene the gate depends on,
    // the caller needs to open the gate rather than leave a page that cannot
    // be clicked or scrolled.
    this.props.onError?.(error)
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
