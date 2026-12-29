# Blue Team Sentinel — Trainer Guide (Draft Edition)

**Prerequisites:** you have read the front matter and Module 0 of the book · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated prep time:** 3–4 hours before your first cohort

Welcome to the facilitator's side of Blue Team Sentinel. The book teaches the student; this guide teaches you. It contains the two course formats, the master timetables, per-module facilitation cues with tested demo scripts, lab-running procedure, a troubleshooting matrix, the assessment machinery, the slide-deck cue map for the accompanying deck, and the accessibility and safety rules that keep every class both safe and welcoming. Nothing here requires paid software, and everything here runs on the same free toolkit your students hold.

> [!KEY] **Key Concept — Your job is judgment, not transmission.** The book already explains the concepts. What a live facilitator adds is the part pages cannot do: running the demos so errors happen in front of everyone, catching misconceptions mid-discussion, and grading the evidence folder, not the personality. Every section below serves that job.

## Course Overview & Formats

Blue Team Sentinel ships in two facilitated formats. Both cover the same seven modules (0–6) and the same seven workbook labs (0–6); they differ in compression and homework.

### Format A — Six-Week Cohort (8–10 hours per week)

The default format and the one the book is paced for. Learners read roughly four hours a week, work three hours in labs, and spend one to two hours writing up evidence — the write-ups double as portfolio material. Meet synchronously once a week for 90 minutes (live demo, Q&A, lab kickoff) and keep the rest asynchronous. A weekly check-in message from you, keyed to that week's Evidence Checklist, is the cheapest intervention with the highest completion impact.

### Format B — Two-Day Workshop (09:00–17:00)

The compressed classroom delivery. Day 1 covers Modules 0–2 with Labs 0–2; Day 2 covers the incident-response block (Module 4 + Lab 4) and the AI block (Module 6 + Lab 6), with Modules 3 and 5 assigned as take-home deep dives so the workbook still completes. Non-negotiable prerequisite: every attendee reads Module 0 and completes the Preparation Checklist before arriving. A workshop where half the room is still running `npm install` at 09:20 loses its first lab; a workshop where everyone arrived ready gains two full labs.

### Learning Outcomes

By the end of either format, a learner who passes the workbook can:

1. **Map alerts to ATT&CK.** Take a raw alert and state its MITRE ATT&CK tactic and technique (for example `T1110.001` — Password Guessing), then verify the mapping against the official entry instead of guessing.
2. **Triage end-to-end.** Parse a raw log into events, screen it with detection rules, render a markdown triage report, and write a three-sentence executive summary a non-technical manager can act on.
3. **Dissect a phish.** Analyze an email's headers, authentication results (SPF, DKIM, DMARC), and attachments, then deliver a verdict whose every reason cites evidence — including the case where authentication passes and the mail is still malicious.
4. **Read the wire.** Detect a port scan by counting distinct ports per source, prove exfiltration with byte arithmetic they performed themselves, and identify beaconing from the gaps between connections.
5. **Run a case.** Convert findings into an incident ticket and a containment decision memo that weighs tradeoffs and names rejected options instead of shouting "nuke it."
6. **Write detections.** Author, validate, and tune detection rules with thresholds and grouping, and run an honest false-positive review on the matches.
7. **Handle the AI.** Wire an AI advisor into triage with human-in-the-loop controls: verify advice against evidence, implement a working fallback, and keep the accountability with a named human.

Each outcome maps to one module and one badge: `first-responder`, `triage-mechanic`, `phish-forensics`, `network-hound`, `case-builder`, `rule-smith`, `ai-handler`. The badge chain is the course's visible progress bar.

### Audience & Prerequisites

The audience is working adults and career switchers targeting junior SOC analyst work. Assume no IT degree; assume curiosity and a laptop. Required: a machine with 8 GB RAM (16 GB comfortable), a current browser, admin rights to install Node 22, and 8–10 hours a week (cohort format). Helpful but not required: basic command-line comfort and any prior exposure to networking. Do not let an applicant without those two "helpfuls" self-select out — the book's Environment A (portal sandbox, zero install) exists precisely for them.

### Class-Size Guidance

Cohort: 12–20 learners is the sweet spot; above 25, split the discussion into two rooms rather than diluting lab feedback. Workshop: 16–24 with one facilitator plus one teaching assistant per 12 learners — Lab 3's arithmetic and Lab 5's rule authoring both generate a queue of stuck learners, and one instructor per 24 will drown. Below 8 learners, run discussions seminar-style; the misconceptions tables in the next section become whole-room conversations.

## Master Timetable

### Six-Week Cohort Schedule

