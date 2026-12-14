/* Asset URLs, imported from one place.
 *
 * A `new URL(..., import.meta.url)` written at each call site makes the bundler
 * treat every mention as its own asset: in the single-file build the 7 MB model
 * was being base64-encoded once per site, tripling the page. Importing a module
 * asset instead means one id, one URL, whichever build is running.
 */
import teardownUrl from '@/assets/teardown.glb?url'
import fontUrl from '@/assets/fonts/helvetiker_bold.typeface.json?url'

/** The BSS 6S assembly — 47 components and an authored `Explode` clip. Both
 *  sections draw it: the hero holds it shut, the teardown opens it. The older
 *  print-derived `model.glb` is gone; this pack replaced it. */
export const SHOWCASE_URL = teardownUrl
export const FONT_URL = fontUrl
