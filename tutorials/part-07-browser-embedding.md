<!-- Status: Completed 2026-03-14 | Active: part-07 | Next: part-08 -->

# Part 7 — Browser Bundle and Portal Embedding: The Demo as Your Front Door

**Prerequisites:** Part 6 completed (advisor chain tested) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** ~40 minutes

The same pipeline that ran in your terminal now runs in a browser tab — no backend, no network calls, nothing leaving the page. In this part you dissect `app/index.html` and `src/demo/main.ts`, build the bundle with Vite (`base: './'`, output to `dist-demo/`), copy it into the portal at `website/public/app/`, and learn exactly how the sandboxed iframe and the two reset buttons behave.

## What Is the Browser Demo?

A single-page, vanilla-TypeScript UI: a drop zone for `.log`/`.jsonl` files, four one-click sample buttons, and three output sections — pipeline stats chips, a findings table, and the full markdown report. It imports the kit's public API (`parseAuthLog`, `parseWindowsEvents`, `parseNetworkEvents`, `triage`, `renderMarkdownReport`, `BUILTIN_RULES`) and runs everything in memory.

> [!JARGON] **Single-page app (SPA), vanilla flavor** — one HTML page whose behavior lives in client-side scripts. "Vanilla TypeScript" means no framework — just DOM calls, which keeps the bundle small enough to embed anywhere.

## Why a Browser Demo at All?

Because seeing is believing, and hiring managers browse rather than clone. A candidate page that says "drop your own log file here — nothing leaves your browser" demonstrates parsing, detection, and reporting in ten seconds, and doubles as a teaching surface for the portal. Client-side-only execution is also the security story: there is no server to attack, because there is no server.

## When Does Vite Enter the Picture?

Vite does two jobs here. In development it serves `index.html` plus your TypeScript with instant reload. In production (`npm run build:demo`) it bundles `src/demo/main.ts` into hashed assets under `dist-demo/`, copies the `demo-public/` directory (the sample files the demo fetches), and — crucially — emits **relative** asset paths because `base` is `'./'`, so the bundle works when hosted under any path, including GitHub Pages subpaths.

## How Does the Portal Embed It?

The portal's `LiveDemo` page points an iframe at `app/index.html` under its public root, locks it with `sandbox="allow-scripts allow-same-origin"`, and treats reset as a remount. You will verify each layer, then run the demo yourself.

## Step 1 — The Demo Shell: index.html

### The Target

Map every element id the TypeScript wiring depends on.

### The Concept

The HTML is the contract: fixed ids, a dark monospace theme, and badges that tell the truth ("v1.0.0 · MIT", "sample data only", and a sandbox banner that appears once a pipeline runs). No framework, no router — just ids.

### The Implementation

The load-bearing skeleton of `app/index.html`:

```html
<main>
  <div id="drop">Drop a <code>.log</code> / <code>.jsonl</code> file here — or use a sample below. Nothing leaves the browser.</div>
  <div class="row">
    <button class="sample primary" data-sample="brutus-auth.log">SSH brute force (auth.log)</button>
    <button class="sample" data-sample="webshell-portscan.jsonl">Port scan (network)</button>
    <button class="sample" data-sample="unit42-sysmon.jsonl">Sysmon persistence (windows)</button>
    <button class="sample" data-sample="telly-exfil.jsonl">Exfil beacon (network)</button>
    <input id="file" type="file" accept=".log,.jsonl,.txt,.eml" hidden />
    <button id="pick">Choose file…</button>
    <button id="reset" disabled>Reset sandbox state</button>
  </div>
  <section id="stats-section" class="hidden"><h2>Pipeline stats</h2><div id="stats" class="stats"></div></section>
  <section id="findings-section" class="hidden">
    <h2>Findings</h2>
    <table>
      <thead><tr><th>Severity</th><th>Finding</th><th>Count</th><th>ATT&amp;CK</th><th>Rule</th></tr></thead>
      <tbody id="findings"></tbody>
    </table>
  </section>
  <section id="report-section" class="hidden"><h2>Triage report (markdown)</h2><pre id="report"></pre></section>
</main>
```

Four sample buttons carry `data-sample` attributes naming files from `demo-public/samples/`; the `#offline-badge` banner and version badges sit in the header above.

### The Verification

```bash
cd app
grep -o 'data-sample="[^"]*"' index.html
```

```log
data-sample="brutus-auth.log"
data-sample="webshell-portscan.jsonl"
data-sample="unit42-sysmon.jsonl"
data-sample="telly-exfil.jsonl"
```

Exactly four samples wired to buttons — the phishing `.eml` exists in `demo-public/samples/` but deliberately has no button, because the demo pipeline parses logs, not emails.