| Week | Module | Topics | Labs | Homework |
|---|---|---|---|---|
| 1 | Module 0 — Blue Teaming and the Modern SOC | SOC tiers and follow-the-sun shifts; the defense loop; the intrusion kill chain; ATT&CK tactics and techniques; the everyday ports table | Lab 0 — ATT&CK Mapping Drill and the Analyst's Compass (45–60 min) | 24-point ports flashcard quiz, logged in the evidence file; read Module 1 |
| 2 | Module 1 — Alert Triage and Log Analysis | What counts as telemetry; severity versus tier; thresholds and "group before you count"; the triage funnel; reading logs before code | Lab 1 — Triage a Brute-Force Attack in Three Commands (60–75 min) | Rewrite the executive summary for a named non-technical reader |
| 3 | Module 2 — Phishing and Email Forensics | Header anatomy; SPF/DKIM/DMARC in plain words; authentication versus brand; attachment analysis; safe handling in an isolated VM | Lab 2 — The Phish That Passed Every Check (60–75 min) | Module 2's end-to-end "Two Lures, One Campaign" simulation |
| 4 | Module 3 — Network Traffic Analysis | Packets, flows, and captures; the wire as ground truth; scan detection by distinct-port counting; byte arithmetic for exfil; beacon gaps | Lab 3 — Scans, Beacons, and a 46-Megabyte Goodbye (75–90 min, two sittings) | Notes on the module's five misconceptions, in the learner's own words |
| 5 | Module 4 — Incident Response and Case Management | Declare, escalate, close; preserving evidence; the case record; containment tradeoffs and rejected options | Lab 4 — From Findings to Incident: One Ticket to Rule Them All (75–90 min, one sitting) | Redraft the ticket after peer critique; add one open question and one decision trigger |
| 6 | Modules 5 & 6 — Detection Engineering, Threat Hunting, and AI-Augmented SOC Operations | `DetectionRule` anatomy; `loadRules` validation; false-positive review; the `TriageAdvisor` seam; verify, fallback, human accountability | Lab 5 — Write Detection Rules That Earn Their Keep (75–90 min) and Lab 6 — The AI Apprentice: Trust, Verify, Fallback (60–75 min) | Capstone: assemble the evidence folder, self-grade against the rubrics, draft the 30/60/90 action plan |

### Two-Day Workshop Timetable

| Day | Time | Activity | Lab cue | Materials |
|---|---|---|---|---|
| 1 | 09:00–09:20 | Welcome, honor rule, sandbox check: every attendee opens the portal Workbench or runs `npm test` | — | Preparation Checklist, projector |
| 1 | 09:20–10:30 | Module 0 live: SOC tiers, defense loop, kill chain, ATT&CK; demo the `attack()` lookup | Slide 7 → Lab 0 | Slide deck; ATT&CK bookmark |
| 1 | 10:30–10:45 | Break | — | — |
| 1 | 10:45–11:45 | Lab 0 — ATT&CK Mapping Drill and the Analyst's Compass, solo then pair-compare | Lab 0 | Lab 0 handout; six-alert sheet |
| 1 | 11:45–12:30 | Module 1 part one: telemetry, thresholds, group before you count | — | Slide deck |
| 1 | 12:30–13:30 | Lunch | — | — |
| 1 | 13:30–14:15 | Module 1 part two: live CLI triage demo on the brute-force sample | Slide 14 → Lab 1 | Terminal on projector; `samples/brutus-auth.log` |
| 1 | 14:15–15:30 | Lab 1 — Triage a Brute-Force Attack in Three Commands | Lab 1 | Toolkit, evidence folder template |
| 1 | 15:30–15:45 | Break | — | — |
| 1 | 15:45–16:30 | Module 2 live: header dissection, SPF/DKIM/DMARC, authentication versus brand | Slide 19 → Lab 2 | `samples/phishing-netflix.eml`; isolated VM demo |
| 1 | 16:30–17:00 | Lab 2 kickoff (first two tasks); remainder is evening homework; Day 1 debrief | Lab 2 | Workbench or local toolkit |
| 2 | 09:00–09:20 | Ports flashcard rematch (24-point quiz, best of two); Lab 2 verdict memos read aloud from two volunteers | Lab 2 | Flashcards; two memo excerpts |
| 2 | 09:20–10:00 | Module 3 orientation: flows versus packets, beacon arithmetic — then set Modules 3 and 5 as take-home deep dives | Lab 3 assigned | Slide deck; `samples/telly-exfil.jsonl` excerpt |
| 2 | 10:00–10:45 | Module 4: declare, escalate, close; the case record; containment tradeoffs | — | Slide deck |
| 2 | 10:45–11:00 | Break | — | — |
| 2 | 11:00–12:00 | Lab 4 — From Findings to Incident: One Ticket to Rule Them All (combined triage) | Lab 4 | Toolkit; combined event snippet |
| 2 | 12:00–13:00 | Lunch | — | — |
| 2 | 13:00–14:00 | Ticket critique round: two containment memos on screen, room prices the tradeoffs | Lab 4 | Volunteer memos (anonymized) |
| 2 | 14:00–14:45 | Module 6: the AI advisor seam; automate the floor, not the ceiling; MAS TRM-style governance in plain words | — | Slide deck |
| 2 | 14:45–15:30 | Advisor demo: `HeuristicAdvisor` output, then the dead-endpoint fallback drill | Slide 30 → Lab 6 | Terminal on projector |
| 2 | 15:30–15:45 | Break | — | — |
| 2 | 15:45–16:30 | Lab 6 — The AI Apprentice: Trust, Verify, Fallback | Lab 6 | Toolkit; unreachable endpoint drill |
| 2 | 16:30–17:00 | Assessment wrap: badge chain review, rubric self-grade, 30/60/90 action plan from the Student Guide | — | Rubric sheet; action-plan page |

