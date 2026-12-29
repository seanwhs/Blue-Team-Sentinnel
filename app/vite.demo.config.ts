import { defineConfig } from 'vite';

// Demo bundle configuration: relative base so the built app can be embedded
// under website/public/app/ on GitHub Pages and served in a sandboxed iframe.
export default defineConfig({
  base: './',
  publicDir: 'demo-public',
  build: {
    outDir: 'dist-demo',
    emptyOutDir: true,
    target: 'es2022'
  }
});
