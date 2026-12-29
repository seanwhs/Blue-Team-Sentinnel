<!-- Status: Completed 2026-03-14 | Active: part-06 | Next: part-07 -->

# Part 6 — The AI Advisor: Deterministic Drafts, Validated Remotes, and a Fallback Chain

**Prerequisites:** Part 5 completed (handover report produced) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** ~40 minutes

A report tells you what fired. An advisor drafts what to do about it. `src/advisor.ts` implements two advisors behind one interface: `HeuristicAdvisor`, a deterministic rule-of-thumb drafter that works offline forever, and `RemoteAdvisor`, a thin client for any OpenAI-compatible chat endpoint that validates every response before trusting it. Wrapped around both is `adviseWithFallback` — the promise that advice never depends on a network being up. The advisor drafts; *you* sign.

## What Is the Advisor Layer?

One interface, two implementations, one resolver:

```ts
export interface Advice {
  summary: string;
  priority: Severity;
  steps: string[];
  caveats: string[];
}

export interface TriageAdvisor {
  readonly name: string;
  advise(report: TriageReport): Promise<Advice>;
}
```

An advisor takes the finished `TriageReport` and returns structured, ordered advice. `HeuristicAdvisor` derives it from the report's own fields; `RemoteAdvisor` asks a language model and then makes the model's answer survive schema validation or die trying.

> [!JARGON] **Human-in-the-loop** — a workflow design where automation prepares and recommends but a person holds the decision authority. The kit hard-codes this posture: every advisor output is a draft, and the report's Case Notes already say "the analyst, not the tool, owns the verdict."

## Why Both a Heuristic and a Remote Advisor?

Three reasons the heuristic exists. It is the offline default — sandboxes and air-gapped labs have no endpoint to call. It is the evaluation baseline — deterministic output means you can diff two runs and detect drift. And it is the safety net — when the remote advisor is down, slow, or returns nonsense, triage continues uninterrupted. The remote advisor exists because a language model can synthesize context the heuristics cannot — but only if its output is treated as untrusted input.

## When Should You Wire In the Remote Advisor?

Only when all three hold: the deployment can reach the endpoint over the network, the data being sent may lawfully leave the machine (the whole report text ships in the request body — synthetic samples yes, patient or customer data, think hard), and someone owns reviewing every drafted claim. Otherwise the heuristic advisor is not a compromise; it is the correct configuration.

## How Does the Chain Work?

Four moves: the heuristic drafter, the remote client with timeout and validation, the fallback resolver, and your own mock test proving the chain behaves. Then a CLI-side demo script and the human-in-the-loop checklist.

## Step 1 — HeuristicAdvisor: Determinism as a Feature

### The Target

Walk the heuristic drafter and predict its exact output for the brutus report.

### The Concept

