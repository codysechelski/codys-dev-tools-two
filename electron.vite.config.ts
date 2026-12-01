import { fileURLToPath, URL } from 'node:url';
import { resolve } from 'node:path';
import vue from '@vitejs/plugin-vue';
import { defineConfig, externalizeDepsPlugin } from 'electron-vite';

// `electron-vite build --mode enterprise` bakes the enterprise edition into the main process and
// renderer, and `--mode mas` / `--mode msstore` the store distributions (see src/edition.ts); every
// other mode is the consumer edition, distributed directly.
export default defineConfig(({ mode }) => {
  const define = {
    __APP_EDITION__: JSON.stringify(mode === 'enterprise' ? 'enterprise' : 'consumer'),
    __APP_DISTRIBUTION__: JSON.stringify(mode === 'mas' || mode === 'msstore' ? mode : 'direct'),
  };
  // Builds without update checks compile the updater and its UI out (see src/edition.ts). Rollup
  // would still keep the unused electron-updater import, an external, for its side effects, so
  // those builds tell it not to. The Mac App Store build is also minified, which strips source
  // comments describing the other editions; scripts/check-store-build.mjs checks the result.
  const checksForUpdates = mode !== 'enterprise' && mode !== 'mas' && mode !== 'msstore';
  const minify = mode === 'mas';

  return {
    main: {
      define,
      plugins: [externalizeDepsPlugin()],
      build: {
        minify,
        rollupOptions: {
          ...(checksForUpdates ? {} : { treeshake: { moduleSideEffects: 'no-external' as const } }),
          input: {
            index: resolve(__dirname, 'electron/main.ts'),
          },
        },
      },
      resolve: {
        alias: {
          '@electron': fileURLToPath(new URL('./electron', import.meta.url)),
        },
      },
    },
    preload: {
      define,
      plugins: [externalizeDepsPlugin()],
      build: {
        minify,
        rollupOptions: {
          input: {
            index: resolve(__dirname, 'electron/preload.ts'),
          },
        },
      },
    },
    renderer: {
      define,
      plugins: [vue()],
      root: '.',
      build: {
        minify,
        rollupOptions: {
          input: {
            index: resolve(__dirname, 'index.html'),
          },
        },
      },
      resolve: {
        alias: {
          '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
      },
    },
  };
});
