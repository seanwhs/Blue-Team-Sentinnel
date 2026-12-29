<!-- Status: Completed 2026-03-14 | Active: part-04 | Next: part-05 -->

# Part 4 — The Triage Pipeline: stats, Findings, IOCs, and the Narrative Report

**Prerequisites:** Parts 0–3 completed (custom rules run through the CLI) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** ~40 minutes

Four modules feed one assembly line: `src/triage.ts` orchestrates stats, findings, and indicators into a `TriageReport`, and `src/report.ts` renders that report as the markdown document a human hands to another human. In this part you trace both files, then run the pipeline over the brute-force sample and read the complete JSON — 47 events, one critical finding, 26 failed-password matches.

## What Is the Triage Pipeline?

`triage()` is a single function with a simple signature and a lot of honesty packed inside:

```ts
export function triage(events: LogEvent[], rules: DetectionRule[], sourceLabel: string): TriageReport;
```

It returns `TriageReport`: `generatedAt`, `sourceLabel`, `stats`, sorted `findings`, deduplicated `iocs`, and a `narrative` — a 3–6 sentence executive summary in markdown.

> [!JARGON] **Triage report** — the structured first impression of a dataset: scope, notable detections, indicators, and recommended next steps. It is the artifact a shift analyst produces; the case handler decides what happens next.

## Why a Structured Report Instead of Just Console Output?

Because investigations outlive terminals. A `TriageReport` object can be JSON-dumped for another tool, rendered as markdown for a handover, fed to an advisor (Part 6), or embedded in a browser sandbox (Part 7) — all without re-parsing a single log line. The structure is the interface; the markdown is just its friendliest projection.

## When Does the Pipeline Run?

Every time. The CLI runs it on `triage`, the tests assert against it in the `triage + report end-to-end` block, and the browser demo calls the same function in-memory. One pipeline everywhere is what makes the 30-test safety net meaningful.

## How Does It Assemble the Report?

Five moves: compute stats, run detections, deduplicate indicators into a map, generate the narrative, and render markdown. You will implement each as a step, with a live peek at intermediate values, then the full JSON capstone.

## Step 1 — buildStats: Scope Before Opinions

### The Target

Count events, break them down by source, and record the time window.

### The Concept

Every good triage starts with scope: how much data, from where, covering when. `buildStats` walks the events once, tallying `bySource` and tracking the earliest and latest ISO timestamps by simple string comparison — which works precisely because ISO-8601 sorts chronologically. One guard shows the kit's honesty: if every event parsed to the epoch sentinel, no time range is claimed at all.

> [!JARGON] **Time range / window** — the first-to-last timestamp span of your evidence. Every threshold rule in Part 3 was implicitly scoped to this window.

### The Implementation

```ts
const SEVERITY_ORDER: Severity[] = ['critical', 'high', 'medium', 'low'];

function worstSeverity(findings: Finding[]): Severity {
  for (const s of SEVERITY_ORDER) {
    if (findings.some((f) => f.severity === s)) return s;
  }
  return 'low';
}

function buildStats(events: LogEvent[]): TriageStats {
  const bySource: Record<string, number> = {};
  let first: string | undefined;
  let last: string | undefined;
  for (const ev of events) {
    bySource[ev.source] = (bySource[ev.source] ?? 0) + 1;
    if (!first || ev.ts < first) first = ev.ts;
    if (!last || ev.ts > last) last = ev.ts;
  }
  const stats: TriageStats = { events: events.length, bySource };
  if (first && last && first !== '1970-01-01T00:00:00.000Z') stats.timeRange = { first, last };
  return stats;
}
```

### The Verification

The CLI was built in Part 2, so you can peek at the stats for the brute-force sample directly:

```bash
cd app
node --input-type=module -e '
import { readFileSync } from "node:fs";
import { parseAuthLog, triage, BUILTIN_RULES } from "./dist/index.js";
const report = triage(parseAuthLog(readFileSync("samples/brutus-auth.log", "utf8")), BUILTIN_RULES, "brutus-auth.log");
console.log(JSON.stringify(report.stats, null, 2));
'
```

```json
{
  "events": 47,
  "bySource": {
    "auth": 47
  },
  "timeRange": {
    "first": "2026-03-14T09:00:07.000Z",
    "last": "2026-03-14T09:05:47.000Z"
  }
}
```

47 non-empty lines, all `auth` source, a five-minute-forty-second evidence window — that matches Part 1's line count exactly.

## Step 2 — Findings and the IOC Map

### The Target

Assemble `triage()`'s middle: rule findings from `runDetections`, then indicators deduplicated across every event's raw text.

### The Concept

