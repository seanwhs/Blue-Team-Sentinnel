# Lab 4 — From Findings to Incident: One Ticket to Rule Them All

**Prerequisites:** Labs 0–3 complete (`network-hound` badge) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 75–90 minutes

## Lab 4.1 Overview

**Objective.** Scale up: concatenate two event streams into one combined triage, render the report your shift lead will read, then translate findings into the paperwork that actually moves an organization — a filled incident ticket and a containment decision memo that weighs tradeoffs instead of shouting "nuke it."

**Badge line.** Requires the `network-hound` badge. Earns the `case-builder` badge.

**Estimated time.** 75–90 minutes, ideally one uninterrupted block.

> [!JARGON] **Incident ticket** — the tracked record of an incident: what happened, what is affected, what was done, and what remains open. If it is not in the ticket, it did not happen — tickets are how SOC work becomes auditable and how shifts hand over cleanly.

> [!JARGON] **Containment** — short-term actions that stop the bleeding without destroying evidence: isolating a host, blocking an address, disabling an account. Containment trades business disruption for attacker freedom, which is why every action needs a *cost* noted next to it.

> [!JARGON] **Blast radius** — how far one action's consequences spread. Isolating a database server has a bigger blast radius than isolating a test VM at the same moment of an incident; a good containment memo prices the radius before pulling any trigger.

You will combine the auth story from Lab 1 (`web01`, successful brute force, tool download, new sudo account) with the network story from Lab 3 (`10.251.96.4` scanning and webshelling `10.251.96.5`). All data is *sample data* on 2026-03-14.

![Figure W4.1 — IR lifecycle.](figures/fig-4-1-ir-lifecycle.png)

## Environment

- **Environment A (portal sandbox):** Workbench; both input files preloaded.
- **Environment B (local):** from `app/`, `npx tsx lab4.ts`.
- **Environment C (home lab):** as B; the stretch goal wires your report into a Wazuh custom rule comparison.

Make sure `evidence/` exists. You will produce three artifacts this lab: a combined report, a ticket, and a memo.

## Tasks

### Task 1 — Concatenate and triage both streams

```ts
import { readFileSync, writeFileSync } from 'node:fs';
import { parseAuthLog, parseNetworkEvents, BUILTIN_RULES, triage, renderMarkdownReport } from './src/index';

const auth = parseAuthLog(readFileSync('samples/brutus-auth.log', 'utf8'), 'web01-auth');
const net = parseNetworkEvents(readFileSync('samples/webshell-portscan.jsonl', 'utf8'), 'lab-net-01');
const events = [...auth, ...net];

const report = triage(events, BUILTIN_RULES, 'Combined: web01 auth + lab network');
const md = renderMarkdownReport(report);
writeFileSync('lab4-report.md', md);
console.log(md);
```

Read the console output carefully and capture it. Expected shape: 67 events, `bySource` showing auth 20 and network 53, findings sorted critical-first. Notice how the *combined* view reads differently from either single-source report: the auth finding and the webshell finding now sit in one timeline, and the narrative has to name two hosts. Save the rendered markdown as `evidence/lab4-report.md`.

### Task 2 — Audit the combined findings

From the report, write down each finding with its rule id, severity, count, and one example event id. You should find four findings. Then answer in your notes: why does the webshell finding outrank the brute-force finding in the display order even though its count is smaller? (Severity sorts first; count breaks ties.) Which single event id links the two hosts' stories together — the one where the *victim* talks back to the *attacker*?

### Task 3 — Review the IOC list for context mistakes

The combined report's IOC list contains six entries. Two of them are the victim hosts. Copy the list into your notes and annotate each entry: attacker, victim, attacker infrastructure, or payload location. A blocklist built carelessly from this list would cut off your own web server — annotate so the next analyst inherits judgment, not just strings.

### Task 4 — Fill the incident ticket

Copy this template into `evidence/lab4-ticket.md` and fill every field from your combined report. Use exact ids, timestamps, and counts.

```log
INCIDENT TICKET
Ticket ID: INC-2026-0314-01
Title: <one line, no verdict words like "major">
Severity: low / medium / high / critical        Status: triaged
Detected at: <timestamp of first attack event>  Reported by: workbook-lab4
Assets: <hosts and roles>
Accounts: <affected accounts>
Timeline:
- 08:15:22 — <one-line fact with event id>
- 09:08:07 — <fact>
- 09:12:03 — <fact>
- 09:48:05 — <fact>
- 09:49:12 — <fact>
IOCs: <six entries, each tagged attacker/victim/infrastructure>
Current actions: <what has been done so far — for this lab: nothing>
Open questions: <at least two things you cannot yet prove from these two files>
```

