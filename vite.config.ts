// Ensure Electron processes spawned from IDE terminal do not inherit ELECTRON_RUN_AS_NODE
delete process.env.ELECTRON_RUN_AS_NODE;

import { defineConfig } from 'vite'
import electron from 'vite-plugin-electron'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  const isWebMode = Boolean(process.env.NO_ELECTRON) || mode === 'web';

  return {
    esbuild: {
      jsx: 'automatic',
    },
    plugins: [
      ...(!isWebMode
        ? [
            electron([
              {
                // Main process entry file
                entry: 'electron/main.ts',
                onstart(options) {
                  if (command === 'serve') {
                    options.startup();
                  }
                },
                vite: {
                  build: {
                    outDir: 'dist-electron',
                    rollupOptions: {
                      external: ['electron', 'electron-updater'],
                    },
                  },
                },
              },
              {
                // Preload scripts entry file
                entry: 'electron/preload.ts',
                onstart(options) {
                  if (command === 'serve') {
                    options.reload();
                  }
                },
                vite: {
                  build: {
                    outDir: 'dist-electron',
                    rollupOptions: {
                      external: ['electron'],
                      output: {
                        format: 'cjs',
                        entryFileNames: '[name].js',
                      },
                    },
                  },
                },
              },
            ]),
          ]
        : []),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@animate-ui/react/primitives/texts/counting-number': path.resolve(__dirname, './src/components/ui/counting-number.tsx'),
      },
    },
    server: {
      port: 5173,
      strictPort: false,
      watch: {
        ignored: ['**/release/**', '**/dist/**', '**/dist-electron/**', '**/mobile-app/**'],
      },
    },
  };
});
