# Blue Team Sentinel — Portal

React 19 + Vite + TypeScript + Tailwind CSS (shadcn-style UI) + React Router DOM v7 + React Three Fiber (`@react-three/drei`). Plain HTML/JS fallbacks are banned — every route is typed React.

## Routes

| Route | Page | Notes |
| --- | --- | --- |
| `/` | Home | Lazy-loaded 3D hero (R3F) behind an error boundary with static fallback |
| `/reader`, `/reader/:docId` | Online reader | Full book/workbook/tutorial/training library; search, type & module filters, persisted rigor toggles (Applied / Analytical / Deep-Dive) |
| `/live-demo` | Embedded live app | `website/public/app/` in a sandboxed iframe with **Reset**, **View source / open tutorial**, **Full-screen**, offline "client-side sandbox mode" badge |
| `/game` | Packet Defense | 3D training game (R3F): quarantine hostile flows by port/protocol; WebGL probe + context-loss recovery + static fallback |
| `/uploads` | Dynamic library | Drag-and-drop uploads (MIME/size validated), IndexedDB persistence, JSON manifest export/import |
| `/mastery` | Mastery tracker | localStorage visits/labs/quiz scores; scored quizzes with rationales; JSON export/import; print-styled |
| `/downloads` | Downloads | All book/training PDFs, DOCX, PPTX artifacts (HEAD-checked) |
| `*` | 404 | Rendered by React Router; GitHub Pages serves `dist/404.html` |

## Develop & verify

```bash
npm ci
npm run build:content      # compile repo docs → src/content/generated/docs.json + figures
npm run dev                # vite dev server
npm test                   # Vitest + React Testing Library (40 tests)
npm run build              # tsc --noEmit → vite build → 404.html copy
npm run e2e                # Playwright smoke (needs `npm run build` first)
```

### GitHub Pages parity check

```bash
VITE_BASE=/blue-team-sentinel/ npm run build
npx serve dist -s
```

Verify: all routes render via SPA fallback, `/app/index.html` loads with relative assets, `/content/figures/*` resolve.

## Structure

```
src/
├── lib/          rigor, mastery (localStorage), library (IndexedDB), markdown (marked+DOMPurify),
│                 search, quiz engine, docs registry (generated manifest)
├── components/   shadcn-style UI primitives, DocReader (rigor-aware), ErrorBoundary, RigorToggle, HeroScene
├── game/         Packet Defense state machine + R3F scene + WebGL fallbacks
├── pages/        Home, Reader, DocPage, LiveDemo, Game, Uploads, Mastery, Downloads, NotFound
├── content/      quiz-bank.json + generated/docs.json
└── tests/        Vitest/RTL suites + fake-indexeddb setup
```

The portal renders only project-owned content; the markdown pipeline sanitizes through DOMPurify (scripts/event handlers/`javascript:` URLs stripped) before injection.