Timing pressure valve: if Day 2 runs late, cut the ticket critique round to one memo, never cut Lab 6 — the fallback drill is the workshop's most transferable exercise.

## Facilitation Cues

Everything below is scripted to be spoken nearly verbatim. Adapt the voice, keep the beats.

### Module 0 — Blue Teaming and the Modern SOC

**Opening hook (30 seconds).** "It's 08:41 on a Monday at Meridian Parcel, a fictional logistics company we follow all course. The alert queue has forty-one items, your coffee is too hot to drink, and item one says only 'SSH authentication anomaly.' By Friday you will not only know what that means — you'll know what to do next. That's the whole promise of this course."

**Demo script.** Keep this one tiny — it buys vocabulary, not applause. From the `app/` directory:

```bash
node dist/cli.js attack --tech T1110.001
```

Realistic output:

```json
{
  "id": "T1110.001",
  "name": "Password Guessing",
  "tactic": "Credential Access",
  "url": "https://attack.mitre.org/techniques/T1110/001/"
}
```

Say: "Tactics are the *why*; techniques are the *how*. This single lookup turns 'someone was guessing passwords' into a precise string your SIEM can query and your manager can read."

**Discussion prompts.** Which of the SOC's three tiers would you enjoy most, and what does that tell you about your first job search? Why does closing an alert with a clear note count as doing the job rather than dodging it? What is an attack you have read about in the news, phrased as one tactic and one technique?

**Misconceptions.**

| Misconception | Why it's wrong | Remediation question |
|---|---|---|
| "ATT&CK is a checklist you complete once." | It is a shared language for describing behavior; techniques recur and combine, and coverage decays as tooling changes. | "Where in the matrix would an attacker go *after* T1110.001 succeeds?" |
| "Ports are good or bad." | No port is a verdict; Telnet on a 1998 router is nostalgia, Telnet on a 2026 backup server is an incident. | "Is SSH inbound to a web server suspicious? Build me the case both ways." |
| "The SOC's job is to stop attacks." | Its job is to *notice and respond* — detection, triage, containment — and to shorten dwell time when prevention fails. | "If prevention worked perfectly, what would this room do all day?" |

**Timing risk.** The ports table is a tarpit: learners will happily spend thirty minutes on it. Cap the live walk-through at ten minutes and push the rest into the Lab 0 flashcards, where scoring out of 24 makes it a game instead of a lecture.

### Module 1 — Alert Triage and Log Analysis

**Opening hook (30 seconds).** "Overnight, three thousand alerts arrived. One of them is a break-in. Everything else is noise with a severity label. Today you learn the funnel that finds the one — and you'll never read a log the same way again."

**Demo script.** From `app/`:

```bash
node dist/cli.js triage --input samples/brutus-auth.log
```

Realistic output (abridged; the `generatedAt` stamp differs every run):

```log
# Triage Report — samples/brutus-auth.log

Triage of samples/brutus-auth.log (47 events) produced 1 finding, worst
severity critical. Top items: SSH credential brute force (26x, critical,
T1110.001). Immediate attention: Confirm the source IP is external, review
successful logins from the same IP, then block at the edge and reset
affected credentials.

| Severity | Finding | Count | ATT&CK | Rule |
| critical | SSH credential brute force | 26 | T1110.001 | SSH-BRUTE-001 |
```

Then show the funnel's raw end:

```bash
grep -c "Failed password" samples/brutus-auth.log
```

Which prints `26`. The arithmetic is the lesson: dozens of raw lines collapse into one finding because the rule groups by `src_ip` and counts within a window. Also run `node dist/cli.js ioc --input samples/brutus-auth.log` and ask the room which extracted indicator is *not* the attacker — someone will spot the `cdn-updates.example` download URL, which sets up the follow-on behavior discussion.

**Discussion prompts.** Why does one failed password from an admin workstation deserve silence, while six from one external IP deserve a page? What makes a finding trustworthy — the tool or your read of the exemplar? What would you lose if you skipped the raw-log glance and let the report speak?

**Misconceptions.**

| Misconception | Why it's wrong | Remediation question |
|---|---|---|
| "More alerts means more security." | Untriaged volume is how real intrusions drown; a queue nobody reads is zero coverage at higher cost. | "Which is safer: 300 alerts you fully triage or 3,000 you skim?" |
| "The alert's severity is the incident's severity." | Severity is a rule's opinion before context; a high alert on a honeypot is a success, a low alert on a domain controller is a question. | "What would raise or lower this medium alert after you read the raw log?" |
| "The tool said it, so it's true." | The rule matched a pattern; only your read of timestamps, sources, and outcomes turns a match into a verdict. | "Show me the exemplar line and tell me what it does *not* prove." |

**Timing risk.** Learners want to leap from demo to regex golf. Hold the line: Lab 1's slow-versus-fast threshold race teaches more than any clever pattern. If the room is fast, run the threshold race live on the projector rather than extending the slide section.