Findings come straight from Part 3's engine — no re-sorting needed, the engine's severity-then-count-then-id order stands. Indicators take a different route: `extractIocs` runs per event over `ev.raw`, and a `Map` keyed on `kind:value` lowercased keeps the *first* sighting of each indicator. Because extraction is per-event (not per-file like the `ioc` CLI command), the output order follows event order — that is why the report's indicator table can list `ip` before `url` even though `extractIocs` prefers URLs internally.

### The Implementation

```ts
export function triage(events: LogEvent[], rules: DetectionRule[], sourceLabel: string): TriageReport {
  const findings = runDetections(events, rules);
  const iocMap = new Map<string, Ioc>();
  for (const ev of events) {
    for (const ioc of extractIocs(ev.raw)) {
      const key = `${ioc.kind}:${ioc.value.toLowerCase()}`;
      if (!iocMap.has(key)) iocMap.set(key, ioc);
    }
  }
  return {
    generatedAt: new Date().toISOString(),
    sourceLabel,
    stats: buildStats(events),
    findings,
    iocs: [...iocMap.values()],
    narrative: buildNarrative(sourceLabel, findings, events.length)
  };
}
```

### The Verification

Peek at findings and indicators together:

```bash
node --input-type=module -e '
import { readFileSync } from "node:fs";
import { parseAuthLog, triage, BUILTIN_RULES } from "./dist/index.js";
const report = triage(parseAuthLog(readFileSync("samples/brutus-auth.log", "utf8")), BUILTIN_RULES, "brutus-auth.log");
for (const f of report.findings) {
  console.log(`${f.severity}\t${f.ruleId}\t${f.count}\t${f.eventIds.length} of ${f.count} ids listed\t${f.techniqueId}`);
}
console.log("iocs:", report.iocs.map((i) => `${i.kind}:${i.value}`).join(", "));
'
```

```log
critical	SSH-BRUTE-001	26	25 of 26 ids listed	T1110.001
iocs: ip:65.2.161.68, url:http://cdn-updates.example/s.sh, domain:cdn-updates.example, domain:s.sh
```

Read that first line carefully — it encodes two real facts. The densest window contains all **26** failed-password events (from 09:00:07 to 09:03:52, only 225 seconds apart, well inside the 600-second window for the single source IP `65.2.161.68`). But `eventIds` lists **25 of 26**: the `Finding` interface caps the evidence list at 25 ids (`fired.slice(0, 25)`), so `auth-035` — the last failure — is counted but not listed. Count and evidence list are different promises, and now you know exactly where each is made.

The four indicators also tell a story: the attacker IP, the staging URL, the staging domain — and `s.sh`, a naive-extraction artifact the URL path contributed as a "domain". Part 5 interprets all four.

## Step 3 — buildNarrative: Words a Human Can Forward

### The Target

Generate the executive summary: one paragraph, worst severity, top three findings, first recommendation.

### The Concept

The narrative is written for a reader with thirty seconds. It states scope (label and event count), the finding count and worst severity, names the top items as bold markdown with their counts and technique ids, and closes with the first finding's recommendation. There is also a zero-findings branch with an important sentence: *absence of detections is not absence of compromise*.

### The Implementation

```ts
function buildNarrative(sourceLabel: string, findings: Finding[], eventCount: number): string {
  const lines: string[] = [];
  if (findings.length === 0) {
    lines.push(
      `Triage of **${sourceLabel}** (${eventCount} events) surfaced no detections with the active ruleset.`,
      'Absence of detections is not absence of compromise: broaden rules, add telemetry, or escalate to hunting.'
    );
    return lines.join(' ');
  }
  const worst = worstSeverity(findings);
  const top = findings.slice(0, 3).map((f) => `**${f.name}** (${f.count}×, ${f.severity}, ${f.techniqueId})`);
  lines.push(
    `Triage of **${sourceLabel}** (${eventCount} events) produced ${findings.length} finding${findings.length === 1 ? '' : 's'}, worst severity **${worst}**.`,
    `Top items: ${top.join('; ')}.`
  );
  const first = findings[0];
  if (first) lines.push(`Immediate attention: ${first.recommendation}`);
  return lines.join(' ');
}
```

### The Verification

Print the narrative for the sample:

```bash
node --input-type=module -e '
import { readFileSync } from "node:fs";
import { parseAuthLog, triage, BUILTIN_RULES } from "./dist/index.js";
const report = triage(parseAuthLog(readFileSync("samples/brutus-auth.log", "utf8")), BUILTIN_RULES, "brutus-auth.log");
console.log(report.narrative);
'
```

```log
Triage of **brutus-auth.log** (47 events) produced 1 finding, worst severity **critical**. Top items: **SSH credential brute force** (26×, critical, T1110.001). Immediate attention: Confirm the source IP is external, review successful logins from the same IP, then block at the edge and reset affected credentials.
```

