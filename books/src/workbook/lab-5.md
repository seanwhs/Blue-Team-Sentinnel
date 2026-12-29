# Lab 5 — Write Detection Rules That Earn Their Keep

**Prerequisites:** Labs 0–4 complete (`case-builder` badge) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 75–90 minutes

## Lab 5.1 Overview

**Objective.** Graduate from using rules to writing them. You will author two `DetectionRule` JSON rules — one for Windows service installation (Event ID 7045) over a Sysmon-style file, one threshold-based SSH brute-force rule over the auth log — validate both with `loadRules` (including a deliberately broken rule to see the rejection), run them with `runDetections`, and do a false-positive review on the matches you get.

**Badge line.** Requires the `case-builder` badge. Earns the `rule-smith` badge.

**Estimated time.** 75–90 minutes — split naturally into authoring and review halves.

> [!JARGON] **Detection rule** — a small, declarative contract: match this pattern in this field, group this way, alert with this severity and this recommended action. Good rules are readable by humans first and machines second.

> [!JARGON] **Event ID 7045** — the Windows event logged when a new service is installed on a host. Services start automatically, often with system privileges, which makes service creation one of the most-abused persistence mechanisms on Windows.

> [!JARGON] **False positive (FP)** — a rule match on benign activity. False negatives are silent failures; false positives are noisy taxes. Rule review is the art of paying less tax without going blind.

> [!KEY] **Key Concept — Rules are contracts, not spells.** A rule that cannot be read aloud — "when a new service event appears, and the installer path is user-writable, alert high and check the path" — cannot be tuned, defended, or trusted. Every field you set in Task 3 is a clause of that contract: `field` narrows the audience, `pattern` states the condition, `threshold` states the patience, and `recommendation` tells the next human what to do.

The Windows sample, `samples/unit42-sysmon.jsonl`, is *sample data*: twelve synthetic JSON-line events from workstation `FIN-WS-04` on 2026-03-14, tracing a double-extension installer from download to service persistence — with one deliberately benign service installation planted for your FP review.

![Figure W5.1 — Rule anatomy.](figures/fig-5-1-rule-anatomy.png)

## Environment

- **Environment A (portal sandbox):** Workbench; the Sysmon-style file is preloaded.
- **Environment B (local):** from `app/`, `npx tsx lab5.ts`; save the rules JSON to `lab5-rules.json` in the `app/` directory. CLI cross-check: `node dist/cli.js triage --input samples/unit42-sysmon.jsonl --format windows --rules lab5-rules.json --report lab5-report.md`.
- **Environment C (home lab):** as B; the stretch goal replays your rule against a real Windows VM's event channel.

## Tasks

### Task 1 — Meet the Windows sample

```bash
head -3 samples/unit42-sysmon.jsonl
grep -c "7045" samples/unit42-sysmon.jsonl
```

Each line is one JSON event. Notice the `EventID` field and its neighbors (`ServiceName`, `ImagePath` for service events; `Image`, `CommandLine` for process events). The grep count will be larger than the number of 7045 events — some lines mention `7045` in other fields. That mismatch is your first lesson in why *field-scoped* matching beats substring matching. Record both numbers.

### Task 2 — Parse with `parseWindowsEvents`

```ts
import { readFileSync } from 'node:fs';
import { parseWindowsEvents } from './src/index';

const events = parseWindowsEvents(readFileSync('samples/unit42-sysmon.jsonl', 'utf8'), 'fin-ws-04');
console.log('events:', events.length);
const svc = events.filter(e => e.fields.EventID === '7045');
for (const e of svc) {
  console.log(`${e.id} ${e.ts} service=${e.fields.ServiceName} path=${e.fields.ImagePath}`);
}
```

Expected: 12 events, and two 7045 lines printed — `PhotoFaxSvc` with an `ImagePath` buried in a user profile, and `TaxPrintSvc` with a `C:\Windows\System32` path. Same event id, very different risk. That contrast is the raw material of your false-positive review later.

### Task 3 — Author rule one: the 7045 detector

Write `lab5-rules.json` with your first rule. Match the contract exactly — every field from `id` through `recommendation`:

```json
[
  {
    "id": "WIN-SVC-7045-001",
    "name": "New Windows service installed (EventID 7045)",
    "description": "Flags service installation events; installers that register a service from a user-writable path are a classic persistence move.",
    "severity": "high",
    "tactic": "Persistence",
    "techniqueId": "T1543.003",
    "field": "EventID",
    "pattern": "^7045$",
    "recommendation": "Validate the service binary path and publisher; quarantine the host if the image path is user-writable."
  }
]
```

Note the two field-scoping choices you just made: `field: 'EventID'` (match only that field, not the whole raw JSON) and `pattern: '^7045$'` (anchored, so it cannot match `17045` or a port number `70450`). Explain both choices in one sentence each in your evidence notes.

### Task 4 — Author rule two: the threshold brute-force rule

