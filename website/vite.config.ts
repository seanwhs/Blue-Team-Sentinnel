import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

// GitHub Pages support: VITE_BASE=/<repo-name>/ produces a subpath-safe build.
const base = process.env.VITE_BASE ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    {
      // GitHub Pages SPA fallback: serve the app shell for unknown routes.
      name: 'copy-404',
      closeBundle() {
        const src = resolve(__dirname, 'dist/index.html');
        const dst = resolve(__dirname, 'dist/404.html');
        if (existsSync(src)) {
          mkdirSync(resolve(__dirname, 'dist'), { recursive: true });
          copyFileSync(src, dst);
        }
      }
    }
  ],
  build: {
    outDir: 'dist',
    target: 'es2022',
    chunkSizeWarningLimit: 1600
  }
});
