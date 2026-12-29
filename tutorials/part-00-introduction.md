<!-- Status: Completed 2026-03-14 | Active: part-00 | Next: part-01 -->

# Part 0 — The Series, the Architecture, and Your First Green Test Run

**Prerequisites:** a laptop with Node.js 22 or newer and npm · no security background required · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** ~45 minutes

It is 09:00 on a Monday. Somewhere a server is quietly being beaten on: dozens of failed SSH logins, then one that succeeds, then a script download. Somebody has to notice that pattern in a pile of plain-text logs and decide what to do. That somebody is a **SOC analyst**, and this series teaches you to build the small tool that helps them notice faster — by writing it yourself, in TypeScript, from the first line to the browser.

Welcome to Blue Team Sentinel. Over nine parts you will read, rebuild, and verify `sentinel-triage-kit`, a MIT-licensed package that turns raw logs into a finished triage report. Everything runs on your machine: no cloud account, no API key, no data leaves your laptop.

## What Is sentinel-triage-kit?

> [!JARGON] **SOC (Security Operations Center)** — the team (or the desk) that watches security alerts, decides which ones matter, and coordinates the response. Junior analysts do triage; this series trains exactly that muscle.

`sentinel-triage-kit` is a small TypeScript package with one job: take messy security telemetry and produce a tidy, evidence-linked triage report. It has four log parsers, eight built-in detection rules, an indicator extractor, a markdown report renderer, two pluggable "AI advisor" adapters, a command-line interface, and a browser sandbox. The whole thing is a few hundred lines you can fully understand — deliberately, because the fastest way to learn what enterprise SIEM products do is to build a miniature one.

> [!JARGON] **SIEM (Security Information and Event Management)** — software that collects logs from many systems, normalizes them, and runs detection rules over them. Splunk, Elastic Security, and Wazuh are well-known FOSS or commercial examples.

## Why Build It Yourself?

Three reasons. First, muscle memory: clicking buttons in a SIEM teaches you the buttons; writing the matching engine teaches you the thinking. Second, honesty: when you have written the sliding-window threshold logic yourself, you will never again treat a rule's "count" as magic. Third, evidence: at the end of this series you have a repo with a passing test suite, a CLI, and a browser demo — concrete proof of skill for interviews and your portfolio.

> [!JARGON] **Triage** — the first pass over alerts to decide: real incident, false positive, or needs more data? Good triage is fast, reproducible, and honest about uncertainty.

## When Will You Use This?

Use this series when you are preparing for junior SOC or detection-engineering roles, when you want to understand what happens between "log line" and "alert ticket", or when you need a portfolio project that demonstrates parsing, detection logic, testing, and packaging in one coherent artifact. The scenarios are drawn from classic blue-team lab themes — SSH brute force, web-shell port sweeps, remote-access-tool persistence, exfiltration beacons, and brand-impersonation phishing — rebuilt from scratch with fully synthetic data.

## How Does the Series Work?

Nine parts, each a self-contained chapter with the same rhythm. Every step follows four beats: **The Target** (what you will achieve), **The Concept** (plain-words theory, jargon defined), **The Implementation** (complete, runnable code from the real repo), and **The Verification** (an exact command plus the exact output to expect). Nothing is hand-waved; every number you are told to expect comes from the real sample files.

## Step 1 — Meet the Architecture and the Repo

### The Target

Know the pipeline end to end and where every source file lives before you run anything.

### The Concept

The kit is a conveyor belt. Raw text enters at one end; a finished report leaves at the other.

> [!JARGON] **Telemetry** — the raw records systems produce about what happened: login attempts, network connections, process launches. Logs are the cheapest and most universal telemetry.

> [!JARGON] **Normalized event** — one raw record reshaped into a predictable structure so downstream code never has to guess. In this kit that structure is the `LogEvent`: a stable `id`, an ISO-8601 UTC `ts`, a `source` tag, the untouched `raw` line, and a `fields` bag of extracted values.

### The Implementation

