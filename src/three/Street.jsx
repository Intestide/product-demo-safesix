import { useMemo } from 'react'
import { createStreet } from '@/lib/street'

/**
 * The street on the floor of the studio.
 *
 * Geometry lives in `src/lib/street.js` (data, not a component, so fast refresh
 * stays happy); this is the one place it is instanced. The scale is the only
 * knob: the blocks are authored at the size the wide composition wants, and
 * `width` trims the whole street for a narrow frame.
 */
export default function Street({ width = 4.5, ...props }) {
  const group = useMemo(() => {
    const g = createStreet()
    g.scale.setScalar(width / 4.4)
    return g
  }, [width])

  return <primitive object={group} {...props} />
}
