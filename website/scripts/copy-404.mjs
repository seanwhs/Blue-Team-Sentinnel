#!/usr/bin/env node
// Blue Team Sentinel — copy index.html to 404.html for GitHub Pages SPA routing.
// SPDX-License-Identifier: MIT
import { copyFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, 'dist/index.html');
const dst = resolve(root, 'dist/404.html');
if (existsSync(src)) {
  copyFileSync(src, dst);
  console.log('404.html written from dist/index.html');
} else {
  console.error('dist/index.html not found — run `npm run build` first');
  process.exit(1);
}