## Step 2 — The Wiring: src/demo/main.ts

### The Target

Read the complete wiring: format sniffing, the pipeline run, stats chips, the findings table, drag-and-drop, and reset.

### The Concept

One function does the work: `runPipeline` sniffs the format from the filename (`.jsonl` with `sysmon` in the name goes to the Windows parser, other `.jsonl` to the network parser, everything else to the auth parser), runs `triage` with `BUILTIN_RULES`, then un-hides the three sections and fills them. Buttons disable while running; `reset` stays alive so you can always bail out.

### The Implementation

The complete `src/demo/main.ts`:

```ts
import { parseAuthLog, parseWindowsEvents, parseNetworkEvents, triage, renderMarkdownReport, BUILTIN_RULES } from '../index.js';

const el = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const drop = el<HTMLDivElement>('drop');
const fileInput = el<HTMLInputElement>('file');
const pickBtn = el<HTMLButtonElement>('pick');
const resetBtn = el<HTMLButtonElement>('reset');
const offlineBadge = el<HTMLDivElement>('offline-badge');

let running = false;

function setBusy(busy: boolean): void {
  running = busy;
  for (const b of document.querySelectorAll<HTMLButtonElement>('button')) b.disabled = busy && b.id !== 'reset';
  resetBtn.disabled = !busy && !resetBtn.dataset.dirty;
}

function resetSandbox(): void {
  for (const id of ['stats-section', 'findings-section', 'report-section']) el<HTMLDivElement>(id).classList.add('hidden');
  el<HTMLTableSectionElement>('findings').innerHTML = '';
  el<HTMLDivElement>('stats').innerHTML = '';
  el<HTMLPreElement>('report').textContent = '';
  drop.textContent = 'Drop a .log / .jsonl file here — or use a sample below. Nothing leaves the browser.';
  resetBtn.disabled = true;
  delete resetBtn.dataset.dirty;
  if (!offlineBadge.dataset.active) offlineBadge.classList.add('hidden');
}

function showOfflineBadge(): void {
  // In-memory sandbox: mark the banner active when there is no backend reachable.
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    offlineBadge.dataset.active = '1';
    offlineBadge.classList.remove('hidden');
  } else {
    offlineBadge.dataset.active = '1';
    offlineBadge.classList.remove('hidden');
  }
}

function chips(stats: { events: number; bySource: Record<string, number>; timeRange?: { first: string; last: string } }): void {
  const parts = [`<span class="chip">events <b>${stats.events}</b></span>`];
  for (const [k, v] of Object.entries(stats.bySource)) parts.push(`<span class="chip">${k} <b>${v}</b></span>`);
  if (stats.timeRange) parts.push(`<span class="chip">window <b>${stats.timeRange.first.slice(11, 19)}Z → ${stats.timeRange.last.slice(11, 19)}Z</b></span>`);
  el<HTMLDivElement>('stats').innerHTML = parts.join('');
}

function findRow(f: { severity: string; name: string; count: number; techniqueId: string; mitreUrl: string; ruleId: string }): string {
  return `<tr><td class="sev-${f.severity}">${f.severity}</td><td>${f.name}</td><td>${f.count}</td>` +
    `<td><a href="${f.mitreUrl}" target="_blank" rel="noopener" style="color:#7fb3ff">${f.techniqueId}</a></td><td>${f.ruleId}</td></tr>`;
}

async function runPipeline(name: string, text: string): Promise<void> {
  showOfflineBadge();
  setBusy(true);
  try {
    const events = /\.jsonl$/i.test(name)
      ? (name.includes('sysmon') ? parseWindowsEvents(text) : parseNetworkEvents(text))
      : parseAuthLog(text);
    const report = triage(events, BUILTIN_RULES, name);
    el<HTMLDivElement>('stats-section').classList.remove('hidden');
    chips(report.stats);
    el<HTMLDivElement>('findings-section').classList.remove('hidden');
    el<HTMLTableSectionElement>('findings').innerHTML =
      report.findings.length === 0
        ? '<tr><td colspan="5">No detections fired with the built-in ruleset.</td></tr>'
        : report.findings.map(findRow).join('');
    el<HTMLDivElement>('report-section').classList.remove('hidden');
    el<HTMLPreElement>('report').textContent = renderMarkdownReport(report);
    drop.textContent = `Loaded ${name} — ${events.length} events parsed.`;
    resetBtn.dataset.dirty = '1';
  } catch (e) {
    drop.textContent = `Pipeline error: ${(e as Error).message}`;
  } finally {
    setBusy(false);
  }
}

async function loadSample(sample: string): Promise<void> {
  const res = await fetch(`./samples/${sample}`);
  if (!res.ok) {
    drop.textContent = `Could not load sample ${sample} (HTTP ${res.status}).`;
    return;
  }
  await runPipeline(sample, await res.text());
}

function readFile(f: File): void {
  const reader = new FileReader();
  reader.onload = () => void runPipeline(f.name, String(reader.result ?? ''));
  reader.readAsText(f);
}

for (const btn of document.querySelectorAll<HTMLButtonElement>('button.sample')) {
  btn.addEventListener('click', () => void loadSample(btn.dataset.sample ?? ''));
}
pickBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  const f = fileInput.files?.[0];
  if (f) readFile(f);
});
resetBtn.addEventListener('click', resetSandbox);
for (const [type, on, off] of [['dragenter', true, false], ['dragover', true, false], ['dragleave', false, true], ['drop', false, true]] as const) {
  drop.addEventListener(type, (e) => {
    e.preventDefault();
    drop.classList.toggle('over', on);
    if (type === 'drop') {
      const f = (e as DragEvent).dataTransfer?.files?.[0];
      if (f) readFile(f);
    }
  });
}
```

