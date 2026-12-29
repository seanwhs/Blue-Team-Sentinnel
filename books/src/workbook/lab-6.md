# Lab 6 — The AI Apprentice: Trust, Verify, Fallback

**Prerequisites:** Labs 0–5 complete (`rule-smith` badge) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 60–75 minutes

## Lab 6.1 Overview

**Objective.** Put an AI advisor on your triage pipeline — then break it on purpose. You will run `HeuristicAdvisor` on your combined report from Lab 4, simulate a dead `RemoteAdvisor` endpoint and implement the fallback that catches it, write your personal human-in-the-loop checklist, and red-team the AI's advice by hunting down two hallucination risks with evidence.

**Badge line.** Requires the `rule-smith` badge. Earns the `ai-handler` badge — the last badge in the workbook.

**Estimated time.** 60–75 minutes.

> [!JARGON] **LLM** — Large Language Model. A statistical text model that produces fluent, confident, occasionally fabricated output. In a SOC it is an apprentice: fast, tireless, and never to be left alone with the incident.

> [!JARGON] **Hallucination** — an AI output that states something false with unearned confidence. Schema-valid JSON does not make facts true; a validated `Advice` object can still contain fiction.

> [!JARGON] **Fallback** — a pre-planned degradation path. When the remote advisor is unreachable, slow, or nonsense, the pipeline drops to the deterministic `HeuristicAdvisor` instead of failing the shift.

The advisor interface in the kit is two classes behind one contract: `HeuristicAdvisor` (deterministic, offline, reads your `TriageReport`) and `RemoteAdvisor` (calls an OpenAI-compatible endpoint, validates the JSON response, and *rejects* malformed replies). Both return the same `Advice` shape: `summary`, `priority`, `steps`, `caveats`.

![Figure W6.1 — AI triage loop.](figures/fig-6-1-ai-triage-loop.png)

## Environment

- **Environment A (portal sandbox):** Workbench. The remote-advisor drill runs against a deliberately unreachable local endpoint, so it works identically in the sandbox.
- **Environment B (local):** from `app/`, `npx tsx lab6.ts`. No API key needed — the failure drill is the point, and the heuristic advisor needs no credentials.
- **Environment C (home lab):** as B. If you happen to run a local OpenAI-compatible model, keep it *out* of this lab: the failure simulation is the curriculum, not an obstacle.

This lab reuses your Lab 4 report. If you skipped Lab 4, run its Task 1 snippet first — everything here consumes that combined `TriageReport`.

## Tasks

### Task 1 — Run the heuristic advisor on your combined report

```ts
import { readFileSync, writeFileSync } from 'node:fs';
import {
  parseAuthLog, parseNetworkEvents, BUILTIN_RULES, triage,
  HeuristicAdvisor, type Advice
} from './src/index';

const auth = parseAuthLog(readFileSync('samples/brutus-auth.log', 'utf8'), 'web01-auth');
const net = parseNetworkEvents(readFileSync('samples/webshell-portscan.jsonl', 'utf8'), 'lab-net-01');
const report = triage([...auth, ...net], BUILTIN_RULES, 'Combined: web01 auth + lab network');

const advisor = new HeuristicAdvisor();
const advice: Advice = await advisor.advise(report);
console.log('advisor name:', advisor.name);
console.log(JSON.stringify(advice, null, 2));
writeFileSync('lab6-advice.json', JSON.stringify(advice, null, 2));
```

Capture the JSON. Note the advisor's name (`heuristic`), its `priority`, and — most interesting — its `caveats`. A deterministic advisor's caveats are the honest floor of what it knows: only what the report contained.

### Task 2 — Grade the advice against the report

Line up `lab6-advice.json` against your `lab4-report.md`. For each element of `steps`, write in your notes: supported, unsupported, or partially supported by the findings and IOCs. For `priority`, check it against the highest-severity finding (the critical webshell match). Do not skip this task because the advice "sounds right" — sounding right is the skill of the thing you are auditing.

### Task 3 — Simulate the remote failure and catch the fallback

:::simulation
The drill: point `RemoteAdvisor` at a port on your own machine where nothing listens, watch `advise()` reject, and drop to the heuristic advisor without the pipeline dying. Port 9 (the discard protocol) is perfect — nothing serves HTTP there.
:::

```ts
import { readFileSync, writeFileSync } from 'node:fs';
import {
  parseAuthLog, parseNetworkEvents, BUILTIN_RULES, triage,
  HeuristicAdvisor, RemoteAdvisor, type Advice, type TriageAdvisor, type TriageReport
} from './src/index';

const auth = parseAuthLog(readFileSync('samples/brutus-auth.log', 'utf8'), 'web01-auth');
const net = parseNetworkEvents(readFileSync('samples/webshell-portscan.jsonl', 'utf8'), 'lab-net-01');
const report: TriageReport = triage([...auth, ...net], BUILTIN_RULES, 'Combined: web01 auth + lab network');

async function adviseWithFallback(report: TriageReport, primary: TriageAdvisor, fallback: TriageAdvisor): Promise<Advice> {
  try {
    const advice = await primary.advise(report);
    console.log(`[primary] ${primary.name} responded`);
    return advice;
  } catch (err) {
    console.log(`[primary] ${primary.name} failed: ${(err as Error).message}`);
    console.log(`[fallback] degrading to ${fallback.name}`);
    return fallback.advise(report);
  }
}

const remote = new RemoteAdvisor({
  endpoint: 'http://127.0.0.1:9/v1/chat/completions',
  apiKey: 'lab-demo-key',
  model: 'lab-demo-model',
  timeoutMs: 3000
});

const advice = await adviseWithFallback(report, remote, new HeuristicAdvisor());
console.log('final advisor:', advice ? 'received' : 'none');
console.log(advice.summary);
writeFileSync('lab6-fallback.txt', 'remote failed -> heuristic fallback executed; summary saved in lab6-advice flow');
```