Word for word what a shift lead needs: scope, count, worst severity, the top finding with its ATT&CK id, and the next action.

## Step 4 — renderMarkdownReport: The Handover Document

### The Target

Know every section the renderer emits and in what order.

### The Concept

`renderMarkdownReport` turns the report object into a fixed-section markdown document: title and generation note, Executive Summary (the narrative), Scope (stats as a table), Findings (a summary table plus one detail block per finding with a fenced log excerpt capped at 400 characters), Indicators (up to 40 in the table, with an explicit *…and N more* line beyond), and Case Notes that hand the verdict decision back to the analyst. Fixed sections are a reviewability feature: a colleague who has read one kit report has read them all.

### The Implementation

```ts
export function renderMarkdownReport(report: TriageReport): string {
  const L: string[] = [];
  L.push(`# Triage Report — ${report.sourceLabel}`);
  L.push('');
  L.push(`_Generated ${report.generatedAt} by sentinel-triage-kit. Sample/laboratory data must be verified before any blocking action._`);
  L.push('');
  L.push('## Executive Summary');
  L.push('');
  L.push(report.narrative);
  L.push('');
  L.push('## Scope');
  L.push('');
  L.push(`| Metric | Value |`);
  L.push(`| --- | --- |`);
  L.push(`| Events | ${report.stats.events} |`);
  for (const [src, n] of Object.entries(report.stats.bySource).sort()) {
    L.push(`| Events (${src}) | ${n} |`);
  }
  if (report.stats.timeRange) {
    L.push(`| Window (UTC) | ${report.stats.timeRange.first} → ${report.stats.timeRange.last} |`);
  }
  L.push('');
  L.push('## Findings');
  L.push('');
  if (report.findings.length === 0) {
    L.push('_No detections fired with the active ruleset._');
  } else {
    L.push(`| Severity | Finding | Count | ATT&CK | Rule |`);
    L.push(`| --- | --- | --- | --- | --- |`);
    for (const f of report.findings) {
      L.push(`| ${f.severity} | ${f.name} | ${f.count} | [${f.techniqueId}](${f.mitreUrl}) | ${f.ruleId} |`);
    }
    L.push('');
    for (const f of report.findings) {
      L.push(`### ${f.name} (${f.ruleId}, ${f.severity})`);
      L.push('');
      L.push(f.description);
      L.push('');
      if (f.exemplar) {
        L.push('```log');
        L.push(f.exemplar.slice(0, 400));
        L.push('```');
        L.push('');
      }
      L.push(`**Recommended next step:** ${f.recommendation}`);
      L.push('');
    }
  }
  L.push('## Indicators');
  L.push('');
  if (report.iocs.length === 0) {
    L.push('_No indicators extracted._');
  } else {
    L.push(`| Kind | Value | Context |`);
    L.push(`| --- | --- | --- |`);
    for (const i of report.iocs.slice(0, 40)) {
      L.push(`| ${i.kind} | ${i.value} | ${i.context ?? ''} |`);
    }
    if (report.iocs.length > 40) L.push(`_…and ${report.iocs.length - 40} more._`);
  }
  L.push('');
  L.push('## Case Notes');
  L.push('');
  L.push('- Evidence preserved: the events and the generated report file.');
  L.push('- Verdict: _analyst decision pending — this report does not make the final call._');
  L.push('- Next review: after containment/eradication actions complete.');
  L.push('');
  return L.join('\n');
}
```

### The Verification

```bash
npx vitest run -t "renders a markdown report"
```

```log
 ✓ tests/pipeline.test.ts > triage + report end-to-end over samples > renders a markdown report with required sections

 Test Files  1 passed (1)
      Tests  1 passed | 29 skipped (30)
```

The test asserts all six section headers (`# Triage Report`, `## Executive Summary`, `## Scope`, `## Findings`, `## Indicators`, `## Case Notes`) and that the document contains `T1110.001`.

## Step 5 — Capstone: The Full Report as JSON

### The Target

Run the complete pipeline through the CLI and read every field of the real output.

### The Concept

`node dist/cli.js triage --input … --json` pretty-prints the entire `TriageReport` with `JSON.stringify(report, null, 2)`. Without `--json` the same command prints the markdown report instead; with `--report file.md` it also writes the file and notes it on stderr.

### The Implementation

```bash
node dist/cli.js triage --input samples/brutus-auth.log --json
```

### The Verification

