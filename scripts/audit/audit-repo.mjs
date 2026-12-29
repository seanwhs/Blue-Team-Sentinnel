#!/usr/bin/env node
/**
 * Blue Team Sentinel — repository audit gate.
 * SPDX-License-Identifier: MIT
 * Executable in CI and locally: `node scripts/audit/audit-repo.mjs`
 * Exits non-zero on any failure; prints a PASS/FAIL table.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const checks = [];
let failed = 0;

function check(name, pass, detail = '') {
  checks.push({ name, pass, detail });
  if (!pass) failed += 1;
}

function walk(dir, fn, skip = new Set(['node_modules', '.git', 'dist', 'dist-demo', '.vite'])) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (skip.has(entry)) continue;
    const st = statSync(p);
    if (st.isDirectory()) walk(p, fn, skip);
    else fn(p);
  }
}

// ---- 1. FOSS & license audit ----
check('LICENSE present', existsSync(join(ROOT, 'LICENSE')));
check('THIRD_PARTY_NOTICES.md present', existsSync(join(ROOT, 'THIRD_PARTY_NOTICES.md')));
check('attributions manifest present', existsSync(join(ROOT, 'website/public/content/attributions.json')));

const notices = existsSync(join(ROOT, 'THIRD_PARTY_NOTICES.md')) ? readFileSync(join(ROOT, 'THIRD_PARTY_NOTICES.md'), 'utf8') : '';
for (const dep of ['react', 'react-router-dom', '@react-three/fiber', '@react-three/drei', 'tailwindcss', 'marked', 'dompurify', 'typescript', 'vite', 'vitest', '@playwright/test', 'three']) {
  check(`notices cover ${dep}`, notices.includes(`| ${dep} `));
}
const pkgSite = JSON.parse(readFileSync(join(ROOT, 'website/package.json'), 'utf8'));
const pkgApp = JSON.parse(readFileSync(join(ROOT, 'app/package.json'), 'utf8'));
check('no banned/proprietary SDKs in app deps', Object.keys(pkgApp.dependencies ?? {}).length === 0);
check('no banned/proprietary SDKs in website deps', Object.keys(pkgSite.dependencies).every((d) => /^(react|react-dom|react-router-dom|three|@react-three|@radix-ui|class-variance-authority|clsx|dompurify|lucide-react|marked|tailwind-merge)/.test(d)));

// ---- 2. Artifact & hygiene audit ----
// node_modules may exist locally/CI for builds; debris is defined as any
// node_modules OUTSIDE the two package roots (e.g., inside books/training/docs).
const nmDebris = [];
{
  const seen = new Set();
  const stack = [ROOT];
  while (stack.length > 0) {
    const dir = stack.pop();
    let entries = [];
    try {
      entries = readdirSync(dir);
    } catch {
      continue;
    }
    for (const entry of entries) {
      const p = join(dir, entry);
      const rel = p.slice(ROOT.length + 1);
      if (entry === 'node_modules') {
        const inPackageRoot = rel.startsWith('app') || rel.startsWith('website');
        if (!inPackageRoot) nmDebris.push(rel);
        continue; // never descend
      }
      if (['.git', 'dist', 'dist-demo', '.vite'].includes(entry)) continue;
      try {
        if (statSync(p).isDirectory()) stack.push(p);
      } catch {
        /* ignore */
      }
    }
  }
  void seen;
}
check('no node_modules debris outside package roots', nmDebris.length === 0, nmDebris.join(', '));

const scraperJunk = [];
const junkNames = ['hts-cache', 'hts-log.txt', '.whtt', 'cdn-cgi', 'backblue.gif', 'fade.gif'];
walk(ROOT, (p) => {
  for (const j of junkNames) if (p.includes(j)) scraperJunk.push(p);
}, new Set(['node_modules', '.git', 'dist', 'dist-demo', '.vite']));
check('no scraper artifacts (hts-cache/.whtt/cdn-cgi)', scraperJunk.length === 0, scraperJunk.join(', '));

const offenders = [];
const banned = /\b(TODO|TBD|placeholder text|lorem ipsum|to be written|FIXME|stub implementation)\b/i;
const codeExts = new Set(['.ts', '.tsx', '.md', '.mjs', '.py', '.json', '.yml', '.yaml']);
// These files document the ban itself — self-referential matches are allowed.
const hygieneAllowlist = ['README.md', 'docs/STYLE.md', 'scripts/audit/audit-repo.mjs'];
walk(ROOT, (p) => {
  if (!codeExts.has(extname(p))) return;
  if (p.includes('package-lock.json')) return;
  if (p.includes('docs.d.ts')) return;
  const rel = p.slice(ROOT.length + 1);
  if (hygieneAllowlist.includes(rel)) return;
  const text = readFileSync(p, 'utf8');
  if (banned.test(text)) offenders.push(rel);
}, new Set(['node_modules', '.git', 'dist', 'dist-demo', '.vite']));
check('zero TODO/stub/placeholder markers', offenders.length === 0, offenders.join(', '));

