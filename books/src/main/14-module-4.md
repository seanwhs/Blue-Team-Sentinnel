# Module 4: Incident Response and Case Management

**Prerequisites:** Module 2 (alert triage) and Module 3 (network traffic analysis) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 3–4 hours

Last module ended with evidence. This one starts with the call you hope you never make. In Module 2 you chased a brute-force burst against `app01` — a wall of failed SSH passwords from one external source. You wrote it up, recommended a block, and moved on. This morning, at 07:12, you ran one more check out of nagging unease: did any attempt from that source ever *succeed*?

It did. One line, buried after the storm: `Accepted password for root`. Same source IP. Eleven minutes after the last failure.

That line converts a finding into an incident. The next four hours decide whether this stays a contained mess on one server or becomes a story with lawyers in it. Nothing in those four hours requires heroics. Everything in them requires *process* — the same steps, in the same order, every time, written down as you go. This module is that process: what incident response is, why consistency matters more than speed, when to declare and escalate, and how to produce the case record that a forensic responder, an auditor, or (worst case) a court will accept.

## What Is Incident Response?

Incident response (IR — the organized method for detecting, containing, and recovering from a security compromise) is best understood as a lifecycle rather than an emergency checklist. The most widely referenced model comes from NIST Special Publication 800-61 (the United States standards body's computer security incident handling guide, revision 2), and its shape shows up in nearly every mature SOC. In plain words, it has four phases:

1. **Preparation.** Everything done *before* anything bad happens: logging turned on and actually retained, playbooks written, contact lists tested, evidence-handling procedures agreed, tools installed. Most incidents are won or lost here, months in advance.
2. **Detection and analysis.** An alert fires (Module 2), you validate it, decide it is real, define its scope, and declare it an incident with a severity. This is where a junior analyst spends almost all of their time — and it is the phase this book has been building toward.
3. **Containment, eradication, and recovery.** Stop the bleeding, remove the attacker, return to normal — in that order, each with its own trap (we cover the containment tradeoff below).
4. **Post-incident activity.** The incident is over; now you extract the lessons and turn them into new rules, patches, and playbook edits. Skip this phase and you have purchased the same incident again at full price.

![Figure 4.1 — The incident response lifecycle: preparation feeds detection and analysis, which drives containment, eradication and recovery, and closes the loop with post-incident lessons that flow back into preparation. (Illustrative.)](figures/fig-4-1-ir-lifecycle.png)

As a Tier 1 analyst you will personally live in phase 2 and act as the hands of phase 3, under direction. But you are also the *record-keeper* for all four phases, which is why the second half of this module is about writing.

### Severity and the clock: the SLA matrix

The moment you declare an incident, it gets a severity, and the severity starts clocks. An **SLA** (service level agreement — a committed response time for each severity tier) makes "urgent" measurable instead of a mood. Your organization's numbers will differ; the structure rarely does.

| Severity | Typical trigger | Acknowledge within | Containment action within | Escalates to |
| --- | --- | --- | --- | --- |
| Critical | Confirmed active compromise; exfiltration in progress; ransomware preparation (encryption staging, backup deletion) | 15 minutes | 1 hour | IR lead + management, paged |
| High | Successful login after brute-force burst; malware executing on a server; privilege escalation observed | 30 minutes | Same shift | IR lead, same business day |
| Medium | Brute-force burst with no success; one suspicious new service installation | 2 hours | Next business day | Senior analyst review queue |
| Low | Lone external scan; policy violation; single phishing report with no interaction | 1 business day | Weekly review | Logged and tuned |

Two design rules keep a matrix honest. First, severity describes *observed impact and momentum*, not how scary the alert looks: a failed brute force against a hardened box is Medium even though the raw log lines look identical to a Critical one. Second, severity can move — and every move must be written down with its reason. "Low, then escalated to High at 07:41 after confirming accepted password" is a sentence that will save you later.

### What each phase demands of a Tier 1 analyst

The lifecycle reads differently depending on where you stand in it. For the phase you will personally own, the job looks like this:

| Phase | Your actual tasks | The skill underneath |
| --- | --- | --- |
| Preparation | Know the retention windows, the escalation contacts, and where the evidence-handling procedure lives — before you need any of them | Reading documentation nobody else reads |
| Detection and analysis | Validate the alert, scope it (one host or many?), preserve the evidence, propose a severity | Everything in Modules 1–3 |
| Containment | Execute the directed containment actions and log each one as it happens | Discipline under adrenaline |
| Eradication and recovery | Assist: verify the persistence is gone, watch for re-connections during the recovery window | Patience and sweep queries |
| Post-incident | Bring the timeline and the honest "here is what stalled" list to the review | Courage to write the uncomfortable sentence |

Notice that none of the rows say "decide alone." Tier 1 proposes; Tier 2, the IR lead, or management disposes. The proposal is your contribution, and it is taken seriously precisely because it arrives with evidence attached.

## Why Process Beats Heroics

The tempting fantasy is that great responders are brilliant improvisers. In reality the respected ones are almost boring: they follow the same checklist, write the same notes, and hash the same files every time. Three audiences make that discipline non-negotiable.

**Auditors and regulators.** In a regulated environment — say, financial services in Singapore — an incident triggers questions like "show us when you knew, when you contained, and how you know the data did not leave." The answer has to come from contemporaneous records, not from anyone's memory. Personal-data breaches also raise notification duties under privacy law (in Singapore, the PDPA — Personal Data Protection Act — sets breach-notification expectations), and those clocks are measured from *your documentation*.

**Courts and insurers.** If an incident ends in litigation or an insurance claim, your case record becomes evidence. Evidence that was collected consistently, hashed, and logged can be relied on. Evidence that "the engineer sort of remembers" cannot.

**Future you.** Six weeks later, nobody remembers why port 8443 was blocked on Thursday. The ticket is the only witness that was there.

> [!KEY] **Key Concept — Process is the product.** During an incident, the artifacts you produce — timeline, evidence log, decision log — are as much a deliverable as the containment itself. Anyone can act fast under adrenaline; only a written, timestamped record can prove the actions were right.

There is a quieter reason too: process scales. A SOC with a written lifecycle can absorb a new hire, a sick colleague, and a 3 a.m. page in the same week, because the process — not anyone's memory — carries the state. That is also what makes automation possible later (Module 6): a machine can only execute a process that is written down.

## When to Declare, Escalate, and Close

Junior analysts agonize over the declare decision. Two rules dissolve most of that anxiety:

1. **When in doubt, declare low.** Declaring an incident that turns out to be nothing costs an hour of someone's time. Not declaring one that turns out to be real costs the breach.
2. **Declare on evidence, not on adrenaline.** The trigger is a verified fact — "authentication from the attacking source succeeded" — not the aesthetic scariness of the alert.

Escalate when any of these appears: evidence of impact beyond one host, an account with elevated privileges involved, data that looks like it moved, or a containment action you are not authorized to take. Escalating is passing the decision to someone with more authority and more context — it is never an admission of failure.

Close an incident only when all of these hold: the compromise vector is identified *and* closed, containment is verified (not assumed), indicators are swept across the environment, evidence is preserved and hashed, and a post-incident review is scheduled. "It seems quiet now" is not a close criterion.

### Handing off to DFIR

Some incidents outgrow the SOC and need a dedicated forensic responder.

> [!JARGON] **DFIR** — Digital Forensics and Incident Response: the specialty that takes a confirmed compromise and answers the deep questions — how the attacker got in, what they touched, what they took — using forensic imaging, memory analysis, and timeline reconstruction.

Your handoff package determines whether DFIR starts at minute one or spends its first hour reconstructing what you already knew. The package is: the triage report (below), the timeline, the evidence list with hashes, and a written statement of what has *already been changed* on the host (containment actions matter enormously to a forensic responder).

### The containment tradeoff: act fast versus preserve evidence

Containment is where junior analysts get their first taste of a genuinely hard decision.

> [!JARGON] **containment** — the set of actions that stops an incident from getting worse without necessarily removing the attacker: isolating a host, disabling accounts, blocking addresses at the firewall. Eradication (removing the attacker's access and artifacts) comes after; recovery (returning to normal service) comes last.

| Action | Buys you | Costs you | Choose it when |
| --- | --- | --- | --- |
| Network-isolate the host (quarantine VLAN / firewall drop) | Cuts C2 and exfiltration immediately; host keeps running | Attacker notices and may destroy evidence; some volatile data needs the network | Almost always the default first move |
| Disable the compromised account | Ends that access path | None meaningful — do this early | Anytime an account is implicated |
| Leave the host running under close watch | Full memory and live network state preserved for forensics | Ongoing risk while you watch | High-value host, evidence-critical, and the attacker seems unaware |
| Power the host off | Stops *everything*, guaranteed | Destroys RAM contents — the best evidence there is | Only when spread risk outweighs evidence value (rare; usually ransomware-critical decisions) |

The last two rows are the trap. Powering off feels decisive, and it is the correct move only in a narrow band of situations. Memory is uniquely perishable evidence.

:::deep-dive
**The order of volatility.** Evidence dies at different speeds, so the preservation order follows a principle first formalized in guidance on digital forensics: capture what dies fastest first. Roughly, from fastest to slowest: CPU registers and RAM contents (gone at power-off, and fading constantly), network state (connections, NAT tables — gone at disconnect), running processes and logged-in sessions, disk (survives power-off, but each boot and each write churns it), backups and archives (years). Practically: before you touch anything, snapshot memory if the toolkit allows; keep the host on the network *only* if you are watching it; never let an well-meaning admin "restart it to clear the problem." A restart is the attacker's cleanup service, performed for free.
:::

## How to Write the Case Record

Everything before this point is judgment; this section is paperwork. Paperwork wins incidents. Here is the machinery.

### The next four hours, applied

Before the templates, walk our opening incident through the lifecycle hour by hour, so the phases stop being abstract. Times are UTC on 2026-03-14:

| Clock | Phase | What happens |
| --- | --- | --- |
| 07:12 | Detection | You confirm the accepted root password from the brute-force source. Severity: High, proposed Critical pending scope. |
| 07:20 | Detection/analysis | Scope check: the account is `root` on `app01`; the segment conn export shows no other host contacted the source. Ticket opened; clocks start. |
| 07:45 | Containment | `app01` network-isolated (default first move — it keeps memory alive); attacking source blocked at the edge; compromised credentials disabled. Each action logged with time and actor. |
| 08:10 | Evidence | Memory acquisition requested before anything restarts; auth log and conn export copied, hashed, custody-logged. |
| 09:30 | Handoff | DFIR receives the package: triage report, timeline, hashed evidence, and the written list of containment actions already taken. |
| 10:40 | Communication | Exec summary and technical annex sent from the ticket — the same content, two altitudes. |
| 11:15 | Post-incident prep | Review scheduled; open questions enumerated (did the source touch other hosts? outbound connections 06:33–07:45?). |

Seven rows, four hours, one server — and every row generates a ticket artifact. That ratio is the point: fast incidents produce *more* documentation than slow ones, not less, because the actions per hour are what the record exists to capture.

> [!KEY] **Key Concept — If it is not hashed and timestamped, it is not evidence.** A log file you copied onto a shared drive "for later" is a rumor. The moment a file becomes evidence is the moment it gets a SHA-256, a UTC collection time, and a named collector — the three-field ritual from the hygiene section below. Do the ritual first, investigate second; the order matters because the first minute is when the file is most likely to change.

### From triage to ticket: one combined pass

Your first written artifact is the triage report over *everything the case touches* — the auth log that proved the compromise and the network export that shows what the attacker did next. The kit does this in one pass, and `renderMarkdownReport` turns the result into the handover document you attach to the ticket.

```ts
import {
  parseAuthLog,
  parseNetworkEvents,
  extractIocs,
  BUILTIN_RULES,
  triage,
  renderMarkdownReport,
  type Ioc,
} from 'sentinel-triage-kit';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

// 1. Pull in everything the case touches — auth and network together
const authEvents = parseAuthLog(readFileSync('samples/brutus-auth.log', 'utf-8'), 'app01 auth.log');
const netEvents = parseNetworkEvents(
  readFileSync('samples/webshell-portscan.jsonl', 'utf-8'),
  'app01 segment conn export',
);
const combined = [...authEvents, ...netEvents];

// 2. One triage pass over the combined picture
const report = triage(combined, BUILTIN_RULES, 'INC-2026-0314 — app01, auth + network');

// 3. Harvest IOCs straight from the raw evidence for the ticket's IOC table
const iocs: Ioc[] = extractIocs(combined.map((ev) => ev.raw).join('\n'));

// 4. Render the handover document and file it with the case
mkdirSync('cases/INC-2026-0314', { recursive: true });
writeFileSync('cases/INC-2026-0314/handover.md', renderMarkdownReport(report) + iocAppendix(iocs));

console.log('Case: INC-2026-0314');
console.log(`Events: ${report.stats.events} (${JSON.stringify(report.stats.bySource)})`);
console.log(
  `Time range: ${report.stats.timeRange?.first ?? 'n/a'} to ${report.stats.timeRange?.last ?? 'n/a'}`,
);
console.log(`Findings: ${report.findings.length} — top: ${report.findings[0]?.name ?? 'none'}`);
console.log(`IOCs extracted: ${iocs.length}`);

function iocAppendix(iocs: Ioc[]): string {
  if (iocs.length === 0) return '';
  const rows = iocs.map((i) => `| ${i.kind} | ${i.value} | ${i.context ?? ''} |`).join('\n');
  return `\n\n## IOC Appendix\n\n| Kind | Value | Context |\n| --- | --- | --- |\n${rows}\n`;
}
```

Note what the combined pass buys you: `app01`'s story is now one report with one time range, sorted findings across both sources, and an IOC list harvested from the raw evidence. That file is the spine of the ticket; everything else in the case record hangs off it.

### Evidence hygiene: hashes, custody, and UTC

Evidence is only as good as its pedigree — the proof of what it is and where it came from. Three habits cover the basics.

**1. Hash everything, immediately.** A **hash** (a fixed-length fingerprint computed from a file's bytes — change one byte and the fingerprint changes completely) proves a copy matches the original.

```bash
mkdir -p /cases/INC-2026-0314/evidence
cp /var/log/auth.log /cases/INC-2026-0314/evidence/app01-auth.log.raw
cd /cases/INC-2026-0314/evidence
sha256sum app01-auth.log.raw | tee app01-auth.log.raw.sha256
date -u +"collected %Y-%m-%dT%H:%M:%SZ by <your-name>"
```

**2. Keep a chain of custody.**

> [!JARGON] **chain of custody** — the chronological record of who held a piece of evidence, when, and what they did with it. Its purpose is simple: to show a skeptical outsider that the evidence was not altered between collection and presentation.

A minimal custody entry is a table row: item name, SHA-256 hash, collected by, collected at (UTC), storage location, and every later transfer. It feels bureaucratic for exactly as long as everything is fine.

**3. Timestamp in UTC, always.** Your auth log, the sensor, and the firewall may sit in three time zones; UTC (Coordinated Universal Time — the global reference clock, formerly GMT) is the only language they share. Convert once, at collection, and note the source's original time zone alongside.

### The case ticket, skeleton first

Every ticket differs; every good ticket contains these sections:

- **Header:** case id, status, severity history, owner, declared at (UTC).
- **One-line summary:** the sentence you would tell your manager in the elevator.
- **Timeline:** a table of moments (UTC) with the evidence line that proves each.
- **Evidence register:** every file, its hash, its collector, its location.
- **IOC table:** addresses, domains, hashes — with a column marking *blocked / monitored / pending*.
- **Actions log:** every change made to the environment, with time and actor.
- **Open questions:** what you do not yet know. Writing these down is a strength signal, not a weakness one.

### Communication: two documents, two audiences

Under pressure, analysts either over-communicate (dump raw logs on an executive) or under-communicate (go silent for three hours). Two fixed templates prevent both. Keep them short enough to fill from the ticket in ten minutes.

```text
EXEC SUMMARY — INC-2026-0314  (for management, 5 lines max)

WHAT HAPPENED: An intruder gained root access to server app01 by guessing
its password, between 06:05 and 06:32 UTC on 2026-03-14.
IMPACT NOW: app01 is isolated; no evidence yet that data left the network.
STATUS: Contained as of 07:45 UTC. Forensic review in progress.
NEXT UPDATE: 12:00 UTC, or immediately if scope changes.
DECISION NEEDED FROM YOU: approve keeping app01 offline for forensic imaging
(estimated 4 hours of downtime for a staging service).
```

```text
TECHNICAL ANNEX — INC-2026-0314  (for the IR team and senior analysts)

SCOPE: host app01 (10.22.7.12), 2026-03-14 06:05–07:45 UTC; peer host review pending.
TIMELINE (UTC):
  06:05:31  brute-force burst begins (source 198.51.100.7)          [auth.log L412]
  06:32:44  Accepted password for root, same source                  [auth.log L488]
  06:33:02  new account created                                      [auth.log L491]
  07:45:10  host network-isolated by SOC on-call                     [ticket ACT-003]
EVIDENCE: app01-auth.log.raw (SHA-256 a1b2...e9f0), conn export for segment (SHA-256 9f8e...2b1c)
IOCs: 198.51.100.7 (blocked), backdoor account name (pending removal)
ATT&CK: T1110.001 (Password Guessing), T1078 (Valid Accounts), T1136.001 (Local Account)
OPEN QUESTIONS: did the source reach other hosts? outbound connections during 06:33–07:45?
```

Both templates come *from* the ticket, not from memory — which is the whole point of keeping the ticket current as you go.

> [!PITFALL] **Pitfall Trap — "We'll remember the timeline."** Nobody remembers the timeline. Twelve hours into an incident, two identical-looking log lines from different sources will sit in your head as one memory, and the reconstruction will be wrong in a way you cannot detect later. Write each confirmed fact into the ticket the moment you confirm it, with the evidence line reference. The notes take ninety seconds each; the reconstruction without them takes a day and ships with doubt attached.

> [!PITFALL] **Pitfall Trap — Rebooting destroys memory evidence.** The most natural instinct — "turn it off and on again" — is the single most destructive move available in the first hour. RAM holds the attacker's running processes, injected code, and often the encryption keys and network connections that explain everything; a reboot wipes all of it and gives the attacker a fresh, quiet boot. Before any restart: memory snapshot if at all possible, and a fight with the instinct documented in the actions log.

### Tooling the response

> [!TOOLBOX] **Velociraptor** — an open source (AGPL) endpoint forensics and response platform: query hundreds of endpoints at once for live process, network, and file state using its built-in artifact library. It is the natural first "serious" DFIR tool for a home lab because it runs free at real scale and teaches the live-collection mindset this module depends on.

> [!CARTOON] **Cartoon — The Handoff Baton.** A relay runner labeled "SOC analyst" passes a baton wrapped in barcodes and labels to a runner labeled "DFIR," while behind them a third runner sprints past carrying an unlabeled baton. Lesson: the handoff is only as fast as the labels on what you hand over — an unhashed, undocumented baton gets dropped at the exchange zone.
>
> ![Cartoon — The Handoff Baton.](figures/cartoon-4-handoff.png)

### Post-incident review that actually improves things

The final phase is a meeting with a written output. Eight questions produce one:

1. What was our true first detection point, and how much earlier *could* we have known?
2. Which existing rule, if tuned, would have caught this? (Be specific: rule id, needed change.)
3. What did we do well that we should freeze into the playbook?
4. Where did the timeline stall, and was it a person, a permission, or a missing tool?
5. Did any containment action damage evidence, and how do we prevent that next time?
6. What new rule or hunt (Module 5) comes out of this incident?
7. Were the severity and SLA clocks right, in hindsight?
8. What will we say, honestly, in the report's "lessons learned" section?

The review is blameless by design: its output is defense improvement, not a head on a plaque. Assign every lesson an owner and a date, or it will quietly become a paragraph nobody rereads.

## Three Misconceptions About Incident Response

1. **"IR starts when the attacker is found."** It starts months earlier, in preparation: the retention policy, the contact list, and the evidence procedure you inherit on day one of the incident were all written by past-you.
2. **"Containment means killing the machine."** Containment is graduated. Isolate the network, disable the account, watch closely, and only then consider the nuclear options — each step up costs evidence and context.
3. **"The incident ends at recovery."** It ends at the review. An environment restored without changed detections is just pre-armed for a repeat performance.

## Your Practice Path

1. Rerun the combined-triage snippet until you can predict its output before it prints.
2. Fill the ticket skeleton for this incident end to end, using only `renderMarkdownReport` output plus the log lines — no invented facts.
3. Run a 30-minute tabletop: a colleague declares an incident on a fictitious host; you produce the exec summary and annex live, from templates.

> [!JARGON] **tabletop exercise** — a rehearsal where the team walks through a scripted incident verbally, role by role, with no real systems touched. It is a fire drill for the process: cheap, safe, and merciless at exposing which template, contact, or permission is missing.
4. Do one "empty" evidence exercise: hash and custody-log five files on your own machine, then verify the hashes a week later. Boring is the point.

:::simulation
**Goal:** run `samples/brutus-auth.log` plus `samples/webshell-portscan.jsonl` through one combined triage and draft the case narrative.

1. Save the combined-triage snippet from this module as `scripts/case-inc-2026-0314.ts` and run it. Confirm the stats line shows both sources and the time range spans the full attack window.
2. Open `cases/INC-2026-0314/handover.md`. For each finding, ask: does the recommendation column tell you the *next physical action*? If not, write the action yourself — this is exactly the gap DFIR handoffs die in.
3. Draft the case narrative (10–15 lines) in this shape, using only facts from the two samples:

```text
NARRATIVE — INC-2026-0314 (draft v1)
Between 06:05 and 06:32 UTC on 2026-03-14, an external source conducted an
SSH password-guessing campaign against app01 (sample data; T1110.001). The
campaign succeeded — an accepted root password at 06:32 — after which the
session created a new local account (T1136.001) and staged further tooling
via an outbound fetch. Segment conn records for the same window show
internal-to-internal probing consistent with reconnaissance (T1046).
Containment: host isolated 07:45 UTC; attacking source blocked at the edge.
Confidence: HIGH for the compromise itself; MEDIUM on attacker objectives
pending DFIR. Immediate next steps: memory acquisition, credential reset of
all accounts that logged into app01 in the prior 30 days, sweep for the
backdoor account across the estate.
```

4. Convert two narrative sentences into timeline rows with evidence references, and one into an ATT&CK mapping, verified with `node dist/cli.js attack --tech T1110.001`.
5. Close the simulation by writing the "open questions" list — a good narrative always ends honest.
:::