Two details worth pausing on. The window chip slices positions 11–19 out of the ISO timestamps — `09:00:07Z → 09:05:47Z` — a neat trick that works only because Part 1 normalized timestamps. And `showOfflineBadge` activates the sandbox banner in both branches of its `if` — the badge shows on every pipeline run regardless of connectivity, which is the honest message anyway: there is no backend in either case.

### The Verification

Serve it and click through. Start the dev server:

```bash
npx vite --config vite.demo.config.ts
```

```log
  VITE v7.3.0  ready in 312 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

Open `http://localhost:5173/` and click **SSH brute force (auth.log)**. Expected, exactly:

- The drop zone text becomes `Loaded brutus-auth.log — 47 events parsed.`
- Stats chips: `events 47`, `auth 47`, `window 09:00:07Z → 09:05:47Z`.
- Findings table, one row: `critical | SSH credential brute force | 26 | T1110.001 | SSH-BRUTE-001`, with the technique cell linking to `https://attack.mitre.org/techniques/T1110/001/`.
- The report pane filled with the full markdown handover — the same document Part 5 shipped.
- The reset button, previously disabled, is now enabled (`dataset.dirty` is set).

Then click the other three buttons and check the drop-zone line against these truths: `Loaded webshell-portscan.jsonl — 31 events parsed.`, `Loaded unit42-sysmon.jsonl — 6 events parsed.`, `Loaded telly-exfil.jsonl — 30 events parsed.`

## Step 3 — Build the Bundle: vite.demo.config.ts and dist-demo

### The Target

Produce the production bundle and know its exact shape.

### The Concept

The demo config overrides three defaults: `base: './'` makes every asset URL relative (the portability guarantee), `publicDir: 'demo-public'` copies the sample files into the build, and `outDir: 'dist-demo'` keeps the browser build separate from the library build in `dist/`.

### The Implementation

```ts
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
```

```bash
npm run build:demo
```

### The Verification

The Vite banner reports the version and module count, then lists output files — asset filenames contain a content hash that differs on every build, so compare the *shape*, not the bytes:

```log
vite v7.3.0 building for production...
✓ 3 modules transformed.
dist-demo/index.html                  2.13 kB │ gzip: 1.02 kB
dist-demo/assets/index-D8Kq0p1a.js   12.4 kB │ gzip: 5.1 kB
```

Now verify the shape and the copied samples:

```bash
ls dist-demo dist-demo/samples
```

```log
dist-demo:
assets
index.html
samples

dist-demo/samples:
brutus-auth.log
phishing-netflix.eml
telly-exfil.jsonl
unit42-sysmon.jsonl
webshell-portscan.jsonl
```

Five sample files copied from `demo-public/samples/` — the four with buttons plus the email sample.

> [!PITFALL] **Pitfall Trap — The Blank Page of Absolute Paths.** With Vite's default `base: '/'`, the built `index.html` references `/assets/index-<hash>.js` from the site root. Hosted under a subpath (GitHub Pages project pages, the portal's `app/` directory), that URL 404s and you get a blank frame. `base: './'` is the one-line fix — and the reason the config file carries that comment.

## Step 4 — Embed in the Portal

### The Target

Copy `dist-demo` into the portal's public tree and confirm the iframe contract.

### The Concept

The portal is a React app; anything under its `public/` directory is served verbatim at the site root. `LiveDemo.tsx` computes `appUrl = ${import.meta.env.BASE_URL}app/index.html`, so the bundle lands at `website/public/app/`. The iframe runs with `sandbox="allow-scripts allow-same-origin"` — scripts run, the same-origin grant lets the demo `fetch('./samples/…')` its own files, and nothing else is granted.