Two of the timeline rows must come from the network stream and three from the auth stream — the ticket's story is the *union*. The open-questions field is where honesty lives: what would you need (more logs? endpoint data?) to close this incident confidently?

### Task 5 — Draft the containment memo with tradeoffs

Write `evidence/lab4-containment-memo.md` — one page, four sections:

1. **Recommendation:** your chosen containment set (order matters).
2. **Tradeoffs:** for each action, the business cost in one clause (e.g., isolating the web server takes the intranet portal down; blocking an internal IP may break a monitoring pipeline).
3. **Rejected options:** one option you deliberately did *not* choose and why (e.g., reimaging immediately destroys the evidence your timeline is built on).
4. **Decision trigger:** the observation that would make you escalate from passive to aggressive containment within the hour.

> [!KEY] **Key Concept — Containment is a tradeoff, not a reflex.** Every containment action spends business availability to buy investigation time. The memo format forces you to price both sides of the exchange — which is precisely what a real incident commander asks you for in the bridge call.

:::deep-dive
Evidence has a shelf life, and containment decisions change it. Memory and live connections vanish first, then logs rotate (this lab's samples rotate by the day), then disk images — the classic response is to preserve in order of volatility while you contain. Practical translation for your memo: before pulling the plug on `10.251.96.5`, decide who captures the webshell file and the process list, because isolation cuts your own access along with the attacker's. A containment plan that says *what* to do but never *who snapshots what first* is half a plan.
:::

### Task 6 — Sanity-check the handover

Swap roles with your future self: reread the ticket as an analyst who was *not* on shift. Every fact should trace to a finding or IOC in `lab4-report.md`. Fix any sentence that says "the attacker" without naming an IP, any timeline row without an id, and any open question that is actually a decision you could make now. Capture your pre- and post-fix word counts in the ticket footer — watching the ticket tighten is the point.

## Evidence Checklist

- [ ] Task 1 console output (67 events; bySource auth 20 / network 53) 
- [ ] `evidence/lab4-report.md` — the combined rendered report
- [ ] Task 2 notes — four findings with ids, severities, counts, and the order-explained answer
- [ ] Task 3 notes — six IOCs, each annotated attacker/victim/infrastructure/payload
- [ ] `evidence/lab4-ticket.md` — every template field filled, five timeline rows with event ids
- [ ] `evidence/lab4-containment-memo.md` — four sections including one rejected option with reasoning

## Pitfall Trap

> [!PITFALL] **Pitfall Trap — The Blocklist Blitzkrieg.** A student reviewed the combined report and drafted containment in four words: "block all six IOCs now." Two of the six were the victim hosts — including the web server the business runs its intranet on — and the ticket would have taken the portal down while leaving the actual attacker address (`10.66.12.4`, the credential-guessing source) blocked only because it happened to be in the list. The deeper failure was upstream: the student treated IOCs as verdicts. An IOC is a *string*; your annotation gives it meaning. The second version of the ticket did better on severity (critical, two compromised hosts, one confirmed account takeover) but worse on open questions — it claimed "no data stolen" with no evidence at all, when the honest line is "exfiltration not assessed; egress logs not yet collected." Write the open questions even when — especially when — the answers are uncomfortable.

## Stretch Goals

- :::deep-dive
  Map your five timeline rows onto the NIST SP 800-61 lifecycle stages (preparation, detection and analysis, containment, eradication and recovery, post-incident) and write one paragraph on which lifecycle phase this incident *never reached* because you (the analyst) contained it. Attribute the framework inline by name — it is a public standard, and naming it is the professional habit.
  :::
- Re-run the combined triage with `telly-exfil.jsonl` events appended to the array as well. Which new finding appears, and does your ticket severity change? (Mind the duplicate `network-` ids across files — cite the file with the id.)
- Environment C: forward your combined report's rule matches into Wazuh as custom decoder-test inputs and note which of your four findings Wazuh's defaults would have caught on its own.

## Rubric

| Criterion | Beginning | Proficient | Exemplary |
|---|---|---|---|
| Technical accuracy | Counts or finding order wrong; victims labeled attackers | 67 events, four findings in correct order, six IOCs annotated correctly | Adds the linking event (callback) and explains why the combined narrative names two hosts |
| Method discipline | Ticket filled from memory | Every ticket fact traces to report.md; timeline has five id'd rows | Same, plus handover self-audit with pre/post word counts recorded |
| Communication | Ticket has verdict words, no ids | Ticket is factual, id-anchored, skimmable | Memo's tradeoffs are priced concretely (what goes down, for how long) |
| Judgment and safety | Blocklist-all containment | Correct containment set with costs noted | Rejected option reasoned; decision trigger is a specific observable, not a feeling |