### Module 2 — Phishing and Email Forensics

**Opening hook (30 seconds).** "I'm reading you an email's display name: 'Netflix Member Services.' The SPF check passes. The DKIM check passes. Now the question that gets you paid: is this email from Netflix? Hold your answer until the demo."

**Demo script.** From `app/`:

```bash
node dist/cli.js email --input samples/phishing-netflix.eml
```

Realistic output:

```json
{
  "from": "billing@phishexample.net",
  "displayName": "Netflix Member Services",
  "returnPath": "bounce@phishexample.net",
  "replyTo": "runpayments@fastmail-cache.example",
  "spf": "pass",
  "dkim": "pass",
  "dmarc": "none",
  "spfDomain": "phishexample.net",
  "verdict": "malicious"
}
```

Walk the room down the two gaps: SPF authenticated *phishexample.net*, not the brand in the display name — authentication proves the sender owns their domain, not that the domain is the brand it claims. And the `replyTo` domain differs from the `From` domain, diverting replies off-brand. The full reasons list also flags the disguised attachment (`Invoice_2026_03.pdf.bin` masquerading as an octet stream). Note the attachment reason appears twice in the parser output; use it as a one-minute tuning aside — deduplication is a legitimate improvement, and saying so out loud models the right instinct about tooling.

**Discussion prompts.** Why do attackers bother passing SPF and DKIM at all? What is the difference between the gateway's view and the mailbox's view, and which one did the victim see? What would you do differently if this email had DMARC `fail` instead of `none`?

**Misconceptions.**

| Misconception | Why it's wrong | Remediation question |
|---|---|---|
| "Green checkmarks mean safe." | Authentication verifies domain ownership, not intent; a competent phish passes every check by design. | "SPF passed for phishexample.net — what exactly did that prove, and what didn't it?" |
| "The verdict is a feeling from the preview." | A verdict is a claim; every reason must point at a header, an attachment fact, or a policy result. | "Read me your verdict memo — which reason would survive a lawyer?" |
| "Scanned attachments are safe." | Gateway scans miss novel payloads; analysis happens in an isolated VM, on the sandbox, never on a phone or a personal laptop. | "Where does your cursor hover when you 'just check' the attachment?" |

**Timing risk.** Safe handling can balloon into a lecture. Five minutes, one rule — never open live lures on hardware you cannot wipe — plus a pointer to your organization's policy. The isolated-VM story belongs to the lab, not the slides.

### Module 3 — Network Traffic Analysis

**Opening hook (30 seconds).** "The server says: no detections, patches current, nothing weird in host logs. The server team shrugs. Now the uncomfortable question — if the machine is lying, who isn't? The wire. Traffic on the wire cannot be edited by a compromised host after the fact."

**Demo script.** From `app/`:

```bash
node dist/cli.js triage --input samples/telly-exfil.jsonl --format network
```

Realistic output (abridged):

```log
Triage of samples/telly-exfil.jsonl (30 events) produced 1 finding, worst
severity medium. Top items: Large outbound transfer repetition (30x, medium,
T1048). Immediate attention: Correlate with DLP and backup schedules;
verify whether the peer endpoint is an approved destination.
```

Then the teaching beat that makes Module 3 land: open the second sample, `node dist/cli.js triage --input samples/webshell-portscan.jsonl --format network --json`, and read the finding — `NET-CONN-BURST-001`, 30 connections in under two minutes, `T1046` under Discovery. Two files, two stories, one attacker team. Close with the beacon arithmetic on the whiteboard: 96 bytes outbound every minute, minute after minute — regularity, not volume, is the tell.

**Discussion prompts.** Why do analysts call network telemetry ground truth? Why is a flow record usually more useful than the packets for triage, and when does that reverse? What is the cost of averaging when you hunt for beacons — what does one quiet hour do to a mean?

**Misconceptions.**

| Misconception | Why it's wrong | Remediation question |
|---|---|---|
| "Encrypted traffic is invisible." | Payloads are hidden, but endpoints, ports, timing, and byte counts are still readable — behavior survives encryption. | "What can you still say about this HTTPS session without decrypting it?" |
| "Big transfer equals exfiltration." | Volume without direction and baseline is noise; backups are big too. Direction, destination approval, and schedule correlation decide. | "This 46 MB outbound — name three questions before you call it theft." |
| "You need Wireshark open to do network analysis." | Most triage happens over flows; capture tools matter for the deep questions, not the daily funnel. | "Which of today's questions needed packet bytes, not flow records?" |

**Timing risk.** In the workshop format this module is an orientation only; the temptation is to run the whole Lab 3 live. Do not — assign it as the take-home deep dive and spend the saved minutes on Lab 4, which cannot be self-taught as well.

### Module 4 — Incident Response and Case Management

**Opening hook (30 seconds).** "You've confirmed the intrusion. Congratulations — now for the hard part: writing the sentence that gets the web server isolated *without* taking the intranet portal down with it. Process beats heroics, and the paperwork is the process."

**Demo script.** Show the combined triage that Lab 4 builds from — the same funnel, two event streams:

```bash
node dist/cli.js triage --input samples/webshell-portscan.jsonl --format network --report lab4-report.md
```

