# Third-Party Notices

Blue Team Sentinel ships 100% Free and Open-Source Software. This file lists
every direct dependency and notable transitive dependency with its version,
SPDX license identifier, upstream URL, and copyright/attribution notice.
Verify at build time with `npm run audit:licenses` (scripts/audit/).

## Project licensing

| Scope | License |
| --- | --- |
| Code (`app/`, `website/`, `scripts/`, CI) | MIT © 2026 Sean Wong |
| Documents & figures (`books/`, `tutorials/`, `training/`) | CC BY-SA 4.0 © 2026 Sean Wong |
| Sample datasets (`app/samples/`) | CC BY-SA 4.0, synthetic — no real-party data |
| MITRE ATT&CK technique references (`app/src/attack.ts`) | Factual identifiers; ATT&CK® is a trademark of The MITRE Corporation, attack.mitre.org data under CC BY 4.0 |

## Reference application `app/` (npm)

| Package | Version | License | URL | Notice |
| --- | --- | --- | --- | --- |
| typescript | 5.9.3 | Apache-2.0 | https://www.typescriptlang.org | © Microsoft Corporation |
| tsup | 8.5.1 | MIT | https://tsup.egoist.dev | © EGOIST & contributors; bundles esbuild |
| esbuild | 0.27.7 | MIT | https://esbuild.github.io | © Evan Wallace |
| vite | 7.3.0 | MIT | https://vite.dev | © Vite contributors (VoidZero) |
| vitest | 3.2.4 | MIT | https://vitest.dev | © Vitest contributors |
| @types/node | 24.10.1 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped | © DefinitelyTyped contributors |

## Portal `website/` (npm)

| Package | Version | License | URL | Notice |
| --- | --- | --- | --- | --- |
| react | 19.3.1 | MIT | https://react.dev | © Meta Platforms, Inc. and affiliates |
| react-dom | 19.3.1 | MIT | https://react.dev | © Meta Platforms, Inc. and affiliates |
| react-router-dom | 7.18.8 | MIT | https://reactrouter.com | © Shopify, Inc. |
| three | 0.182.0 | MIT | https://threejs.org | © 2010-2026 three.js authors |
| @react-three/fiber | 9.8.2 | MIT | https://r3f.docs.pmnd.rs | © pmndrs |
| @react-three/drei | 10.7.9 | MIT | https://drei.docs.pmnd.rs | © pmndrs & contributors |
| tailwindcss | 3.4.19 | MIT | https://tailwindcss.com | © Tailwind Labs, Inc. |
| @tailwindcss/typography | 0.5.19 | MIT | https://tailwindcss.com | © Tailwind Labs, Inc. |
| autoprefixer | 10.4.24 | MIT | https://github.com/postcss/autoprefixer | © PostCSS authors |
| postcss | 8.5.9 | MIT | https://postcss.org | © PostCSS authors |
| @radix-ui/react-dialog | 1.3.8 | MIT | https://radix-ui.com | © WorkOS, Inc. |
| @radix-ui/react-progress | 1.2.7 | MIT | https://radix-ui.com | © WorkOS, Inc. |
| @radix-ui/react-switch | 1.4.8 | MIT | https://radix-ui.com | © WorkOS, Inc. |
| @radix-ui/react-tabs | 1.2.8 | MIT | https://radix-ui.com | © WorkOS, Inc. |
| @radix-ui/react-tooltip | 1.5.3 | MIT | https://radix-ui.com | © WorkOS, Inc. |
| class-variance-authority | 0.7.1 | Apache-2.0 | https://cva.style | © Joe Bell |
| clsx | 2.1.1 | MIT | https://github.com/lukeed/clsx | © Luke Edwards |
| tailwind-merge | 3.7.3 | MIT | https://github.com/dcastil/tailwind-merge | © Dany Castillo |
| lucide-react | 0.545.0 | ISC | https://lucide.dev | © Lucide Contributors (ISC) |
| marked | 18.4.4 | MIT | https://marked.js.org | © Marked contributors |
| dompurify | 3.2.6 | Apache-2.0 OR MPL-2.0 | https://github.com/cure53/DOMPurify | © Cure53 & contributors |
| @vitejs/plugin-react | 5.2.0 | MIT | https://github.com/vitejs/vite-plugin-react | © Vite contributors |
| @testing-library/react | 16.3.0 | MIT | https://testing-library.com | © Achim Sajben, Kent C. Dodds & contributors |
| @testing-library/jest-dom | 6.9.1 | MIT | https://testing-library.com | © Kent C. Dodds & contributors |
| @testing-library/user-event | 14.6.4 | MIT | https://testing-library.com | © Kent C. Dodds & contributors |
| fake-indexeddb | 6.2.9 | Apache-2.0 | https://github.com/dumbmatter/fakeIndexedDB | © Jake Archibald (original), Dylan Matterne (fork) |
| jsdom | 31.3.0 | MIT | https://github.com/jsdom/jsdom | © jsdom contributors |
| @playwright/test | 1.57.0 | Apache-2.0 | https://playwright.dev | © Microsoft Corporation |
| @types/react | 19.3.4 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped | © DefinitelyTyped contributors |
| @types/react-dom | 19.3.0 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped | © DefinitelyTyped contributors |

## Notable transitive dependencies

| Package | License | Used by |
| --- | --- | --- |
| rollup | MIT | vite |
| esbuild | MIT | vite, tsup, vitest |
| scheduler | MIT | react-dom |
| its-fine / suspend-react / zustand | MIT | @react-three/fiber, drei |
| troika-three-text, three-mesh-bvh | MIT | drei (Html & helpers) |

## Toolchain (not shipped, used for build)

| Tool | License | Notice |
| --- | --- | --- |
| Node.js 22 LTS | MIT | © OpenJS Foundation & contributors |
| LibreOffice (headless DOCX→PDF) | MPL-2.0 | © The Document Foundation |
| Python 3.12 + python-docx / python-pptx / matplotlib | MIT / PSF / BSD | Document & figure generation |
| Playwright Chromium | Apache-2.0 / browser EULA | E2E test browser |

## Content & data attribution

- Figures and cartoon panels: original artwork generated by `scripts/build/figures.py` — CC BY-SA 4.0.
- Quiz bank, books, labs, tutorials, training guides: original prose written for this project — CC BY-SA 4.0.
- Reference materials that *informed* (but were not copied from) the curriculum: keraattin/Blue-Team-Roadmap (MIT), soc-roadmap-2026-27 (MIT), Blueteam-Crash-Course (CC BY 4.0 per its credits), public blue-team lab write-ups (concept inspiration only), ai-soc-assistant (MIT — architecture pattern inspiration), published phishing-forensics case studies (factual patterns only). No text from these sources is reproduced in this repository.
- Sample data: fully synthetic, generated by `app/scripts/generate-samples.mjs`.
- Per-asset machine-readable manifest: `website/public/content/attributions.json`.
