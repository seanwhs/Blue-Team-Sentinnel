# Lab 1 — Triage a Brute-Force Attack in Three Commands

**Prerequisites:** Lab 0 complete (`first-responder` badge) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 60–75 minutes

## Lab 1.1 Overview

**Objective.** Run your first full triage: parse a Linux auth log, screen it with built-in detection rules, generate a markdown report, then tune a threshold two ways and explain which one catches the synthetic attack — and why the other one misses it. You finish by writing a three-sentence executive summary a manager could act on.

**Badge line.** Requires the `first-responder` badge. Earns the `triage-mechanic` badge.

**Estimated time.** 60–75 minutes.

> [!JARGON] **Triage** — the fast first pass over raw alerts to answer three questions: what happened, does it matter, and what should happen next. Triage is not the investigation; it is the sorting hat that decides what gets investigated.

> [!JARGON] **Brute force** — an attack that repeatedly guesses credentials until one works. In SSH auth logs it looks like a run of `Failed password` lines from the same source, often with `invalid user` names, ending (in the worst case) in `Accepted password`.

The sample you will use, `samples/brutus-auth.log`, is *sample data*: twenty synthetic syslog lines from server `web01` on 2026-03-14, mixing ordinary traffic (a service account login, one typo'd password by a human admin) with a scripted credential-guessing run. Everything in this lab runs through the kit's four core functions: `parseAuthLog`, `triage`, `renderMarkdownReport`, and your first taste of authoring rules with `loadRules`.

![Figure W1.1 — The triage funnel.](figures/fig-1-1-triage-funnel.png)

## Environment

- **Environment A (portal sandbox):** open the Workbench. The `samples/` folder is preloaded, so snippets run exactly as written.
- **Environment B (local):** from the `app/` directory with the build done (`npm install && npm run build`), save each snippet as `lab1.ts` (or reuse one file per task) and run `npx tsx lab1.ts`. CLI equivalents are given per task.
- **Environment C (home lab):** as B. The Wazuh stretch goal needs a manager and one enrolled agent.

Create `evidence/` in your working directory if you have not already. Every task below tells you exactly what output to capture into it.

## Tasks

### Task 1 — Meet the log before the code

Look at the raw file first, eyes only:

```bash
head -5 samples/brutus-auth.log
grep -c "Failed password" samples/brutus-auth.log
```

You should see five syslog lines starting at 08:14:02 and a count of **12** failed-password lines. Note for your evidence file: how many of those 12 come from the same source IP? (Hint: one of the 12 is a human typo from the admin workstation — you will prove this in Task 2.) Skipping raw-log reading is how analysts end up arguing with their own tooling later; always glance at the evidence before letting code summarize it.

### Task 2 — Parse the log into events

```ts
import { readFileSync } from 'node:fs';
import { parseAuthLog } from './src/index';

const text = readFileSync('samples/brutus-auth.log', 'utf8');
const events = parseAuthLog(text, 'web01-auth');

console.log('events:', events.length);
console.log('first:', events[0].ts, 'last:', events[events.length - 1].ts);
console.log('sample fields:', JSON.stringify(events[3].fields));
```

Expected: 20 events, first `2026-03-14T08:14:02.000Z`, last `2026-03-14T09:15:36.000Z`, and the fourth event's fields include `src_ip: '10.66.12.4'`. Each event carries a stable id (`auth-001` … `auth-020`), a normalized ISO timestamp, and the raw line. Capture the console output. Run the same parse through the CLI if you like: `node dist/cli.js ioc --input samples/brutus-auth.log` — note which IP it extracts that is *not* the attacker.

### Task 3 — Triage with the built-in rules

Now the funnel: parse, screen against `BUILTIN_RULES`, and render the report to disk.

```ts
import { readFileSync, writeFileSync } from 'node:fs';
import { parseAuthLog, BUILTIN_RULES, triage, renderMarkdownReport } from './src/index';

const events = parseAuthLog(readFileSync('samples/brutus-auth.log', 'utf8'), 'web01-auth');
const report = triage(events, BUILTIN_RULES, 'web01 auth log');
const md = renderMarkdownReport(report);
writeFileSync('lab1-report.md', md);
console.log(md);
```

> [!KEY] **Key Concept — One call, four outputs.** `triage()` returns a `TriageReport`: stats (event counts by source and time range), findings (rule matches, severity-sorted), IOCs (extracted addresses and domains, deduplicated), and a narrative. `renderMarkdownReport()` turns that object into the markdown your shift lead actually reads. Save `lab1-report.md` — it is your first workbook artifact.

Capture the full report markdown into `evidence/lab1-report.md`. Read the findings list carefully: how many findings fired, what are their counts, and which one has the biggest count? Note the *absence* too: nothing fired on the 08:15 typo'd password from `10.20.30.9`. That silence is a rule threshold doing its job.

### Task 4 — Tune the threshold: slow versus fast

The built-in brute-force rule uses a deliberately gentle threshold. Now you author two custom rules and race them. Both use the same pattern and the same grouping; only the numbers change.

```ts
import { readFileSync } from 'node:fs';
import { parseAuthLog, loadRules, runDetections } from './src/index';

const events = parseAuthLog(readFileSync('samples/brutus-auth.log', 'utf8'), 'web01-auth');

const slowJson = JSON.stringify([
  {
    id: 'SSH-SLOW-001',
    name: 'SSH brute force - low and slow',
    description: '8 or more failed passwords from one source within 10 minutes.',
    severity: 'high',
    tactic: 'Credential Access',
    techniqueId: 'T1110.001',
    pattern: 'failed password',
    threshold: { count: 8, windowSeconds: 600, groupBy: 'src_ip' },
    recommendation: 'Block the source IP at the edge and force a password reset for targeted accounts.'
  }
]);

const fastJson = JSON.stringify([
  {
    id: 'SSH-FAST-001',
    name: 'SSH brute force - fast burst',
    description: '20 or more failed passwords from one source within 60 seconds.',
    severity: 'high',
    tactic: 'Credential Access',
    techniqueId: 'T1110.001',
    pattern: 'failed password',
    threshold: { count: 20, windowSeconds: 60, groupBy: 'src_ip' },
    recommendation: 'Block the source IP at the edge and force a password reset for targeted accounts.'
  }
]);

const slowFindings = runDetections(events, loadRules(slowJson));
const fastFindings = runDetections(events, loadRules(fastJson));
console.log('SLOW (8 in 600s):', slowFindings.map(f => `${f.ruleId} count=${f.count}`));
console.log('FAST (20 in 60s):', fastFindings.map(f => `${f.ruleId} count=${f.count}`));
```

> [!JARGON] **Threshold** — a rule setting that says "only raise an alert after N matches inside M seconds, counted per group." `groupBy: 'src_ip'` means each source IP is judged separately — so the admin's single typo can never ride along on the attacker's storm.

Capture both console lines. One rule fires, one stays silent. In `evidence/lab1-threshold-notes.md`, answer: *which* catches the synthetic attack, and *why* the other misses it — in terms of the attacker's pacing, not just the numbers.

### Task 5 — Prove the attacker's pacing from the events

The tuning result means nothing until you can show the timing. Print every failed-password event from the attacking IP with its timestamp:

```ts
import { readFileSync } from 'node:fs';
import { parseAuthLog } from './src/index';

const events = parseAuthLog(readFileSync('samples/brutus-auth.log', 'utf8'), 'web01-auth');
const attacker = events.filter(
  e => e.fields.src_ip === '10.66.12.4' && /failed password/i.test(e.raw)
);
for (const e of attacker) {
  console.log(`${e.id} ${e.ts} ${e.fields.user ?? 'invalid-user'}`);
}
console.log('failed attempts:', attacker.length);
```

Count the attempts and eyeball the gaps: roughly twenty to thirty seconds between each. Then compute the tightest 60-second window you can find anywhere in the run. Capture the list. Now the tuning verdict from Task 4 has a *reason* attached to a *rate*.

### Task 6 — Write the three-sentence executive summary

In `evidence/lab1-exec-summary.md`, write exactly three sentences: (1) what happened and when, with the host named; (2) whether it succeeded, with the evidence; (3) the one action you recommend before your next shift ends. Read the kit's own narrative in `lab1-report.md` first — then write yours with different words. Managers skim; your sentences must survive skimming.

## Evidence Checklist

- [ ] Console output of Task 1 (`head` lines + failed-password count of 12)
- [ ] Console output of Task 2 (event count 20, first/last timestamps, sample fields)
- [ ] `evidence/lab1-report.md` — the rendered markdown report from Task 3
- [ ] Console lines from Task 4 showing `SSH-SLOW-001 count=11` and an empty FAST result
- [ ] `evidence/lab1-threshold-notes.md` — your slow-versus-fast explanation
- [ ] Task 5 list of attacker failed-password events with timestamps and ids
- [ ] `evidence/lab1-exec-summary.md` — your three-sentence summary

## Pitfall Trap

> [!PITFALL] **Pitfall Trap — The All-At-Once Count.** A student ran the FAST rule, got nothing, and concluded "the tool is broken — there were clearly 12 failed passwords, and 20 is less than 12, so it should fire." Two errors in one sentence. First, 20 is *not* less than 12; more importantly, the threshold means **20 events within 60 seconds**, not 20 events total. The attacker spread 11 failed attempts over 236 seconds — a patient drip, not a burst — so no 60-second window ever holds more than 3. Second, the student counted the admin's 08:15 typo as part of the attack. Without `groupBy: 'src_ip'`, unrelated sources pool into one number and the alert points at the wrong story; with it, the typo stays a quiet single count under every configuration here. Thresholds are *rate* detectors. Whenever a threshold surprises you, answer two questions: how many per window, and whose events are being grouped?

## Stretch Goals

- :::deep-dive
  Rewrite the slow rule with `windowSeconds: 60` and `count: 3`, then run it. You will catch the attack *and* raise a finding from the admin's lone typo? No — check: the typo group has only 1 event, so it stays silent. Now find the danger: a threshold that *does* fire on single events (remove `threshold` entirely) makes every typo an incident. Write 100 words on the false-positive cost of threshold-less rules.
  :::
- :::simulation
  Simulate the attacker who reads this book: same 11 attempts, but paced 75 seconds apart. The 600-second window now holds at most 8 attempts — borderline. Edit a copy of the log (name it `brutus-patience.log`, never the original sample), rerun both rules, and note which still fires. This is the seed of why real SOCs also use "failed *and then accepted*" logic rather than counts alone.
  :::
- Environment C: install the Wazuh agent on any Linux VM, grep its auth log for `Failed password`, and compare the alert Wazuh raises with your `SSH-SLOW-001` finding — same tactic, different plumbing.

## Rubric

| Criterion | Beginning | Proficient | Exemplary |
|---|---|---|---|
| Technical accuracy | Report generated but findings misread (e.g., typo counted as attack) | Correct counts (20 events; 11 attacker failures; SLOW fires, FAST silent) | Adds the accepted-login event to the story and explains why no rule caught it |
| Method discipline | Ran tasks out of order, raw log never inspected | Followed tasks in order; captured every requested output | Same, plus diffed own summary against the report narrative and noted gaps |
| Communication | Threshold explanation is numeric only ("8 < 11") | Explains slow-versus-fast via attacker pacing with timestamps | Summary is skimmable and actionable; threshold note quotes exact gaps |
| Judgment and safety | Would block both IPs including the admin workstation | Blocks only `10.66.12.4`; flags root password reset | Adds "why not the admin IP" reasoning and an acceptance-test note for the rule |
