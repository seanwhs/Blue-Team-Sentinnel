#!/usr/bin/env node
/**
 * Blue Team Sentinel — content pipeline
 * SPDX-License-Identifier: MIT
 * Compiles the book/workbook/tutorial/training markdown into
 * src/content/generated/docs.json for the portal reader, and copies
 * figures into public/content/figures/.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import { resolve, join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE = resolve(ROOT, 'website');

const KIND_BY_FOLDER = (rel) =>
  rel.startsWith('books/src/main') ? 'book'
  : rel.startsWith('books/src/workbook') ? 'workbook'
  : rel.startsWith('tutorials') ? 'tutorial'
  : 'training';

function moduleFrom(rel, h1) {
  if (rel.startsWith('books/src/main')) {
    const m = /module\s*(\d)/i.exec(h1);
    if (m) return Number(m[1]);
    if (/front/i.exec(rel)) return 0;
    if (/append/i.exec(rel)) return 7;
  }
  if (rel.startsWith('books/src/workbook')) {
    const m = /lab[-_ ]?(\d)/i.exec(basename(rel));
    if (m) return Number(m[1]);
    if (/answer/i.exec(rel)) return 7;
    if (/rubric/i.exec(rel)) return 7;
    return 0;
  }
  if (rel.startsWith('tutorials')) {
    const m = /part-(\d+)/.exec(basename(rel));
    if (m) return Number(m[1]);
  }
  return 0;
}

function collect(dir, relBase) {
  const docs = [];
  if (!existsSyncSafe(dir)) return docs;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
    const p = join(dir, f);
    const content = readFileSync(p, 'utf8');
    const h1 = /^#\s+(.+)$/m.exec(content)?.[1] ?? basename(f, '.md');
    const rel = `${relBase}/${f}`;
    docs.push({
      id: basename(f, '.md').replace(/[^a-z0-9-]+/gi, '-').toLowerCase(),
      title: h1.trim(),
      kind: KIND_BY_FOLDER(rel),
      module: moduleFrom(rel, h1),
      words: content.split(/\s+/).filter(Boolean).length,
      source: rel,
      content
    });
  }
  return docs;
}

function existsSyncSafe(p) {
  try {
    readdirSync(p);
    return true;
  } catch {
    return false;
  }
}

const sources = [
  [join(ROOT, 'books/src/main'), 'books/src/main'],
  [join(ROOT, 'books/src/workbook'), 'books/src/workbook'],
  [join(ROOT, 'tutorials'), 'tutorials'],
  [join(ROOT, 'training/src'), 'training/src']
];

const docs = sources.flatMap(([dir, rel]) => collect(dir, rel));
const order = { book: 0, workbook: 1, tutorial: 2, training: 3 };
docs.sort((a, b) => order[a.kind] - order[b.kind] || a.module - b.module || a.id.localeCompare(b.id));

mkdirSync(join(SITE, 'src/content/generated'), { recursive: true });
writeFileSync(
  join(SITE, 'src/content/generated/docs.json'),
  JSON.stringify({ generatedAt: new Date().toISOString(), docs }, null, 2)
);

// Figures: copy referenced files into public/content/figures (missing ones are reported, never invented).
const figDir = join(ROOT, 'books/src/main/figures');
const outFigDir = join(SITE, 'public/content/figures');
mkdirSync(outFigDir, { recursive: true });
const referenced = new Set();
for (const d of docs) {
  for (const m of d.content.matchAll(/]\(figures\/([^)]+)\)/g)) referenced.add(m[1]);
}
let missing = 0;
for (const f of referenced) {
  const src = join(figDir, f);
  try {
    copyFileSync(src, join(outFigDir, f));
  } catch {
    console.error(`MISSING FIGURE: ${f}`);
    missing += 1;
  }
}
if (existsSyncSafe(figDir)) {
  for (const f of readdirSync(figDir).filter((x) => x.endsWith('.png'))) {
    copyFileSync(join(figDir, f), join(outFigDir, f));
  }
}

console.log(`docs: ${docs.length} (${docs.map((d) => `${d.id}:${d.words}`).join(', ')})`);
console.log(`figures referenced: ${referenced.size}, missing: ${missing}`);
if (docs.length === 0) {
  console.error('No documents found — book/tutorial sources missing.');
  process.exit(1);
}