const websiteSrc = [];
walk(join(ROOT, 'website/src'), (p) => websiteSrc.push(p));
check('website/src is TS/TSX only', websiteSrc.every((p) => ['.ts', '.tsx', '.css', '.json', '.d.ts'].includes(extname(p)) || p.endsWith('.d.ts')));

// ---- 3. Lockfile parity ----
check('app/package-lock.json exists', existsSync(join(ROOT, 'app/package-lock.json')));
check('website/package-lock.json exists', existsSync(join(ROOT, 'website/package-lock.json')));
if (existsSync(join(ROOT, 'website/package-lock.json'))) {
  const lock = JSON.parse(readFileSync(join(ROOT, 'website/package-lock.json'), 'utf8'));
  check('website lockfile matches package.json name', lock.name === pkgSite.name);
}

// ---- 4. Quiz / assessment bank schema ----
try {
  const bank = JSON.parse(readFileSync(join(ROOT, 'website/src/content/quiz-bank.json'), 'utf8'));
  check('quiz bank version 1', bank.version === 1);
  check('quiz bank has items', Array.isArray(bank.items) && bank.items.length >= 30);
  const bad = bank.items.filter((q) => !q.rationale || typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.options.length);
  check('every quiz item has answer + rationale', bad.length === 0, bad.map((b) => b.id).join(', '));
  for (const m of [0, 1, 2, 3, 4, 5, 6]) {
    check(`module ${m} has ≥5 quiz items`, bank.items.filter((q) => q.moduleId === m).length >= 5);
  }
} catch (e) {
  check('quiz bank parseable', false, String(e));
}

// ---- 5. Content & structure ----
check('main book chapters present', existsSync(join(ROOT, 'books/src/main/16-module-6.md')));
check('workbook answer key present', existsSync(join(ROOT, 'books/src/workbook/95-answer-key.md')));
check('tutorial series complete', existsSync(join(ROOT, 'tutorials/part-08-wrap-up.md')));
check('trainer guide present', existsSync(join(ROOT, 'training/src/trainer-guide.md')));
check('student guide present', existsSync(join(ROOT, 'training/src/student-guide.md')));

// ---- 6. Build artifacts (when built) ----
const built = existsSync(join(ROOT, 'website/dist/index.html'));
if (built) {
  check('dist/404.html exists', existsSync(join(ROOT, 'website/dist/404.html')));
  const appIndex = join(ROOT, 'website/public/app/index.html');
  if (existsSync(appIndex)) {
    const html = readFileSync(appIndex, 'utf8');
    check('embedded app uses relative asset paths', !/src="\//.test(html) && !/href="\//.test(html));
    const assetsDir = join(ROOT, 'website/public/app/assets');
    check('embedded app bundle present', existsSync(assetsDir) && readdirSync(assetsDir).length > 0);
    check('embedded app samples present', existsSync(join(ROOT, 'website/public/app/samples/brutus-auth.log')));
  } else {
    check('embedded app index present', false, 'website/public/app/index.html missing — run npm run build --prefix app');
  }
  for (const f of ['main-book.pdf', 'main-book.docx', 'companion-workbook.pdf', 'companion-workbook.docx', 'slide-deck.pptx', 'slide-deck.pdf', 'trainer-guide.pdf', 'trainer-guide.docx', 'student-guide.pdf', 'student-guide.docx']) {
    const p = join(ROOT, 'website/public/content/files', f);
    check(`downloadable artifact: ${f}`, existsSync(p) && statSync(p).size > 10000);
  }
} else {
  checks.push({ name: 'build artifacts (skipped — not built yet)', pass: true, detail: 'run website build to enable artifact checks' });
}

// ---- report ----
const width = 62;
console.log('='.repeat(width));
console.log('Blue Team Sentinel — audit gate');
console.log('='.repeat(width));
for (const c of checks) {
  console.log(`${c.pass ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? `  — ${c.detail.slice(0, 80)}` : ''}`);
}
console.log('='.repeat(width));
console.log(`${checks.length - failed}/${checks.length} checks passed`);
process.exit(failed === 0 ? 0 : 1);