```json
{
  "generatedAt": "2026-03-14T10:02:33.117Z",
  "sourceLabel": "samples/brutus-auth.log",
  "stats": {
    "events": 47,
    "bySource": {
      "auth": 47
    },
    "timeRange": {
      "first": "2026-03-14T09:00:07.000Z",
      "last": "2026-03-14T09:05:47.000Z"
    }
  },
  "findings": [
    {
      "ruleId": "SSH-BRUTE-001",
      "name": "SSH credential brute force",
      "description": "Repeated failed SSH password attempts for the same source address within a sliding window.",
      "severity": "critical",
      "tactic": "Credential Access",
      "techniqueId": "T1110.001",
      "mitreUrl": "https://attack.mitre.org/techniques/T1110/001/",
      "count": 26,
      "eventIds": [
        "auth-001", "auth-003", "auth-004", "auth-005", "auth-007",
        "auth-008", "auth-009", "auth-011", "auth-012", "auth-013",
        "auth-015", "auth-016", "auth-017", "auth-019", "auth-020",
        "auth-021", "auth-023", "auth-024", "auth-025", "auth-027",
        "auth-028", "auth-029", "auth-031", "auth-032", "auth-033"
      ],
      "exemplar": "Mar 14 09:00:07 sentinel-web-01 sshd[2000]: Failed password for invalid user admin from 65.2.161.68 port 44210 ssh2",
      "recommendation": "Confirm the source IP is external, review successful logins from the same IP, then block at the edge and reset affected credentials."
    }
  ],
  "iocs": [
    {
      "kind": "ip",
      "value": "65.2.161.68"
    },
    {
      "kind": "url",
      "value": "http://cdn-updates.example/s.sh"
    },
    {
      "kind": "domain",
      "value": "cdn-updates.example"
    },
    {
      "kind": "domain",
      "value": "s.sh"
    }
  ],
  "narrative": "Triage of **samples/brutus-auth.log** (47 events) produced 1 finding, worst severity **critical**. Top items: **SSH credential brute force** (26×, critical, T1110.001). Immediate attention: Confirm the source IP is external, review successful logins from the same IP, then block at the edge and reset affected credentials."
}
```

Only `generatedAt` differs — it is your machine's clock at run time. Everything else is deterministic. Check the details against your new knowledge: `eventIds` skips the invalid-user companion lines (`auth-002`, `auth-006`, …) because the rule pattern `Failed password` does not match them, and stops at `auth-033` because of the 25-id evidence cap. The `iocs` order is per-event first-sighting: the attacker IP appears in `auth-001`, the staging URL and domains only in the sudo line `auth-046`.

> [!KEY] **Key Concept — One Finding, Two Layers of Evidence.** `count: 26` is the analytic claim (the densest window had 26 matches); `eventIds` is the auditable trail (first 25 ids so a reviewer can re-open each line). A good finding always carries both.

> [!PITFALL] **Pitfall Trap — Count Versus Listed.** It is tempting to quote `eventIds.length` as the match count in a ticket. It is 25 here, the count is 26. Always quote `count`; use `eventIds` for navigation.

> [!CARTOON] **Cartoon — The Executive Summary.** A manager reads one bold sentence and nods; behind the sentence stands a tower of 47 log lines holding it up like acrobats. Lesson: the narrative is the visible tip — the structure beneath is what makes it trustworthy.

:::deep-dive
Why deduplicate indicators in a `Map` keyed `kind:value` instead of a `Set` of objects? Because the first sighting's *context* is worth keeping: `extractIocs` labels private IPs with `private RFC1918/loopback`, and the map's insert-only-first policy preserves whichever occurrence carried the richer annotation. Map-with-key is the smallest structure that gives dedup plus provenance in one pass.
:::

:::simulation
Run the remaining samples through the same one-liner peek and predict before printing: `telly-exfil.jsonl` (30 events, `NET-EXFIL-BIG-OUT-001` at count 30 — all 30 rows carry bytes_out of 2.4–4.0 MB for one source within 29 minutes), `webshell-portscan.jsonl` (31 events, `NET-CONN-BURST-001` at count 30 — the sweep from `10.251.96.4` plus one reverse connection from `10.251.96.5` that does not stack), and `unit42-sysmon.jsonl` (6 events, `WIN-SUSPECT-RAS-001` count 6 and `WIN-NEW-SERVICE-001` count 1). Then verify against `npx vitest run -t "end-to-end over samples"` — six tests, all green, because these are exactly the assertions the suite makes.
:::

## What You Built and What Is Next

The conveyor belt is complete: stats scope the evidence, findings rank the threats, the IOC map lists the loot, the narrative speaks human, and the renderer ships markdown. Next up: Part 5 — the payoff. You run the full CLI investigation of `brutus-auth.log` like a shift analyst: triage, indicators, ATT&CK lookup, the compromise story behind the 26 failures, and the finished handover report.