Then contrast two containment memos on the projector (write them yourself the night before): memo one, "block all six IOCs now" — which blocks the victim's own web server; memo two, attacker asset versus victim asset separated, each action priced, open questions named, including the honest line "exfiltration not assessed; egress logs not yet collected." Ask the room which memo a shift lead acts on in ninety seconds. Everyone picks memo two; the lesson writes itself.

**Discussion prompts.** When do you declare an incident versus keep triaging? What does "evidence preserved" actually require — name the three artifacts. Who signs the verdict, and why is that question the whole governance story?

**Misconceptions.**

| Misconception | Why it's wrong | Remediation question |
|---|---|---|
| "Containment means reimage." | Premature destruction destroys evidence and scope; containment is a priced decision with a lighter option first where risk allows. | "You can isolate, not wipe, the host — what do you gain and what do you risk?" |
| "An IOC is a verdict." | An IOC is a string; your annotation gives it meaning, and two of six IOCs may be your own victim hosts. | "Block all six indicators — read me what breaks in five minutes." |
| "Case notes are bureaucracy." | The case record is what survives shift changes, audits, and court; unrecorded work is unproven work. | "Your successor reads only your ticket — what will they get wrong without your notes?" |

**Timing risk.** This module generates the best arguments of the course. Budget them: ten minutes of structured disagreement on containment, then move. Unstructured, one debate can eat the Lab 4 block, and Lab 4 is the workbook's judgment centerpiece.

### Module 5 — Detection Engineering and Threat Hunting

**Opening hook (30 seconds).** "Every rule you will inherit in your first job was written by someone who got paged for it at 3 a.m. Today you learn to write rules worth being paged for — and rules that quietly ruin someone's week."

**Demo script.** Two beats. First, validation — bad rules die at the door. A deliberately broken rule:

```json
[{ "id": "BAD-RULE-001", "name": "broken", "pattern": "(" }]
```

```bash
node -e "const { loadRules } = require('./dist/index.js'); try { loadRules(JSON.stringify([{ id: 'BAD-RULE-001', name: 'broken', pattern: '(' }])); } catch (e) { console.log(e.message); }"
```

Realistic output:

```log
rejection: Rule BAD-RULE-001: missing or empty field "description"
```

The exact, named rejection is the point: validation with a reason beats silent misbehavior. Second beat, anatomy — show the module's `WIN-SVC-7045-001` rule: `field: "EventID"`, `pattern: "^7045$"`, tactic Persistence, technique `T1569.002`, no threshold because one new service installation always deserves one look. Contrast it with `SSH-BRUTE-001`'s threshold (five failures in 120 seconds grouped by `src_ip` in the built-in pack) and ask why one rule counts and the other doesn't.

**Discussion prompts.** Why does `groupBy` change the meaning of a threshold entirely? What makes a false positive acceptable — and what makes one unacceptable? What is the difference between a rule you build and a hunt you run?

**Misconceptions.**

| Misconception | Why it's wrong | Remediation question |
|---|---|---|
| "A rule that never fires is a good rule." | Silence usually means the pattern or field is wrong, not that the network is clean; test rules against known-bad data. | "Your rule has fired zero times in six months — prove that's healthy." |
| "Regex can do everything." | Precise normalized fields beat pattern golf; raw-line matching is the fallback, not the default. | "The parser gives you an `EventID` field — why are you matching the raw line?" |
| "Tuning means making rules quieter." | Tuning aligns the rule with reality; sometimes that means more sensitivity on a narrower question. | "You cut the false positives in half — what did you possibly lose?" |

**Timing risk.** Regex overload is contagious: one enthusiast can turn the room into pattern poets. Redirect to the two rules Lab 5 actually requires and bank the enthusiasm for the stretch goals.

### Module 6 — AI-Augmented SOC Operations

**Opening hook (30 seconds).** "An AI drafts your triage note in four seconds, fluent and confident. One problem: it says 'critical' and it is wrong. Fluency reads as authority, and humans defer to authority — especially at 3 a.m. Today you learn the seam that keeps the AI useful without letting it decide."

**Demo script.** Two beats, both real. First, the deterministic advisor on the brute-force report:

```bash
node -e "const { HeuristicAdvisor, BUILTIN_RULES, parseAuthLog, triage } = require('./dist/index.js'); const fs = require('fs'); const events = parseAuthLog(fs.readFileSync('samples/brutus-auth.log','utf8'), 'demo'); const report = triage(events, BUILTIN_RULES, 'demo auth'); new HeuristicAdvisor().advise(report).then(a => console.log(JSON.stringify(a, null, 2)));"
```

Realistic output (abridged):

```json
{
  "summary": "1 finding(s) in demo auth, worst severity critical; start with the SSH credential brute force finding.",
  "priority": "critical",
  "steps": [
    "[critical] SSH credential brute force (26 events): Confirm the source IP is external, review successful logins from the same IP, then block at the edge and reset affected credentials.",
    "Confirm the timeline: correlate successful logins and lateral movement from the same source before containment."
  ],
  "caveats": ["Heuristic advice — derived only from this report, no external c..."]
}
```