```text
            ┌──────────────────────────────────────────────────────────┐
            │                     raw telemetry                        │
            │  auth.log (syslog) · *.jsonl (Windows / network) · .eml  │
            └───────────────┬──────────────────────────────────────────┘
                            │  parse.ts / email.ts
                            ▼
            ┌──────────────────────────────────────────────────────────┐
            │   LogEvent[] — { id, ts, source, raw, fields }           │
            └──────────┬──────────────────────────────┬────────────────┘
                       │ runDetections (detect.ts)    │ extractIocs (email.ts)
                       ▼                              ▼
            ┌──────────────────────────┐   ┌──────────────────────────┐
            │ Finding[]  (severity,    │   │ Ioc[] (ip / domain /     │
            │ ATT&CK technique id)     │   │ url / hash, deduped)     │
            └──────────┬───────────────┘   └──────────┬───────────────┘
                       └──────────────┬───────────────┘
                                      ▼  triage.ts
                       ┌────────────────────────────────┐
                       │ TriageReport (stats, findings, │
                       │ iocs, narrative)               │
                       └──────────┬─────────────────────┘
              ┌───────────────────┼──────────────────────┐
              ▼                   ▼                      ▼
     renderMarkdownReport   dist/cli.js           advisor.ts
     → handover markdown    → terminal output     (Heuristic / Remote + fallback)
              │                                        │
              └──────────────┬─────────────────────────┘
                             ▼
              browser sandbox (src/demo/main.ts → dist-demo/)
              embedded in the portal via a sandboxed iframe
```

And here is the repository layout — file names you will live inside for nine parts:

```text
blue-team-sentinel/
├── app/                          ← the kit this series builds
│   ├── index.html                ← demo shell for the browser sandbox
│   ├── package.json              ← scripts: test, build, build:lib, build:demo
│   ├── vite.demo.config.ts       ← Vite config for the browser bundle (base './')
│   ├── src/
│   │   ├── types.ts              ← LogEvent, Finding, DetectionRule, TriageReport…
│   │   ├── parse.ts              ← auth/syslog + JSON-lines parsers
│   │   ├── email.ts              ← header forensics + IOC extraction
│   │   ├── detect.ts             ← BUILTIN_RULES + threshold engine + loadRules
│   │   ├── attack.ts             ← ATT&CK technique map + URL builder
│   │   ├── triage.ts             ← the pipeline: events → report
│   │   ├── report.ts             ← renderMarkdownReport
│   │   ├── advisor.ts            ← HeuristicAdvisor, RemoteAdvisor, fallback chain
│   │   ├── cli.ts                ← triage / ioc / email / attack commands
│   │   ├── index.ts              ← the public API surface
│   │   └── demo/main.ts          ← vanilla-TS browser sandbox wiring
│   ├── tests/pipeline.test.ts    ← 30 Vitest tests over the real samples
│   ├── samples/                  ← deterministic synthetic datasets (2026-03-14)
│   ├── demo-public/samples/      ← copies of the samples served to the browser
│   └── scripts/generate-samples.mjs
├── website/                      ← the React portal that embeds the demo
├── books/                        ← the reference book modules + workbook labs
├── training/                     ← training materials
├── docs/                         ← STYLE.md and APP_CONTRACT.md (the API contract)
└── tutorials/                    ← this series
```

### The Verification

No code yet — just confirm your tools are real. Node 22 is a hard requirement (`package.json` declares `"engines": { "node": ">=22" }`).

```bash
node --version
```

Expect output like `v22.13.0` — any `v22.x` or higher is fine. If you see v18 or v20, upgrade before continuing.

## Step 2 — Install and Run the Test Suite

### The Target

A clean `npm install` and your first fully green `npm test` — 30 passing tests in under a minute.

### The Concept

The kit's safety net is its test suite. It loads the real sample files from `app/samples/` and asserts exact facts: that `brutus-auth.log` parses into 47 events with stable ids, that the phishing sample gets a `malicious` verdict, that a threshold rule fires at 8 failures but not at 5. When you change code in later parts, these 30 tests tell you instantly whether you broke a promise.

> [!TOOLBOX] **Vitest** — a fast, FOSS (MIT) test runner for Vite-era TypeScript projects. The kit uses `vitest run` for one-shot runs and `vitest` for watch mode (`npm run test:watch`).

### The Implementation

```bash
cd app
npm install
npm test
```

`npm install` resolves the five dev dependencies (`typescript`, `tsup`, `vite`, `vitest`, `@types/node`) plus their transitive packages. The printed package count varies by platform and registry state, so do not compare numbers with a friend — compare exit codes. What must exist afterwards: `node_modules/` and `package-lock.json` in `app/`, and no `ERR!` lines in the output.

### The Verification