Add the second rule to the same file. This one is field-wide (the auth log's raw line is fine to match) and uses `threshold` with grouping — the pattern you tuned yourself in Lab 1:

```json
[
  {
    "id": "SSH-BRUTE-CUSTOM-001",
    "name": "SSH credential brute force (8 in 10 minutes)",
    "description": "Fires when one source IP logs 8 or more failed SSH passwords within a 10-minute window.",
    "severity": "high",
    "tactic": "Credential Access",
    "techniqueId": "T1110.001",
    "pattern": "failed password",
    "threshold": { "count": 8, "windowSeconds": 600, "groupBy": "src_ip" },
    "recommendation": "Block the source IP at the edge and force a password reset for targeted accounts."
  }
]
```

Combine both rules into one JSON array in `lab5-rules.json` (two objects, comma-separated). Validate the file now, before anything depends on it.

### Task 5 — Validate with `loadRules`, including a rejection

```ts
import { readFileSync } from 'node:fs';
import { loadRules } from './src/index';

const rules = loadRules(readFileSync('lab5-rules.json', 'utf8'));
console.log('validated rules:', rules.map(r => r.id));

const brokenJson = JSON.stringify([
  {
    id: 'BAD-1', name: 'Broken on purpose', description: 'Two defects inside.',
    severity: 'severe', tactic: 'Persistence', techniqueId: 'T1543.003',
    field: 'EventID', pattern: '(', recommendation: 'Should never load.'
  }
]);

try {
  loadRules(brokenJson);
} catch (err) {
  console.log('rejected:', (err as Error).message);
}
```

Capture both console lines. The first proves your two real rules pass validation; the second shows the guardrail: `loadRules` throws an `Error` whose message names the rule id and the reasons (here, an unknown severity and an invalid regular expression). A rule loader that rejects garbage loudly is cheaper than a SIEM that chokes quietly at 3 a.m.

### Task 6 — Run detections and review the false positive

```ts
import { readFileSync } from 'node:fs';
import { parseWindowsEvents, parseAuthLog, loadRules, runDetections } from './src/index';

const rules = loadRules(readFileSync('lab5-rules.json', 'utf8'));

const win = parseWindowsEvents(readFileSync('samples/unit42-sysmon.jsonl', 'utf8'), 'fin-ws-04');
console.log('--- windows data ---');
for (const f of runDetections(win, rules)) {
  console.log(`${f.ruleId} count=${f.count} ids=${f.eventIds.join(',')}`);
}

const auth = parseAuthLog(readFileSync('samples/brutus-auth.log', 'utf8'), 'web01-auth');
console.log('--- auth data ---');
for (const f of runDetections(auth, rules)) {
  console.log(`${f.ruleId} count=${f.count} ids=${f.eventIds.slice(0, 5).join(',')}`);
}
```

Capture the output. Windows data: `WIN-SVC-7045-001 count=2`. Auth data: `SSH-BRUTE-CUSTOM-001 count=11`, and note what the *service* rule did not do on auth data (nothing — correct, cross-source sanity check). Now write `evidence/lab5-fp-review.md`: for each 7045 match, verdict and evidence — `PhotoFaxSvc` is malicious persistence (user-profile path, installed minutes after a suspicious installer ran) while `TaxPrintSvc` is a benign IT push (system directory, standard naming). Your rule stays as written; the FP tax is two events, not zero — and *that* is the acceptable price. State the price explicitly in your notes.

## Evidence Checklist

- [ ] Task 1 output — head lines plus both grep numbers (raw count vs true 7045 event count)
- [ ] Task 2 console output — 12 events, both 7045 lines with services and paths
- [ ] `evidence/lab5-rules.json` — your two-rule file, validated
- [ ] Task 5 output — validated rule ids and the rejection message for `BAD-1`
- [ ] Task 6 output — both `runDetections` blocks verbatim
- [ ] `evidence/lab5-fp-review.md` — per-match verdicts, the field-scoping justifications from Task 3, and your stated FP price

## Pitfall Trap

> [!PITFALL] **Pitfall Trap — The Substring Sirens.** A student wrote rule one as `field: 'raw'` with `pattern: '7045'` and celebrated a clean run. Then a teammate pointed at the match list: along with the two genuine service events, the rule had caught any line containing the digits `7045` anywhere — and on a busier host, that includes a process with PID 7045, a timestamp fragment, a file size, a port. On the 12-event sample the student got lucky; on real Windows telemetry they would have bought themselves an alert queue full of nothing. The second variant was subtler: `pattern: '7045'` on `field: 'EventID'` without anchors — correct today, but any future event where `EventID` were somehow embedded in a larger string sails through. Anchors (`^` and `$`) are a two-character insurance policy. The general rule: scope to the narrowest field the data offers, anchor what can be anchored, and run your rule against *benign* data — not just attack data — before calling it done.

## Stretch Goals

- :::deep-dive
  Extend rule one to a two-rule pair: keep `WIN-SVC-7045-001` as-is, and add a higher-severity rule whose `pattern` matches user-writable install paths on the *same* field data (hint: match on `raw` for `AppData` within 7045 lines). Explain the escalation logic: which rule pages a human, and which one just files a note?
  :::
- Author a third rule for Event ID 2 (file creation time changes — timestomping) and run it over the same file. What single field in the matched event proves the timestamp was forged backward, and what is that value?
- :::simulation
  Environment C: on your Windows VM, install any small legitimate service (for example, enable the print spooler restart script), let Sysmon-style logging capture the 7045 event, and confirm your own rule fires on it. You have now personally paid one false positive — the best possible motivation for the review habit.
  :::

## Rubric

| Criterion | Beginning | Proficient | Exemplary |
|---|---|---|---|
| Technical accuracy | Rules malformed or counts misread | Both rules valid; count=2 on Windows, count=11 on auth; rejection demo captured | Explains why the unanchored substring variant would over-match on real telemetry |
| Method discipline | Validated after running | `loadRules` before `runDetections`; grep-vs-events mismatch investigated | Same, plus cross-checked via CLI with `--rules` and `--report` |
| Communication | FP review says "one is bad one is fine" | Per-match verdicts cite ServiceName + ImagePath | FP price stated as a number with the reasoning for keeping the rule |
| Judgment and safety | Would disable the rule to stop FPs | Keeps rule, documents the benign case | Adds the escalation pattern (note vs page) and a review cadence proposal |