Second beat, the failure drill: build `RemoteAdvisor` against `http://127.0.0.1:9/v1/chat/completions` — port 9, the discard protocol, where nothing listens — and show the fallback catch: primary rejects, pipeline degrades to `heuristic`, triage continues. The console lines read like a handover: `[primary] remote failed: ...` then `[fallback] degrading to heuristic`. Say the sentence that summarizes the module: "Automate the floor, not the ceiling — first drafts, summaries, hints are the AI's; verdicts, containment, and sign-off stay human."

**Discussion prompts.** Which steps in the advice are supported by the findings, and which are fluent filler? What would make you *not* accept a critical priority from the AI? Which of the MAS TRM-style governance principles — inventory, owner, validation, monitoring, explainability, fallback — does this demo satisfy, and which are missing?

**Misconceptions.**

| Misconception | Why it's wrong | Remediation question |
|---|---|---|
| "AI severity is final." | Priority stays a human decision; the ticket records both opinions and the reason, and the analyst's name — not the model's — goes on the verdict. | "The AI says critical, your read says high — what goes in the ticket?" |
| "Validated output means true output." | Schema validation checks the shape, not the facts; an Advice can be perfectly formed and confidently wrong. | "Show me where the JSON schema would have caught a hallucinated IP." |
| "The fallback is optional polish." | Models, networks, and quotas fail on their own schedule; without a guaranteed floor, one dead endpoint silences your pipeline. | "Your remote advisor just died mid-shift — narrate the next ninety seconds." |

**Timing risk.** This module starts the best arguments and the worst digressions (model philosophy, vendor comparisons). The demo is the anchor: when the room drifts, rerun the port-9 failure and return to the checklist.

## Lab Facilitation

The workbook's seven labs (0–6) are self-contained, badge-gated, and designed for three environments — Environment A (the portal browser sandbox, zero install, samples preloaded), Environment B (local Node 22 plus the toolkit, run with `npx tsx labN.ts` from `app/`), and Environment C (a full home lab with Wazuh, Wireshark, and virtual machines). Your responsibilities as facilitator:

**Grouping.** Labs 0, 1, 2, and 6 run best solo-then-pair: each learner attempts the tasks alone, then pairs compare evidence before you debrief. Labs 3 and 4 run best in trios with rotating roles (driver, reader, skeptic) — the skeptic role exists precisely to ask "what does this number not prove?" Lab 5 runs solo, because the false-positive review is a personal judgment call; pair only for the cross-check.

**Evidence checkpoints.** Every lab ends with an Evidence Checklist of named artifacts under `evidence/` (for example `evidence/lab1-report.md`, `evidence/lab0-port-quiz.md`, `evidence/lab1-threshold-notes.md`). Run checkpoints at three moments: five minutes in (everyone has the folder created and named correctly), midpoint (first artifact captured verbatim, not paraphrased), and close (checklist sweep, self-grade against the lab rubric). A missing artifact caps Method discipline at Beginning — enforce the naming from minute five and you prevent every downstream dispute.