```bash
npm test
```

```log
> sentinel-triage-kit@1.0.0 test
> vitest run

 RUN  v3.2.4 /home/you/blue-team-sentinel/app

 ✓ tests/pipeline.test.ts (30 tests) 18ms

 Test Files  1 passed (1)
      Tests  30 passed (30)
   Start at  09:41:22
   Duration  1.02s (transform 41ms, setup 0ms, collect 32ms, tests 18ms, environment 0ms, prepare 61ms)
```

The load-bearing numbers are `1 passed (1)` test file and `30 passed (30)` tests. Timing lines and the `Start at` clock differ per machine; everything else should match. If any test fails, stop and fix the environment before Part 1 — every later verification builds on this green baseline.

## Step 3 — See Where the Portal Embeds the Demo

### The Target

Understand how the browser bundle you build in Part 7 appears on the training portal — so the last part of the series holds no surprises.

### The Concept

The portal (`website/`) is a React app with a page called `LiveDemo`. That page does not reimplement the pipeline. It loads your built bundle in a **sandboxed iframe** — a browser prison where the app can run scripts but is fenced off from the portal's data.

> [!JARGON] **Iframe sandbox** — an HTML `iframe` with a `sandbox` attribute restricting what the embedded page may do. The portal uses `sandbox="allow-scripts allow-same-origin"`, enough to run the demo while keeping it isolated.

### The Implementation

The essentials of `website/src/pages/LiveDemo.tsx`:

```ts
const appUrl = `${import.meta.env.BASE_URL}app/index.html`;

const resetSandbox = useCallback(() => {
  setReady(false);
  setIframeKey((k) => k + 1);
}, []);
```

```tsx
<iframe
  key={iframeKey}
  src={appUrl}
  title="sentinel-triage-kit live sandbox"
  onLoad={() => setReady(true)}
  sandbox="allow-scripts allow-same-origin"
  className="h-full w-full border-0"
  data-testid="sandbox-iframe"
/>
```

The demo is served from `app/index.html` under the portal's public path. The reset button does not clear arrays — it bumps the React `key`, which unmounts and remounts the iframe, wiping the app's in-memory state in the most honest way possible. A dropdown on the same page links every tutorial part from `part-00-introduction` to `part-07-browser-embedding` straight into the portal reader.

### The Verification

```bash
grep -n "sandbox=" website/src/pages/LiveDemo.tsx
```

```log
sandbox="allow-scripts allow-same-origin"
```

You should see exactly that sandbox attribute, on the iframe inside `LiveDemo.tsx`. That is the contract between the portal and the bundle you will build in Part 7.

> [!KEY] **Key Concept — One pipeline, three skins.** The same `triage()` pipeline drives the CLI, the tests, and the browser sandbox. Learn it once in TypeScript and you have learned it everywhere.

> [!CARTOON] **Cartoon — The Triage Treadmill.** An analyst is buried under an avalanche of paper alerts while a small robot patiently hands them a highlighter. Lesson: automation does not replace the analyst — it hands them the highlighter.

:::deep-dive
Why is every sample timestamp pinned to 2026-03-14 and every event id deterministic (`auth-001`, `auth-002`, …)? Because reproducibility is a security-engineering value, not just a testing convenience. `scripts/generate-samples.mjs` regenerates the datasets byte-for-byte, so a verification number printed in this series (26 failed passwords, 47 events) is stable across machines, years, and re-runs. Enterprise detection teams work the same way: golden datasets with known answers, so a rule change can be judged against a fixed truth.
:::

:::simulation
Ten-minute sneak peek, optional. Build the CLI and ask it about the technique behind the brute-force sample:

```bash
cd app
npm run build:lib
node dist/cli.js attack --tech T1110.001
```

```json
{
  "id": "T1110.001",
  "name": "Password Guessing",
  "tactic": "Credential Access",
  "url": "https://attack.mitre.org/techniques/T1110/001/"
}
```

That is MITRE ATT&CK — the shared naming system for attack behaviors. By Part 5 you will have produced a full incident report about exactly this technique.
:::

## What You Built and What Is Next

You know the architecture, the repo map, and the 30-test safety net. Next up: Part 1, where you go line by line through `src/parse.ts` — the regex that eats syslog, the event vocabulary, and the JSON-lines readers — and prove each behavior with the real Vitest block for `parseAuthLog`.