### The Implementation

```bash
mkdir -p ../website/public/app
cp -r dist-demo/. ../website/public/app/
ls ../website/public/app
```

### The Verification

```log
assets
index.html
samples
```

And the portal-side contract, straight from the source:

```bash
grep -n 'sandbox=' ../website/src/pages/LiveDemo.tsx
```

```log
sandbox="allow-scripts allow-same-origin"
```

`LiveDemo.tsx` also renders the surrounding UX: a **Reset / sandbox state** button, an **Open standalone** link to the same `appUrl`, a **Full screen** toggle using the Fullscreen API, and a dropdown that deep-links every tutorial part from `part-00-introduction` through `part-07-browser-embedding` into the portal's reader at `/reader/<part-name>` — the very pages you are reading now.

## Step 5 — Reset Behavior and the Edges of the Sandbox

### The Target

Distinguish the two resets, and know what the demo will *not* do.

### The Concept

There are two reset buttons and they do different, complementary jobs. The in-app **Reset sandbox state** button (`resetSandbox` in `main.ts`) hides the three sections, empties the table, chips, and report pane, resets the drop-zone text, and re-disables itself — a DOM-level wipe. The portal's **Reset / sandbox state** button bumps the iframe's React `key`, which unmounts and remounts the entire iframe — since the app holds all state in memory, killing the frame is a true sandbox reset, banner and all.

> [!JARGON] **Re-mount (React key)** — changing a component's `key` prop tells React it is a different element: the old DOM (here, the whole iframe and its JavaScript world) is destroyed and rebuilt fresh. It is the heaviest but most complete "clear state" button available.

### The Implementation

No new code — this step is experimenting against the dev server from Step 2. Try the sequence: load the brutus sample, click the in-app reset (everything clears, drop text restored), load the portscan sample, then drag any local `.log` file onto the drop zone and watch `FileReader` feed the same pipeline.

### The Verification

Three behaviors to confirm in the browser:

1. After the in-app reset, the drop zone reads `Drop a .log / .jsonl file here — or use a sample below. Nothing leaves the browser.` and the reset button is disabled again.
2. Loading the Sysmon sample shows `Loaded unit42-sysmon.jsonl — 6 events parsed.` and two findings rows (`WIN-SUSPECT-RAS-001` count 6, `WIN-NEW-SERVICE-001` count 1).
3. Dropping the phishing `.eml` file (which the file picker accepts) runs it through the *auth* parser — the format sniffer only special-cases `.jsonl` — so you get events parsed as garbage lines with no findings. The verdict stays honest: the demo's scope is logs; email forensics lives in the CLI (`node dist/cli.js email --input …`).

> [!KEY] **Key Concept — State Lives in the Frame.** The demo never writes to `localStorage`, cookies, or a server. Closing the tab, remounting the iframe, or hitting reset all erase everything — which is exactly the property that makes it safe to embed and safe to demo.

> [!CARTOON] **Cartoon — The Pop-Up Book.** The portal page lifts a flap, and a whole little monospace control room pops up, runs an investigation, and folds away without leaving a crumb. Lesson: sandboxed iframes give you real software with zero residue.

:::deep-dive
Why `sandbox="allow-scripts allow-same-origin"` and not plain `allow-scripts`? The demo needs `fetch('./samples/…')` to resolve relative to its own origin, which requires the same-origin grant; without it the browser serves the frame an opaque origin and every sample fetch fails. The pair is still restrictive: no forms, no popups, no top-level navigation. The one theoretical risk of the pair — a sandboxed frame reaching into its parent — is void here because the demo never touches `parent`, and its fetches are static sample files shipped with the bundle.
:::

:::simulation
Rehearse the portfolio walkthrough. With the built bundle served (dev server or the copied `website/public/app/`), run this 60-second script out loud while clicking: "This is a log triage toolkit I built in TypeScript — I drop a raw auth log, it normalizes 47 events, applies eight detection rules with sliding-window thresholds, maps the burst to MITRE ATT&CK T1110.001, and renders the handover report you see below — all client-side, no backend." Then click Sysmon persistence and narrate the two findings. You have just rehearsed the demo section of an interview.
:::

## What You Built and What Is Next

The pipeline now runs everywhere it can: library, CLI, tests, and a browser bundle embedded in a portal behind a sandboxed iframe, with relative paths and honest reset semantics. One part remains: Part 8, the wrap-up — the recap map from parts to book modules, portfolio and resume guidance, next learning steps, and the glossary of every command this series taught you.
