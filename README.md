# Blue Team Sentinel — SOC Operations & AI-Augmented Defense

**Draft Edition** · A complete, FOSS-only educational ecosystem: full-length course book, companion workbook, build-along tutorial series, trainer/student guides, a TypeScript SOC triage toolkit, and a React 19 + 3D learning portal.

> Written by **Sean Wong** — Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified Technical Trainer based in Singapore. He works at the intersection of agentic AI engineering and cybersecurity operations, designing secure, AI-augmented systems for high-stakes environments. Through training in Singapore and regulated industries, he helps engineers and technical leaders move from experimental AI pilots to resilient production systems.

## What's inside

| Path | Contents |
| --- | --- |
| `books/` | **Main Book** (36k+ words, DOCX + PDF) and **Companion Workbook** (7 labs + full answer key, DOCX + PDF) |
| `tutorials/` | 9-part build-along series for `sentinel-triage-kit` (Part 0 → Part 8) |
| `training/` | 2-day workshop **slide deck** (PPTX + PDF, speaker notes + lab cues), **Trainer Guide**, **Student Guide** |
| `app/` | `sentinel-triage-kit` — TypeScript 5 SOC triage toolkit: log parsers, detection rules, ATT&CK mapping, triage pipeline, report renderer, AI advisor adapters, CLI, browser sandbox. Vitest-tested. |
| `website/` | React 19 + TypeScript + Tailwind + shadcn-style UI + React Three Fiber portal: reader with search/filters/rigor toggles, embedded live app, Packet Defense 3D game, dynamic content library (IndexedDB), mastery tracker & quizzes, downloads |
| `scripts/` | `audit/` (CI-gate audits), `build/` (book/deck/figure builders) |
| `.github/workflows/` | GitHub Pages deployment pipeline |

## Quick start

```bash
# reference application (Node ≥ 22)
cd app && npm ci && npm test && npm run build
node dist/cli.js triage --input samples/brutus-auth.log

# portal
cd ../website && npm ci && npm run build:content && npm run build
npm run preview      # local serve of dist/

# all audit gates (licenses, hygiene, schema, artifacts)
node scripts/audit/audit-repo.mjs
```

### Local GitHub-Pages verification

```bash
cd website
VITE_BASE=/blue-team-sentinel/ npm run build
npx serve dist -s       # SPA fallback + /app + /content served from dist
```

`vite.config.ts` reads `VITE_BASE` (default `/`), copies `dist/index.html → dist/404.html`, and the router uses `<BrowserRouter basename={import.meta.env.BASE_URL}>`. The embedded app at `website/public/app/` is built with `base: './'` so it works from any subpath.

## Learning paths

- **6-week self-paced** (8–10 h/week): one module per week + its workbook lab; see Main Book front matter.
- **2-day workshop**: follow `training/slide-deck.pptx` with the Trainer Guide timetable.
- **Portfolio path**: six projects mapped in the book and Student Guide action plan.

## Licenses

- Code (`app/`, `website/`, `scripts/`, CI): **MIT** — see `LICENSE`.
- Documents & figures (`books/`, `tutorials/`, `training/`): **CC BY-SA 4.0**.
- Dependency inventory: `THIRD_PARTY_NOTICES.md`; per-asset manifest: `website/public/content/attributions.json`.
- All sample data is **synthetic** (timestamps pinned to 2026-03-14, documentation IP ranges) — no real-party indicators.

## Audit gates

`node scripts/audit/audit-repo.mjs` verifies: license/notices presence, zero scraper artifacts (`hts-cache/`, `*.whtt`, `cdn-cgi/`), zero TODO/stub/placeholder markers, `website/src` TS/TSX-only, lockfile parity, quiz-bank schema (every item has answer + rationale), and — when built — downloadable artifacts, `dist/404.html`, and relative asset paths in the embedded app bundle.
