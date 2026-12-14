import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { prepareStudioModel } from '@/lib/studioModel'
import { SHOWCASE_URL } from '@/lib/assets'
import { markModelReady } from '@/lib/modelStatus'

/**
 * The product in the hero: the same assembly the teardown opens, held shut.
 *
 * Sections 1 and 3 draw the same object, so the materials, the grouping and the
 * measurement all come from `src/lib/studioModel.js` — the two views have to
 * agree on what "assembled" means, and on what colour it is. Each section owns
 * its own clone of the loaded scene: an Object3D cannot sit in two canvases.
 */

/** Assembled width, in the hero's stage units. The hero camera sits at z = 6
 *  with a 34° field (3.67 units tall at z = 0), so this fills just over half the
 *  frame's height — the mask is the only object on the stage and has to hold
 *  the screen. */
const WIDTH = 1.9

export default function ProductModel() {
  const { scene, animations } = useGLTF(SHOWCASE_URL)
  const model = useMemo(
    () => prepareStudioModel(scene.clone(true), animations),
    [scene, animations],
  )

  // The pack has arrived; the page can stop saying it is loading.
  useEffect(() => {
    markModelReady()
  }, [])

  /* Centre the assembled mask on the group's origin: the pack's origin is not
     the shell's centre. */
  const offset = useMemo(
    () => [
      -model.assembled.centre.x * WIDTH,
      -model.assembled.centre.y * WIDTH,
      -model.assembled.centre.z * WIDTH,
    ],
    [model],
  )

  /* The prepared model is one assembled-width wide, so the stage scale is the
     requested width times its normalising factor. */
  return (
    <group position={offset} scale={WIDTH * model.scale}>
      <primitive object={model.wrapper} />
    </group>
  )
}

useGLTF.preload(SHOWCASE_URL)