The heuristic reads only what is in the report: worst severity becomes priority; the top three findings become recommended steps (severity, name, count, and the rule's own recommendation); critical or high adds a timeline-confirmation step; then indicator verification and case opening. Zero findings get a hunt-first plan instead. Same input, same output — every time, on every machine.

### The Implementation

```ts
export class HeuristicAdvisor implements TriageAdvisor {
  readonly name = 'heuristic';

  async advise(report: TriageReport): Promise<Advice> {
    const steps: string[] = [];
    const priority = worstSeverity(report);

    if (report.findings.length === 0) {
      steps.push('Record a no-detection note with the ruleset version and data window.');
      steps.push('Schedule a hunt: widen the time window and re-run with a broader ruleset.');
    } else {
      for (const f of report.findings.slice(0, 3)) {
        steps.push(`[${f.severity}] ${f.name} (${f.count} events): ${f.recommendation}`);
      }
      if (priority === 'critical' || priority === 'high') {
        steps.push('Confirm the timeline: correlate successful logins and lateral movement from the same source before containment.');
      }
      steps.push('Verify the indicators against a reputation source before any block.');
      steps.push('Open a case record and attach the triage report as evidence.');
    }

    const summary = report.findings.length === 0
      ? `No detections in ${report.sourceLabel} with the active ruleset; recommend a broader hunt.`
      : `${report.findings.length} finding(s) in ${report.sourceLabel}, worst severity ${priority}; start with the ${report.findings[0]?.name ?? 'top'} finding.`;

    return {
      summary,
      priority,
      steps,
      caveats: [
        'Heuristic advice — derived only from this report, no external context.',
        'Validate indicators and scope before containment actions.',
        'The analyst, not the tool, owns the final call.'
      ]
    };
  }
}
```

### The Verification

Run the advisor over the sample and print the whole `Advice` object:

```bash
cd app
node --input-type=module -e '
import { readFileSync } from "node:fs";
import { parseAuthLog, triage, BUILTIN_RULES, HeuristicAdvisor } from "./dist/index.js";
const report = triage(parseAuthLog(readFileSync("samples/brutus-auth.log", "utf8")), BUILTIN_RULES, "brutus-auth.log");
const advice = await new HeuristicAdvisor().advise(report);
console.log(JSON.stringify(advice, null, 2));
'
```

```json
{
  "summary": "1 finding(s) in brutus-auth.log, worst severity critical; start with the SSH credential brute force finding.",
  "priority": "critical",
  "steps": [
    "[critical] SSH credential brute force (26 events): Confirm the source IP is external, review successful logins from the same IP, then block at the edge and reset affected credentials.",
    "Confirm the timeline: correlate successful logins and lateral movement from the same source before containment.",
    "Verify the indicators against a reputation source before any block.",
    "Open a case record and attach the triage report as evidence."
  ],
  "caveats": [
    "Heuristic advice — derived only from this report, no external context.",
    "Validate indicators and scope before containment actions.",
    "The analyst, not the tool, owns the final call."
  ]
}
```

Four steps for a critical case — the top-three recommendation, the timeline confirmation (because priority is critical), verification, and case opening. Then let the suite's own assertions confirm the invariants:

```bash
npx vitest run -t "heuristic advisor derives"
```

```log
 ✓ tests/pipeline.test.ts > advisor chain > heuristic advisor derives priority and steps from the report

 Test Files  1 passed (1)
      Tests  1 passed | 29 skipped (30)
```

## Step 2 — RemoteAdvisor: Untrusted Output, Validated Hard

### The Target

Understand every guard in the remote client: constructor checks, timeout, HTTP status, and schema validation.

### The Concept

A language model can return anything — prose, apologies, invented indicators, JSON with a stray comma. So `RemoteAdvisor` treats the model as an unreliable employee with good instincts: give it the report and a strict format instruction, then verify the answer before use. Four gates stand between the endpoint and your `Advice`: the constructor refuses to run without endpoint, key, and model; the fetch is armed with an `AbortController` timeout (default 15000 ms); any non-200 throws; and the parsed content must carry a string `summary` plus array `steps` and `caveats`. An out-of-vocabulary `priority` falls back to the report's own worst severity — the model can emphasize, not upgrade.

> [!JARGON] **Timeout** — a maximum wait for a response. Here it is implemented with `AbortController`, the standard browser-and-Node mechanism for cancelling an in-flight fetch. Without it, a hung endpoint hangs your triage.

### The Implementation

```ts
export class RemoteAdvisor implements TriageAdvisor {
  readonly name = 'remote';
  constructor(private readonly config: RemoteAdvisorConfig) {
    if (!config.endpoint || !config.apiKey || !config.model) {
      throw new Error('RemoteAdvisor requires endpoint, apiKey, and model');
    }
  }

  async advise(report: TriageReport): Promise<Advice> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.config.timeoutMs ?? 15000);
    try {
      const res = await fetch(this.config.endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'content-type': 'application/json',
          'authorization': `Bearer ${this.config.apiKey}`
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: [
            { role: 'system', content: `You are a SOC triage assistant. Draft advice for a human analyst. Never invent indicators that are not in the report. ${ADVICE_SCHEMA_HINT}` },
            { role: 'user', content: JSON.stringify(report) }
          ]
        })
      });
      if (!res.ok) throw new Error(`advisor endpoint returned HTTP ${res.status}`);
      const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const content = body.choices?.[0]?.message?.content;
      if (!content) throw new Error('advisor response missing message content');
      const advice = JSON.parse(content) as Partial<Advice>;
      if (typeof advice.summary !== 'string' || !Array.isArray(advice.steps) || !Array.isArray(advice.caveats)) {
        throw new Error('advisor payload failed schema validation');
      }
      const priorities: Severity[] = ['low', 'medium', 'high', 'critical'];
      const priority = priorities.includes(advice.priority as Severity) ? (advice.priority as Severity) : worstSeverity(report);
      return {
        summary: advice.summary,
        priority,
        steps: advice.steps.map(String),
        caveats: advice.caveats.map(String).concat(['Remote AI draft — analyst must verify every claim.'])
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}
```

Note the system prompt's own guardrail — "Never invent indicators that are not in the report" — and the appended caveat on every remote answer: `Remote AI draft — analyst must verify every claim.` Trust is never assumed; it is stamped on.

### The Verification

The suite exercises the remote path with mocks, not a live endpoint — one mock that succeeds, one that fails:

```bash
npx vitest run -t "uses the remote advisor"
```

```log
 ✓ tests/pipeline.test.ts > advisor chain > uses the remote advisor when it succeeds

 Test Files  1 passed (1)
      Tests  1 passed | 29 skipped (30)
```

That test's mock returns `summary: 'Drafted by remote model'` and the chain hands it through untouched with `advisor: 'remote'` — proof the happy path exists without needing a network.

## Step 3 — adviseWithFallback and Your Own Mock Test

### The Target

Write the resolver, then add a dedicated mock test file proving the fallback from first principles.

### The Concept

`adviseWithFallback(report, remote?)` is three lines of policy: if a remote advisor was configured, try it; if it throws for *any* reason — network down, HTTP 503, timeout, malformed payload — swallow the error and answer with the heuristic. Availability must never block triage; degraded advice beats no advice.

### The Implementation

```ts
export async function adviseWithFallback(report: TriageReport, remote?: TriageAdvisor): Promise<{ advice: Advice; advisor: string }> {
  if (remote) {
    try {
      return { advice: await remote.advise(report), advisor: remote.name };
    } catch {
      // fall through to heuristic — availability must never block triage
    }
  }
  const heuristic = new HeuristicAdvisor();
  return { advice: await heuristic.advise(report), advisor: heuristic.name };
}
```

Now add your own test file — `tests/advisor-fallback.test.ts`, new and complete:

```ts
/**
 * Blue Team Sentinel — advisor fallback mock tests
 * SPDX-License-Identifier: MIT
 */
import { describe, expect, it } from 'vitest';
import { adviseWithFallback, HeuristicAdvisor } from '../src/index.js';
import type { Advice, TriageAdvisor, TriageReport } from '../src/index.js';

const tinyReport: TriageReport = {
  generatedAt: '2026-03-14T09:41:00.000Z',
  sourceLabel: 'unit-test',
  stats: { events: 2, bySource: { auth: 2 } },
  findings: [],
  iocs: [],
  narrative: 'no detections'
};

describe('adviseWithFallback', () => {
  it('uses the remote advisor when it succeeds', async () => {
    const remote: TriageAdvisor = {
      name: 'remote',
      advise: (): Promise<Advice> => Promise.resolve({ summary: 'remote draft', priority: 'high', steps: ['review'], caveats: [] })
    };
    const { advice, advisor } = await adviseWithFallback(tinyReport, remote);
    expect(advisor).toBe('remote');
    expect(advice.summary).toBe('remote draft');
  });

  it('falls back to the heuristic advisor when the remote throws', async () => {
    const broken: TriageAdvisor = {
      name: 'remote',
      advise: (): Promise<Advice> => Promise.reject(new Error('HTTP 503'))
    };
    const { advice, advisor } = await adviseWithFallback(tinyReport, broken);
    expect(advisor).toBe('heuristic');
    expect(advice.priority).toBe('low');
    expect(advice.summary).toContain('unit-test');
  });

  it('heuristic advisor is deterministic for identical reports', async () => {
    const a = await new HeuristicAdvisor().advise(tinyReport);
    const b = await new HeuristicAdvisor().advise(tinyReport);
    expect(a).toEqual(b);
  });
});
```

### The Verification

```bash
npx vitest run tests/advisor-fallback.test.ts
```

```log
 ✓ tests/advisor-fallback.test.ts (3 tests) 6ms

 Test Files  1 passed (1)
      Tests  3 passed (3)
```

Your suite now runs 33 tests in total (`npm test` shows `Tests  33 passed (33)`): the original 30 plus these three. The middle test is the heart of the chain — a remote advisor that rejects with `HTTP 503` produces a heuristic answer whose summary names the report's `sourceLabel`, with priority `low` because the mock report has zero findings.

## Step 4 — Make It Runnable and Keep the Human in Charge

### The Target

Add a small demo script that runs the chain from the command line, then adopt the human-in-the-loop checklist.

### The Concept

Everything in the kit is importable from `dist/index.js` after a build, so a five-line script turns the advisor into a daily tool: parse, triage, advise, print — with the chosen advisor named in the output so you always know whose opinion you are reading.

### The Implementation

`scripts/advise.mjs` — a new, complete file:

```js
#!/usr/bin/env node
/**
 * Blue Team Sentinel — advisor demo
 * SPDX-License-Identifier: MIT
 * Runs the fallback advisor chain over any sample the kit can parse.
 * Usage: node scripts/advise.mjs <sample-file> [auth|windows|network]
 */
import { readFileSync } from 'node:fs';
import { parseAuthLog, parseWindowsEvents, parseNetworkEvents, triage, BUILTIN_RULES, adviseWithFallback } from '../dist/index.js';

const [, , input, formatArg] = process.argv;
if (!input) {
  console.error('usage: node scripts/advise.mjs <sample-file> [auth|windows|network]');
  process.exit(1);
}
const text = readFileSync(input, 'utf8');
const format = formatArg ?? (input.endsWith('.jsonl') ? (input.includes('sysmon') ? 'windows' : 'network') : 'auth');
const events = format === 'auth' ? parseAuthLog(text) : format === 'windows' ? parseWindowsEvents(text) : parseNetworkEvents(text);
const report = triage(events, BUILTIN_RULES, input);
const { advice, advisor } = await adviseWithFallback(report);
console.log(`advisor: ${advisor}`);
console.log(JSON.stringify(advice, null, 2));
```

### The Verification

```bash
node scripts/advise.mjs samples/brutus-auth.log
```

```log
advisor: heuristic
{
  "summary": "1 finding(s) in samples/brutus-auth.log, worst severity critical; start with the SSH credential brute force finding.",
  "priority": "critical",
  "steps": [
    "[critical] SSH credential brute force (26 events): Confirm the source IP is external, review successful logins from the same IP, then block at the edge and reset affected credentials.",
    "Confirm the timeline: correlate successful logins and lateral movement from the same source before containment.",
    "Verify the indicators against a reputation source before any block.",
    "Open a case record and attach the triage report as evidence."
  ],
  "caveats": [
    "Heuristic advice — derived only from this report, no external context.",
    "Validate indicators and scope before containment actions.",
    "The analyst, not the tool, owns the final call."
  ]
}
```

The script's format sniffing mirrors the browser demo you will meet in Part 7: `.jsonl` containing `sysmon` goes to the Windows parser, other `.jsonl` to the network parser, everything else to the auth parser. Try `node scripts/advise.mjs samples/telly-exfil.jsonl` — priority `medium`, led by the large-outbound-transfer recommendation.

**The human-in-the-loop checklist.** Before you ever act on advisor output — heuristic or remote — confirm each item:

1. **Know the source.** The script prints `advisor: …`; a ticket should record it too. Heuristic means "derived from this report only"; remote means "a model's draft, verified by nobody yet".
2. **Check every claim against evidence.** Each `steps` entry should trace to a finding, an event id, or an indicator in the report. If a step references something the report does not contain, discard the step — that guardrail is printed in the system prompt for a reason.
3. **Verify indicators externally.** "Verify the indicators against a reputation source before any block" is a built-in step for both advisors — do it before any firewall or mail-filter action.
4. **Respect the data boundary.** The remote advisor ships the entire report body to an external endpoint. Synthetic samples are fine; anything with real personal or customer data needs a data-governance decision first (in a Singapore regulated-industry context, that means your PDPA and MAS TRM obligations — the same caution applies under any jurisdiction's rules).
5. **Own the verdict.** The report's Case Notes say "analyst decision pending". Your signature — not the advisor's confidence — closes that line.
6. **Keep the fallback exercised.** The mock test you wrote in Step 3 is the contract that triage survives an AI outage. Keep it in the suite when you refactor.

> [!KEY] **Key Concept — Advice Is a Draft.** `Advice` has `caveats` as a required field, and both implementations ship with "the analyst owns the final call" baked in. The kit's architecture makes the human-in-the-loop posture impossible to accidentally skip.

> [!PITFALL] **Pitfall Trap — The Fluent Detour.** A remote model can write a beautiful, confident, entirely invented remediation step ("rotate the KDC service account" for an SSH case). Schema validation checks structure, not truth. Fluency is not evidence — that is why the priority upgrade path is closed and the caveat is appended automatically.

> [!CARTOON] **Cartoon — The Intern's Memo.** An AI robot hands the analyst a crisp, well-formatted memo; the analyst reads it, then holds it up against the actual log book, line by line, before signing. Lesson: the draft costs seconds; the verification is the job.

:::deep-dive
Why is the fallback silent (`catch {}`) rather than logging the remote error? Because triage is a latency-sensitive path, and the resolver's contract is "always return usable advice" — the *caller* already sees `advisor: 'heuristic'` in the result, which is the honest disclosure. If you deploy this for real, a metrics hook around the catch (counting fallback events per hour) is the first thing to add: a rising fallback rate is itself a detection-worthy signal about your infrastructure.
:::

## What You Built and What Is Next

The kit now has an opinion layer with the right shape: deterministic advice that works offline, remote advice that survives validation or dies trying, a chain that never blocks on availability, a mock-tested contract, and a checklist that keeps a human sovereign. Next up: Part 7 — the last build part. You bundle the whole pipeline into a browser app with Vite, embed it in the portal behind a sandboxed iframe, and make the demo your portfolio's front door.
