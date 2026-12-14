import { fileURLToPath, URL } from 'node:url'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

/* https://vite.dev/config/

   Two build flavours, chosen by `--mode`:

   `file` (default, `npm run build`) folds the whole site — JS, CSS, fonts, the
   GLB — into one `dist/index.html` that runs from a double-click. A module
   script loaded from `file://` is blocked by the browser's CORS rules, so a
   multi-file build stays blank unless it is served over HTTP. One inline
   document sidesteps that: nothing is fetched from disk.

   `web` (`npm run build:web`) is the ordinary multi-file build for hosting. */
export default defineConfig(({ command, mode }) => {
  /* Dev is unaffected: the single-file treatment only applies to a build. */
  const single = command === 'build' && mode !== 'web'

  return {
    /* Relative asset URLs, so a hosted `dist/` also works from a sub-folder
       (or a CDN prefix) rather than only from the domain root. */
    base: './',
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      single && viteSingleFile({ removeViteModuleLoader: true }),
    ],
    build: single
      ? {
          /* Everything becomes a data: URI — the model alone is 7 MB, so the
             page lands around 11 MB. Fine as a local file, not for the web. */
          assetsInlineLimit: Number.MAX_SAFE_INTEGER,
          chunkSizeWarningLimit: 20000,
          cssCodeSplit: false,
        }
      : {},
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      watch: {
        /* Office holds a lock on its own temp files (`mso*.tmp`, `~$*.docx`)
           while a document is open, and on Windows the watcher reports EBUSY
           for every one of them. `props/` is a separate working folder that the
           site never imports, so it does not need watching either. */
        ignored: ['**/props/**', '**/*.tmp', '**/~$*', '**/.git/**'],
      },
    },
  }
})