**Answer-key discipline.** The workbook's answer key is for *after* the attempt — that is the honor rule, and learners log an attempt-before-key note as evidence. Enforce it three ways: never project the key, timebox key access to the debrief, and require the learner's wrong first guesses to stay visible in the artifacts (Lab 0's mapping worksheet explicitly preserves pre-verification guesses — praise their presence, not their neatness). One calibration note: sample sets evolve between print runs, and a printed expectation can drift from the live output. Always run every demo the morning of class and re-key any changed number before students arrive; when the printed expectation and the live output disagree, the live output wins, and you say so openly — watching you re-key a number is itself a lesson in evidence-first thinking.

**Rubric calibration.** Before your first cohort, grade one past evidence folder (yours, honestly produced) alongside a colleague, compare levels per criterion, and reconcile disagreements out loud — most first-time disagreement sits on the line between Proficient and Exemplary on Communication. Anchor to the workbook's rule: grade from the evidence folder alone, before any conversation. Speed is never a criterion; the time budgets are scaffolding, not gates. In the workshop format, run peer self-grading with the four-criteria sheet and spot-audit two folders per class yourself.

## Troubleshooting Matrix

| Symptom | Likely cause | Fix |
|---|---|---|
| `npm install` warns about engine versions or behaves oddly | Node older than 22 | Install Node 22 LTS (`nvm install 22`), verify with `node -v`, reinstall |
| `node dist/cli.js` prints "Cannot find module" | The build was never run — `dist/` is produced by the build, not the clone | Run `npm install && npm run build` in `app/`, then retry |
| Zero findings on the brute-force sample | Running from the repo root, so `samples/brutus-auth.log` resolved to nothing | `cd` into `app/` first, or pass the full path to `--input` |
| Parser yields garbage or zero events | Wrong `--format`: `auth` for syslog, `windows` for JSON-lines Sysmon-style files, `network` for conn-style JSON lines | Match the format flag to the file type; when in doubt, `head` the file first |
| Threshold rule never fires despite obvious attack | `windowSeconds` misread (it is seconds, not minutes) or `groupBy` omitted, so counting logic differs from expectations | Test the rule with `count: 1` to prove matching works, then restore the threshold and explain the group semantics aloud |
| `loadRules` rejects the rule JSON | A required field is missing or empty, or the pattern is not a valid regex | Read the thrown reason (it names the rule id and field — that is the feature), fix, revalidate |
| Browser tab freezes when a student "improves" a pattern | Regex overload — nested quantifiers or unbounded alternation causing heavy backtracking | Kill the tab, rewrite anchored and simple, prefer a precise `field` over `raw`; make the failure itself a teaching moment |
| Portal saves vanish between sessions in the browser sandbox | Private-browsing mode blocks IndexedDB persistence, or site data was cleared | Use a normal window and allow site data; as a backup, export evidence to files after each task — the evidence folder habit covers this anyway |
| Portal charts render blank or slowly in the browser sandbox | WebGL unavailable (old GPU driver, remote desktop, locked-down VM) | The portal falls back to 2D rendering — allow the fallback, or enable hardware acceleration; every chart also has a table equivalent, so no learner is blocked either way |
| Learner insists an event happened at 17:00, log says 09:00 | Timezone confusion: all sample timestamps are ISO-8601 UTC; browsers and shells display local time | Compare in UTC only during the course; have the learner annotate one event in both timezones as evidence |
| Flashcard answers disagree ("1433 is MySQL, no — MSSQL") | Ports/table confusion between similar services | Re-run the Lab 0 24-point quiz after the disagreement; the answer key's table is the arbiter, and both directions of the card matter |
| `npx tsx lab1.ts` reports tsx missing | Running outside `app/` or devDependencies not installed | Run from `app/` after `npm install`; alternatively use the CLI cross-checks each lab provides |
| `npm test` fails after a student edited a sample file | Samples are deterministic fixtures; edits break the expected outputs | Restore the sample, re-run; all practice experiments belong in new files, never in `samples/` |

## Assessment & Rubrics

The workbook's four criteria — Technical accuracy, Method discipline, Communication, and Judgment and safety — are graded at three levels: Beginning, Proficient, Exemplary. The full descriptors live in the workbook's rubric file; your job is calibration, not reinvention. The suggested process per lab, from the rubric's own facilitator guidance:

1. **Checklist sweep.** Every Evidence Checklist item exists with plausible content, or it does not. Missing artifacts cap Method discipline at Beginning.
2. **Spot-check three numbers.** Pull three expected values from the answer key (a count, a timestamp, a ratio) and verify them against the learner's captured output.
3. **Read one artifact end-to-end.** The lab's centerpiece — Lab 1's report, Lab 2's verdict memo, Lab 4's ticket — read as a shift lead would; Communication is graded here.
4. **Interview on one decision.** One "why" question — why that threshold, that containment set, that verdict. A learner who answers "the AI told me" or "the report said so" without connecting to evidence is Beginning on Judgment and safety, whatever the folder looks like.

**Pass thresholds.** A lab is passed at Proficient or better on at least three of the four criteria — one weak area is human; patch it with the answer key's remediation notes before the next lab. The workbook as a whole is passed when all seven labs pass individually *and* Lab 4 and Lab 6 reach Proficient on Judgment and safety specifically — those are the two labs where weak judgment does real-world damage. Exemplary overall requires Exemplary on at least two criteria across three or more labs, with nothing below Proficient anywhere.

**Remediation paths.** Grade the work; remediate the learner — a Beginning score is a to-do list, not a verdict. The rubric's remediation map is your shortcut: re-run mismatched tasks with a written "why" sentence for Technical accuracy; re-run one lab strictly in order with the checklist open for Method discipline; rewrite the weakest memo for a named non-technical reader for Communication; add a rejected option and a decision trigger to every memo, re-grading Lab 4 and Lab 6 first, for Judgment and safety. Require redo of only the affected tasks, then re-grade the new artifacts — the loop, not the score, is the assessment.

## slide-deck cue map

The accompanying PPTX follows this map; slide numbers below are positions in the deck. "Says" is the facilitator's through-line; "Cue" is the demo or lab that follows.

| # | Slide title | Facilitator says | Cue |
|---|---|---|---|
| 1 | Welcome to Blue Team Sentinel | The course promise: paid to notice things; formats and badges named | — |
| 2 | Why Blue Teams Exist | Every organization is under low-grade attack; the economics of dwell time | — |
| 3 | Inside the Modern SOC | Tiers L1–L3 and follow-the-sun shifts; nobody works 3 a.m. alone | — |
| 4 | The Defense Loop | Detect, triage, contain, eradicate, recover, learn — then loop | — |
| 5 | The Intrusion Kill Chain | Seven stages; where defenders get free looks | — |
| 6 | ATT&CK in Plain Words | Tactics are why, techniques are how; the lingua franca pitch | Demo: `attack --tech T1110.001` |
| 7 | The Ports That Pay Rent | The twelve-port working set; ports are context, not verdicts | Cue: Lab 0 |
| 8 | Lab 0 — ATT&CK Mapping Drill | Six alerts, commit with ink, verify with the `attack()` helper | Run Lab 0 |
| 9 | Lab 0 Debrief | The one alert most rooms misplace, and why | — |
| 10 | What Counts as Telemetry | Good events carry stable ids, UTC timestamps, fields, raw line | — |
| 11 | Group Before You Count | Thresholds plus grouping is the atom of detection | — |
| 12 | Reading a Log Line | Eyes before code; the raw glance is the discipline | — |
| 13 | Live Demo: Overnight Brute Force | 47 events, one critical finding, 26 matches, `SSH-BRUTE-001` | Demo: `triage --input samples/brutus-auth.log` |
| 14 | The Executive Summary | Three sentences a manager can act on; verdict, evidence, actions | Cue: Lab 1 |
| 15 | Lab 1 — Triage a Brute-Force Attack | Three commands, two thresholds, one honest summary | Run Lab 1 |
| 16 | Anatomy of an Email | Headers, display name, return path, reply-to | — |
| 17 | SPF, DKIM, DMARC in Ninety Seconds | Authentication proves domain ownership, nothing more | — |
| 18 | The Phish That Passed Every Check | Everything green except the truth; the two gaps | Demo: `email --input samples/phishing-netflix.eml` |
| 19 | Safe Handling Rules | Isolated VM or sandbox only; never live links; five minutes, one rule | Cue: Lab 2 |
| 20 | Lab 2 — The Phish That Passed Every Check | Parse, extract IOCs, verdict memo with evidence per reason | Run Lab 2 (Day 1 kickoff / Day 2 warm-up) |
| 21 | Packets, Flows, Captures | Flows for daily work; captures for the deep questions | — |
| 22 | The Wire Is Ground Truth | A compromised host can lie; the network cannot | — |
| 23 | Beacon Arithmetic | Regularity over volume; the averaged beacon is the near-miss | Demo: `triage --input samples/telly-exfil.jsonl --format network` |
| 24 | Module 3 and 5 at Home | Workshop only: what the take-home deep dives owe you | Cue: Labs 3 and 5 assigned |
| 25 | Declare, Escalate, Close | The three doors; closing with notes is doing the job | — |
| 26 | The Case Record | What survives shift changes, audits, and court | — |
| 27 | Containment Is Priced | Victim assets versus attacker assets; rejected options named | Demo: two memos contrasted |
| 28 | Lab 4 — From Findings to Incident | Combined triage, one ticket, one memo with tradeoffs | Run Lab 4 |
| 29 | Rules That Earn Their Keep | `DetectionRule` anatomy; validation dies at the door with a reason | Demo: broken-rule rejection |
| 30 | Automate the Floor, Not the Ceiling | AI drafts, humans decide; the advisor seam and the fallback | Demo: `HeuristicAdvisor`, then port-9 fallback |
| 31 | Lab 6 — The AI Apprentice | Trust, verify, fallback; write the personal checklist | Run Lab 6 |
| 32 | Badges and Thresholds | Seven badges, four criteria, Proficient-on-three-to-pass | — |
| 33 | Your 30/60/90 | Portfolio, resume bullets, community contribution | Cue: Student Guide action plan |
| 34 | Where to Keep Going | Modules 3 and 5 deep dives, Sigma contribution, home lab | — |

## Accessibility & Safety

**Sandbox-only data rule.** Every byte of course data is synthetic *sample data* — private RFC1918 addresses, `example`-style domains, timestamps fixed on 2026-03-14, no real-party content. Keep it that way: never paste a real phishing email, a real credential, or a real IOC into class material, and never publish lab IOCs externally as threat intelligence — the workbook's rubric treats that as a Judgment and safety failure. If a learner brings a real suspicious email to class, the answer is your organization's reporting channel, not the projector.

**No live phishing links.** Facilitators must not click, shorten, or distribute live lure URLs — no "safe" demo link exists, and one mis-click in front of a class models the exact behavior the course forbids. All phishing analysis uses the bundled `.eml` sample, opened in the portal sandbox or an isolated VM, with attachments extracted only inside that environment. State the rule aloud on Day 1 and again before Lab 2; the repetition is the point.

**Screen-reader notes.** The course is text-first by design, which makes it unusually screen-reader friendly. The CLI reports and all evidence artifacts are plain markdown; the portal Workbench exposes its tables as real HTML tables with text alternatives for every chart; all figures in the deck carry spoken captions (read the caption verbatim — it was written for that purpose). Provide the ports table and the rubric as text files in advance, not only as slides. Severity color-coding is always paired with a text label — never rely on color alone when you narrate findings.

**Keyboard navigation.** The portal Workbench is operable end-to-end by keyboard, and the CLI path (Environment B) is inherently screen-and-keyboard-only — if a learner prefers it, the entire workbook completes without touching a mouse. In the room: keep the terminal font at 18 points or larger, hand out the demo commands as a printed cheat sheet so nobody transcribes from the projector, and give the slide deck and lab handouts to learners before class, not after. Ask, at registration, whether anyone needs materials early or in a specific format — the answer changes your prep, not your content.

One closing habit for every format: end each session by naming the next badge in the chain and the one skill it proves. Learners who can state what they are about to earn finish courses; learners who only see a syllabus, less often.