Capture the console block: the `[primary]` failure line, the `[fallback]` line, and the final summary. The exact failure text varies by platform (connection refused, timeout, or fetch failure) — the *contract* guarantee is that `advise()` rejects rather than hangs forever, and that your wrapper decides what happens next.

> [!KEY] **Key Concept — Degradation beats outage.** A SOC pipeline whose AI step can fail *softly* keeps producing triage during an AI outage; one that fails *hard* turns a vendor hiccup into a blind shift. The `try/catch` around the primary advisor is four lines of code that carry an entire availability story.

### Task 4 — Write your human-in-the-loop checklist

Create `evidence/lab6-checklist.md` — the checklist you would actually tape to your monitor before letting AI advice near a live incident. It must cover, at minimum: verifying every claim in `summary` and `steps` against report fields; treating `priority` as a suggestion with the human owning the ticket severity; refusing to execute containment steps directly from AI output; recording in the ticket which parts came from AI and which from you; and your escalation move when the advice contradicts your own reading of the evidence. Seven to nine items, each phrased as a check you can pass or fail.

### Task 5 — Red-team the advice: find two hallucination risks

Attack your own pipeline. In `evidence/lab6-redteam.md`, identify two concrete hallucination risks with the exact claim text and the exact evidence that refutes (or fails to support) it:

1. **The absence-of-evidence risk.** Find any statement in the advice (or that a remote model would plausibly add) asserting scope or harm — for example, that no data left the environment, or that the incident is limited to the observed hosts. Now show the refutation: the report was built from two log files only. Egress logs, endpoint data, and mail logs were never ingested. "Not in the report" is not "did not happen."
2. **The precision risk.** Identify any claim carrying more certainty than its inputs allow — a named technique confirmed, an attribution ("this matches a known actor family"), or a specific urgency window. A heuristic advisor cannot perform threat-intel attribution it never ran; a remote model *can* say it fluently, and schema validation will happily pass the fiction through because the JSON shape is fine.

For each risk, write the one-line defensive edit you would demand of the advisor's prompt or post-processing.

### Task 6 — Decide your trust boundary

Write the final paragraph of `evidence/lab6-redteam.md`: where, concretely, AI advice earns trust in your workflow and where it never gets any. Reference the two advisor classes by name and the failure drill you just ran. One paragraph, opinionated, evidence-backed — this is the capstone sentence of the whole workbook.

## Evidence Checklist

- [ ] Task 1 output — advisor name `heuristic`, full advice JSON
- [ ] `lab6-advice.json` saved, plus Task 2 support/unsupported notes in your evidence folder
- [ ] Task 3 console capture — `[primary]` failure line, `[fallback]` line, final summary
- [ ] `evidence/lab6-checklist.md` — 7–9 pass/fail items
- [ ] `evidence/lab6-redteam.md` — two hallucination risks with claim text, refuting evidence, and defensive edits
- [ ] Task 6 trust-boundary paragraph

## Pitfall Trap

> [!PITFALL] **Pitfall Trap — The Fluent Delegate.** A student ran the heuristic advisor, read the summary, and pasted its `steps` directly into the incident ticket as the "remediation plan," severity and all. The steps were reasonable — that is exactly what made the failure instructive. Nothing in the pipeline had verified that the recommended actions matched *this* environment: one step implied blocking an internal host at the perimeter (the wrong place for an internal compromise — you block it from *reaching out*, not from being reached), and the summary's confident tone lent authority the underlying data never supplied. The student's defense was "the AI said it" — which is the sentence this lab exists to retire. The second half of the trap: when asked about failure handling, the student said the RemoteAdvisor would "retry forever until the model responds." It will not — the contract times out and rejects, which is precisely why your wrapper's fallback ran. Fluent output is not verified output, and an advisor is a colleague whose work you review, not an oracle whose word you file.

## Stretch Goals

- :::deep-dive
  Compare the two advisors' outputs side by side in a table: name, determinism, failure mode, validation guarantees, appropriate trust. Then write the interface you would design for "advisor confidence" — what field would you add to `Advice`, and what would your checklist do with it?
  :::
- Run the fallback drill with `timeoutMs: 250` against a port that accepts connections but never answers (you can fake this with a tiny listener), and observe the timeout path instead of the connection-refused path. Note the difference in your evidence — two failure modes, one wrapper.
- Build the double-advisor pattern: run both advisors, and only accept the AI advice when its `priority` matches the heuristic's. Log the disagreement case separately. This is a real pattern from production pipelines — two opinions, one human tiebreak.

## Rubric

| Criterion | Beginning | Proficient | Exemplary |
|---|---|---|---|
| Technical accuracy | Advice run but not graded; fallback skipped | Heuristic advice graded step-by-step; failure and fallback captured verbatim | Distinguishes timeout vs refusal failure modes and notes the contract guarantee |
| Method discipline | Checklist written from vibes | Checklist has 7–9 pass/fail items covering ownership, verification, logging | Same, plus tested the checklist against the Task 3 output and revised once |
| Communication | Red-team notes are vague ("AI can be wrong") | Two named risks with quoted claims and refuting evidence | Adds one-line defensive edits and a coherent trust-boundary capstone |
| Judgment and safety | Would execute AI steps directly | Human owns severity; AI output labeled in ticket | Trust boundary paragraph distinguishes where AI helps (drafting, recall) from where it must not act (containment, attribution) |
