# Blue Team Sentinel — Student Guide (Draft Edition)

**Prerequisites:** none — this guide is the front door · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 30 minutes to read now, then alongside every module

## Welcome & Outcomes

You are about to learn the job of noticing things for a living. Over seven modules and seven labs, you will go from "what is a SOC?" to triaging a real brute-force attack, dissecting a phishing email that passed every automated check, proving a data theft with arithmetic you did yourself, writing the incident ticket that contains an intrusion, authoring detection rules that earn their keep, and putting an AI assistant on your pipeline — with the guardrails that keep it honest. Everything runs on free, open-source tooling, and every incident is synthetic and safe to touch.

**About the author.** Sean Wong is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified Technical Trainer based in Singapore. He works at the intersection of agentic AI engineering and cybersecurity operations, designing secure, AI-augmented systems for high-stakes environments. Through training in Singapore and regulated industries, he helps engineers and technical leaders move from experimental AI pilots to resilient production systems.

**How to use this guide.** This guide travels with the book and the workbook — it does not replace them. Before week one (or Day 1 of a workshop), work through the Preparation Checklist below. During each module, read the summary here first so you know where the module is taking you, then read the module itself, then do its lab with the Lab Companion paragraph open beside you. When you finish a module, answer its three checkpoint questions *in writing* before flipping to the answer section — the written attempt is what makes the answers stick. In a facilitated cohort, your trainer uses the Trainer Guide alongside this one; in self-study, you are the trainer, so borrow their discipline: attempt first, check second, and never skip the evidence.

> [!KEY] **Key Concept — Attempt before answer, always.** The book's honor rule applies to this guide too. A checkpoint question you answer wrong, then correct, teaches you more than one you answer right on the first try. Log the wrong answer in your evidence notes — it is proof of method, not of failure.

## Preparation Checklist

Do every item below before your first session. Budget ninety minutes total; each item is small, and together they guarantee your first lab is spent analyzing, not installing.

- [ ] Install **Node 22** or newer and confirm it: `node -v` prints a version beginning with `v22` (use `nvm install 22` if your machine has an older Node).
- [ ] **Clone the course repository** to a folder you control (not a synced-desktop folder with file locks).
- [ ] From the `app/` directory, run **`npm install`** and let it finish without errors.
- [ ] Run **`npm run build`** and confirm `dist/cli.js` now exists — the build produces the CLI and library you will use all course.
- [ ] Run **`npm test`** and see the Vitest suite pass; a green suite means your environment is sound before you change anything.
- [ ] Take the **portal tour**: open the browser sandbox (or `dist-demo/index.html` locally) and complete the guided look-around — open the Workbench, create a notebook, and confirm the `samples/` files are preloaded. If you prefer the CLI, run `node dist/cli.js attack --tech T1110.001` and expect the Password Guessing lookup back.
- [ ] Make the **ports flashcards**: twelve cards from the Module 0 table (20/21, 22, 23, 25, 53, 80, 443, 135/139/445, 1433/3306, 3389, 5900, 8080), each quizzed in two directions — port to service, and fact to port. Your Lab 0 quiz scores out of 24.
- [ ] Create the **ATT&CK bookmark**: the official MITRE ATT&CK site in your browser toolbar, plus the free ATT&CK Navigator. You will verify every technique mapping against the real page, never from memory.
- [ ] Create your **`evidence/` folder** with empty subfolders `lab0/` through `lab6/`. Every lab's checklist names its artifacts; capturing them as you go is the single best habit this course teaches.
- [ ] Read the book's front matter and **Module 0** before session one — both formats assume it, and the workshop pace does not wait for readers.

> [!PITFALL] **Pitfall Trap — The Install on Class Day.** The most common first-day failure is arriving with Node 21, no build, and an evidence folder that does not exist. The second most common is doing the install inside private browsing mode and then wondering why the portal forgot everything — the sandbox needs normal browser storage to save your work. Do the checklist the weekend before; the course's clock starts on analysis, not on downloads.

## Module Summaries

Each summary tells you what the module covers, why it matters, when it applies, and how you will practice it — the same four questions the module itself asks. Three checkpoint questions follow each one; answers are in the Checkpoint Answers section at the end of this guide.

### Module 0 — Blue Teaming and the Modern SOC

What: the landscape. You meet the blue team (the defenders), the SOC's three tiers, the follow-the-sun shift pattern, the defense loop, the intrusion kill chain, and MITRE ATT&CK — the shared language that turns "someone was guessing passwords" into `T1110.001`, a string any SIEM can query. A working set of twelve ports gets its own table, because alerts constantly reference ports and interviews expect you to know them. Why: you cannot triage what you cannot name; vocabulary is the entry ticket. When: from your very first alert, and in every interview. How: the Simulation maps five real alerts to ATT&CK, and Lab 0 has you mapping six alerts with ink before you verify anything. Checkpoint questions:

1. In ATT&CK, what is the difference between a *tactic* and a *technique*?
2. Why does closing an alert with a clear, complete note count as doing the job, not dodging it?
3. What is the one question to ask about any conversation on any port?

### Module 1 — Alert Triage and Log Analysis

What: the Tier-1 core skill. What counts as telemetry, what makes a good event (stable id, UTC timestamp, fields, raw line), and the funnel that turns thousands of overnight alerts into a handful of decisions: parse into events, screen with detection rules, render the report, write the verdict. The module's load-bearing idea is **group before you count** — a threshold only means something when counting happens per actor, within a window. Why: triage is where SOCs win or drown; unread queues are how intrusions stay invisible. When: every shift, and whenever severity surprises you. How: you run the toolkit against `samples/brutus-auth.log`, watch a rule collapse dozens of raw lines into one critical finding, and race two thresholds in Lab 1. Checkpoint questions:

1. Why does adding `groupBy: "src_ip"` to a threshold rule change its meaning entirely?
2. What four things does `triage()` return in a `TriageReport`?
3. Why glance at the raw log before running any code?

### Module 2 — Phishing and Email Forensics

What: the anatomy of a suspicious email. Header fields (From, display name, return path, Reply-To), the authentication trio SPF, DKIM, and DMARC explained in plain words, attachment analysis, and the distinction that runs the whole module: authentication proves the sender owns their *domain*, not that the domain is the *brand* it displays. Why: phishing still tops the charts because it attacks the cheapest vulnerability — a busy human. When: gateway triage, user reports, and any time a green checkmark tempts you to stop thinking. How: you dissect `samples/phishing-netflix.eml`, whose SPF and DKIM pass while the verdict is still malicious, extract its indicators, and write a verdict memo where every reason cites evidence. Checkpoint questions:

1. SPF passed for `phishexample.net` — what exactly did that prove, and what did it not prove?
2. The email's `dmarc` result is `none`. Why does that matter even with SPF and DKIM passing?
3. Where do you open a suspicious attachment, and where do you never open it?

### Module 3 — Network Traffic Analysis

What: reading records of what traveled the wire — packets, flows, and full captures — and judging them against a baseline. You learn why network evidence is called ground truth (a compromised host can edit its own logs, but not the traffic the network already saw), how to detect a port scan by counting distinct destination ports per source, how to prove exfiltration by comparing outbound to inbound bytes with arithmetic you did yourself, and how to spot beaconing from the *gaps* between connections. Why: when host-based tools go quiet — because they were silenced — the wire still talks. When: the server says clean, your instinct says otherwise. How: the module walks `samples/telly-exfil.jsonl`, and Lab 3 gives you two files, two stories, one attacker team. Checkpoint questions:

1. Why do analysts call network telemetry ground truth?
2. Describe the simplest reliable way to detect a port scan in flow data.
3. For hunting beacons, why is regularity more telling than volume?

### Module 4 — Incident Response and Case Management

What: what happens after a finding is confirmed. The declare-escalate-close decision doors, evidence preservation, the case record that survives shift changes and audits, and containment as a *priced* decision — every action carries a cost, and rejected options are named with reasons instead of hidden. Why: process beats heroics; unrecorded work is unproven work, and the ticket is what leadership actually reads. When: when a finding graduates to an incident, and in every interview that asks "walk me through your response." How: Lab 4 has you combine two event streams into one triage, render the report, and write an incident ticket plus a containment memo — where the classic mistake ("block all six IOCs now") would take the victim's own web server offline. Checkpoint questions:

1. What must every containment action in your memo carry besides the action itself?
2. What is wrong with the instruction "block all six IOCs now"?
3. What belongs in a case record even when the answer is uncomfortable?

### Module 5 — Detection Engineering and Threat Hunting

What: flipping from consuming rules to writing them. The anatomy of a `DetectionRule` (id, severity, tactic, technique id, field, pattern, threshold with grouping), validation with `loadRules` — where bad rules die at the door with a named reason — and the false-positive review that separates a rule that fires from a rule that earns its keep. You also learn why rules decay and hunting persists: signatures age, hypotheses renew. Why: someone wrote every rule you will inherit, and now that someone is you. When: after tuning pain, and proactively when new TTPs land. How: Lab 5 has you author two rules — a Windows service-installation rule over Event ID 7045 and a threshold-based SSH rule — break one on purpose to watch the rejection, then run an honest FP review. Checkpoint questions:

1. Why does the Event 7045 rule need no threshold while the SSH brute-force rule does?
2. What does `loadRules` do with a broken rule, and why is that a feature?
3. The parser gives you a normalized `EventID` field. Why prefer `field: "EventID"` with `pattern: "^7045$"` over matching the raw line?

### Module 6 — AI-Augmented SOC Operations

What: putting an AI advisor on the triage pipeline without surrendering judgment. The `TriageAdvisor` seam with two implementations — `HeuristicAdvisor` (deterministic, works air-gapped) and `RemoteAdvisor` (any OpenAI-compatible endpoint, response validated into the `Advice` shape: summary, priority, steps, caveats) — plus the wiring pattern that catches a dead endpoint and degrades gracefully to the heuristic floor. The governance frame is "automate the floor, not the ceiling": AI drafts, summarizes, hints; humans own verdicts, containment, and sign-off. Why: alert volume outstrips human hours, and automation-first is how modern SOCs survive — but fluency reads as authority, and authority misread at 3 a.m. is how wrong decisions ship. When: on the repeatable language-heavy parts of triage, never on the final call. How: Lab 6 has you run the advisor, grade its advice against the report, simulate a dead remote endpoint, and hunt two hallucination risks with evidence. Checkpoint questions:

1. Schema validation checks the AI's output. What does it catch, and what does it not catch?
2. What does the fallback wiring pattern guarantee when the remote advisor dies mid-shift?
3. The AI's priority says critical; your read says high. What goes in the ticket, and whose name goes on the verdict?

## Lab Companion

Seven labs, seven badges, one chain: `first-responder`, `triage-mechanic`, `phish-forensics`, `network-hound`, `case-builder`, `rule-smith`, `ai-handler`. Each lab ends with an Evidence Checklist — capture artifacts as you finish each task, never from memory at the end. Time budgets are scaffolding, not gates; log your actual time and watch it shrink.

**Lab 0 — ATT&CK Mapping Drill and the Analyst's Compass** (45–60 minutes). You read six raw alerts from the Meridian Parcel scenario, write one plain-language sentence for each, map all six to an ATT&CK tactic and technique *in ink before you verify*, build and self-test the twelve ports flashcards (scored out of 24, both directions), sketch a personal seven-stage kill chain placing each alert, and verify your mappings with the `attack()` helper or `node dist/cli.js attack --tech <id>`. Evidence: `lab0-alert-notes.md`, `lab0-attack-mapping.md` (with your wrong first guesses kept visible), `lab0-port-quiz.md`, `lab0-kill-chain.md`, and your three-sentence incident sketch. Common snag: looking up a technique before committing a guess — the worksheet is designed to catch the gap between what you think you know and what the matrix says; also watch the near-miss pairs where two alerts tempt one technique.

**Lab 1 — Triage a Brute-Force Attack in Three Commands** (60–75 minutes). You meet the raw log first (`head`, then a count of failed-password lines), parse it with `parseAuthLog`, triage it with `BUILTIN_RULES`, save the rendered markdown report, then author two threshold rules — `SSH-SLOW-001` and `SSH-FAST-001` — and explain why one catches the synthetic attack and the other misses it. You finish with a three-sentence executive summary a manager could act on. Evidence: the console counts, `lab1-report.md`, `lab1-threshold-notes.md`, the attacker's failed-password events with ids, and `lab1-exec-summary.md`. Common snags: counting the admin's one typo'd failed password as attack traffic (it is the control case — prove it), and misreading the window as minutes when the rule's `windowSeconds` is seconds.

**Lab 2 — The Phish That Passed Every Check** (60–75 minutes). You analyze a phishing email whose SPF and DKIM both pass, using `parseEmail` on `samples/phishing-netflix.eml`, extract its indicators with `extractIocs` (expect four: two domains, one URL, one hash — save them verbatim; they feed your containment memo), and write a verdict memo whose reasons each point at evidence: the authentication-versus-brand gap, the Reply-To domain that differs from the From domain, the disguised attachment. Evidence: the full parsed analysis, the IOC list, and the verdict memo. Common snags: stopping at "the checks passed" (the checks were the trick), and verdict reasons written as adjectives ("looks fishy") instead of citations.

**Lab 3 — Scans, Beacons, and a 46-Megabyte Goodbye** (75–90 minutes, naturally two sittings). You read network flow data like an analyst: detect the port scan by counting distinct destination ports per source per window, prove exfiltration by comparing outbound versus inbound bytes with arithmetic you show your work on, and hunt beacons by measuring the gaps between connections — regularity, not volume, is the tell. Two files, one attacker team. Evidence: your scan-count table, the byte-arithmetic work, the beacon-gap measurements, and your hunt notes. Common snags: averaging the beacon gaps (one quiet hour ruins a mean — a near-miss the lab wants you to feel), and flipping inbound and outbound byte directions.

**Lab 4 — From Findings to Incident: One Ticket to Rule Them All** (75–90 minutes, one uninterrupted block). You concatenate two event streams into one combined triage, render the report your shift lead will read, then translate findings into the paperwork that moves organizations: a completed incident ticket and a containment decision memo that weighs tradeoffs — isolation versus wipe, victim assets versus attacker assets, what gets priced and what gets rejected. Evidence: `lab4-report.md`, the ticket, and the memo with at least one rejected option and one explicit open question. Common snags: the blocklist blitzkrieg (blocking all IOCs takes down the victim's own web server — two of the six are victims), and claiming "no data stolen" when the honest line is "exfiltration not assessed; egress logs not yet collected."

**Lab 5 — Write Detection Rules That Earn Their Keep** (75–90 minutes, two sittings: author, then review). You author two `DetectionRule` JSON rules — one for Windows service installation (Event ID 7045) over the Sysmon-style file, one threshold-based SSH brute-force rule over the auth log — validate both with `loadRules`, deliberately submit a broken rule to watch the rejection name the missing field, run them with `runDetections`, and do a false-positive review on the matches. Evidence: both rule JSON files, the rejection output, the detections run, and the FP-review notes. Common snags: pattern golf on the raw line when a precise `field` exists (match `EventID` with `^7045$`, not the prose), and an unbalanced parenthesis that crashes validation — which is the lab's most instructive failure, so do not skip it.

**Lab 6 — The AI Apprentice: Trust, Verify, Fallback** (60–75 minutes). You run `HeuristicAdvisor` on your combined Lab 4 report and read its `Advice` shape (summary, priority, steps, caveats), grade every step as supported, unsupported, or partially supported against the findings, simulate a dead `RemoteAdvisor` by pointing it at port 9 on your own machine — nothing listens there — and implement the fallback that degrades to the heuristic advisor without the pipeline dying. You finish by writing your personal human-in-the-loop checklist and red-teaming the advice for hallucination risks with evidence. Evidence: `lab6-advice.json`, the support/unsupported grading, the fallback console output, and your checklist. Common snags: accepting the fluent `priority` without checking it against the highest-severity finding, and skipping the caveats — the caveats are the advisor's honest floor, and reading them is the discipline the whole course ends on.

## Glossary

Thirty terms, one to two lines each. If a term appears in a checkpoint question or a lab, it is defined here.

1. **Alert** — a notification that a detection or sensor observed something possibly suspicious; the raw material of Tier-1 work.
2. **ATT&CK (MITRE ATT&CK)** — a public knowledge base of attacker tactics (the why) and techniques (the how), each technique carrying a stable id like `T1110.001`.
3. **Authentication (email)** — SPF, DKIM, and DMARC checks proving a sending domain's ownership; they verify infrastructure, not intent or brand.
4. **Badge** — the workbook's progress token, one per lab; the chain runs from `first-responder` to `ai-handler`.
5. **Baseline** — the observed-normal behavior of a host or network; alerts only mean something against it.
6. **Beacon** — a small, regular connection from a compromised host to its controller; the tell is regularity in the gaps, not size.
7. **Blue team** — the defensive side of security: monitoring, investigation, containment, hardening.
8. **Case record** — the written incident file that survives shift changes, audits, and legal review; unrecorded work is unproven work.
9. **Containment** — the priced decision that limits an incident's damage without destroying evidence or the business.
10. **Detection rule** — a version-controlled pattern (optionally thresholded and grouped) that screens events; the kit calls it `DetectionRule`.
11. **DMARC** — an email policy layer telling receivers what to do when SPF/DKIM fail, and whether the visible brand is protected; `none` means no enforcement.
12. **Dwell time** — how long an attacker operates before detection; shortening it is the SOC's core economic argument.
13. **Evidence Checklist** — the named artifact list each lab requires; capturing as you go is the habit that separates method from memory.
14. **Exemplar** — one raw excerpt attached to a finding, the first thing you eyeball before trusting a match.
15. **False positive** — a rule match on benign activity; acceptable in moderation, fatal in excess, and always worth a written review.
16. **Finding** — a rule's verified output: severity, technique id, count, event ids, exemplar, recommendation.
17. **Flow** — a summary record of one conversation (endpoints, ports, bytes, duration); flows, not packets, carry most daily triage.
18. **Human-in-the-loop** — the control pattern where automation drafts and a named human verifies, decides, and signs.
19. **IOC (indicator of compromise)** — a string (IP, domain, URL, hash) associated with attacker activity; a string, not a verdict — your annotation gives it meaning.
20. **Kill chain** — the seven-stage model of an intrusion, from reconnaissance to actions on objectives; a scaffold for asking "what's the next question?"
21. **PCAP** — a packet capture file storing traffic byte for byte; the deepest network evidence and the heaviest to work with.
22. **Phishing** — email-borne social engineering; still the top initial-access technique because it attacks busy humans, not code.
23. **Port scan** — one source probing many ports to map services; detect it by counting distinct destination ports per source per window.
24. **Red team** — the attacking side (real attackers, or authorized testers imitating them); their reports are raw material for your detections.
25. **Severity** — a four-level ranking (low, medium, high, critical) attached to rules and findings; a rule's opinion until context and your read refine it.
26. **SIEM** — Security Information and Event Management: the platform that aggregates telemetry, runs detections, and holds the alert queue.
27. **SOC** — Security Operations Center: the team and room where alerts are triaged, incidents run, and detections tuned, around the clock.
28. **Telemetry** — the event streams (auth logs, Windows events, network flows, email) that feed detection; a good event carries an id, UTC timestamp, fields, and the raw line.
29. **Threshold** — the count-within-a-window condition that turns repeated pattern matches into one finding; meaningless without `groupBy` on the actor.
30. **Triage** — the Tier-1 funnel: parse, screen, verify, decide, write. The skill the whole course exists to teach.

## Checkpoint Answers

Check yourself against these only after writing your own answers — the attempt is the lesson.

**Module 0.** (1) A tactic is the attacker's goal at a stage (the *why* — for example Credential Access); a technique is the concrete method for achieving it (the *how* — for example `T1110.001`, Password Guessing), carrying a stable id your tools can query. (2) Because the SOC's output is documented decisions: a closed alert with a clear note survives shift changes, audits, and the next analyst's questions, while an undocumented close is indistinguishable from an ignored one. (3) "Is this conversation normal for *this* machine?" — ports are context, not verdicts; baseline first, alerts second.

**Module 1.** (1) Grouping makes the threshold ask "did any *single actor* accumulate N matches within the window?" Without it, one attacker's fifty failures and ninety-nine scattered user typos sum together and the rule fires on everybody's behalf; with it, one IP's burst fires and the crowd's noise stays silent. (2) `stats` (event counts by source and time range), `findings` (severity-sorted rule matches), `iocs` (deduplicated indicators), and `narrative` (the markdown executive summary). (3) Because the tool summarizes and can summarize wrongly; the raw glance is how you catch what the code did not — the control case, the wrong field, the off-by-one — and you cannot argue with your own tooling if you never looked at its input.

**Module 2.** (1) It proved the sender controls `phishexample.net` — domain ownership, nothing more. It did *not* prove the mail came from Netflix; the display name is unauthenticated text anyone can set. (2) `dmarc=none` means the sending domain publishes no enforcement policy, so receivers have no brand protection instruction and the display-name impersonation goes unpunished — that is precisely why a competent phish uses a lookalike domain and passes the checks it can. (3) In an isolated VM or the browser sandbox, with the attachment handled only inside that environment — never on your daily host, never on a phone, and never by clicking a live link to "check."

**Module 3.** (1) Because a compromised host can edit, mute, or forge the logs that live on it, but cannot rewrite what the network already carried past a sensor — the wire's record is made outside the attacker's reach. (2) Group connections by source, count *distinct destination ports* per source within a fixed window, and flag sources touching far more ports than any legitimate client does — the kit's port-scan hunt is exactly this arithmetic. (3) Because C2 keep-alives are small and clock-regular by design: volume varies with load and can be explained away, but a connection arriving every minute on the minute, hour after hour, has no innocent explanation that survives the gap analysis. Averaging hides it; measure the gaps.

**Module 4.** (1) A cost — the business price of taking the action — plus, ideally, a rejected alternative with its reason; unpriced containment is how "block everything" becomes "the intranet portal is down." (2) It treats IOCs as verdicts. Two of those six indicators were the victim's own assets, including the web server the intranet runs on; an IOC is a string, and your annotation — victim, attacker, or third party — gives it meaning. (3) Open questions. "Exfiltration not assessed; egress logs not yet collected" is the honest line; claiming "no data stolen" without evidence is the failure the workbook's rubric is built to catch.

**Module 5.** (1) Because one new service installation always deserves exactly one human look — the rule fires on single matches — while one failed SSH login must never page anyone; the brute-force rule needs a threshold (count within a window, grouped by source) to turn repeats into a behavior. (2) It throws an `Error` naming the rule id and the missing field or bad pattern — bad rules die at the door with a reason, instead of shipping silently and misbehaving at 3 a.m. (3) The normalized field is precise, fast, and immune to prose changes in the message text; matching the raw line is the fallback when no field exists, and the false-positive review punishes pattern golf accordingly.

**Module 6.** (1) It catches malformed *shape* — a missing field, a wrong type, an invalid severity — and never catches wrong *facts*; an `Advice` can be perfectly structured and confidently hallucinated, which is why you grade the steps against the findings. (2) That the pipeline survives: the primary's rejection is caught, the fallback (`HeuristicAdvisor`) responds, and triage continues with degraded but honest advice — logging both the failure and the degradation as it happens. (3) Both opinions and the reason: the ticket records the AI's priority and yours, with evidence for the disagreement — and your name goes on the verdict, because accountability is human by design, at 3 a.m. especially.

## Action Plan

The course ends; the portfolio starts. The plan below assumes 8–10 hours a week and turns your seven lab write-ups into six portfolio projects, one per major skill, all on your own hardware with free software — the progression that hiring managers for junior SOC roles actually read.

**Days 1–30: consolidate and stand up the lab.**
- Finish the workbook chain: all seven badges, every Evidence Checklist artifact, both mandatory judgment labs (4 and 6) at Proficient or better on Judgment and safety.
- Rewrite Lab 1 and Lab 2 as two portfolio case write-ups *in your own words* — scenario background, what you ran, what you found, what you recommend. These become resume evidence and interview material.
- Start Project 1 — a home-lab SOC monitoring and triage build: stand up a free SIEM (Wazuh or Splunk Free), feed it logs from your own Windows and Linux machines, and document one week of real triage decisions, including the boring ones.
- Polish your resume around outcomes, not tools (see bullets below). Tell your network you are looking; most referrals travel by conversation, not job board.

**Days 31–60: forensics depth and first community contribution.**
- Project 2 — a phishing and business-email-compromise forensics lab: analyze suspicious `.eml` files end-to-end with the toolkit plus free tooling (header analysis, attachment inspection in an isolated VM), and publish two case write-ups that show verdict-plus-evidence discipline.
- Project 3 — a SIEM and EDR incident-response walkthrough: take a simulated compromise (the book's synthetic telemetry works) through detection, scoping, containment, and a case report with priced containment options.
- Make your first FOSS contribution: one Sigma rule for a technique you mapped in Lab 0 or wrote in Lab 5, submitted with a clean description and a false-positive note. Even a documentation fix counts — the habit is the asset.
- Attend one local security meetup or BSides-style event; SOC hiring is heavily referral-driven.

**Days 61–90: hunting, detection engineering, and the interview loop.**
- Project 4 — a forensics deep dive: memory analysis with Volatility 3 and packet analysis with Wireshark on the bundled scenarios, written up as one coherent incident story.
- Project 5 — a hypothesis-driven threat hunt: pick one hypothesis (for example "beaconing hides in DNS-heavy hosts"), hunt it across your lab's logs, and document what you found and what you tuned.
- Project 6 — detection engineering in a real SIEM: write, validate, and tune custom rules with a false-positive review, mirroring Lab 5's discipline at platform scale.
- Interview prep with the Four-Question Framework (below), two mock interviews minimum, then apply — with six project write-ups, seven badges, and one merged rule, your evidence folder IS your resume.

**Resume bullets that work.** Lead with the outcome, name the method and the free tools, keep the numbers honest: "Triaged a 47-event brute-force campaign into one critical finding with a three-sentence executive summary used as the shift-handover template." "Authored and tuned an SSH brute-force detection (threshold 8 in 600 s, grouped by source), cutting false positives to zero against the sampled week." "Built a zero-cost home-lab SIEM ingesting Windows and Linux telemetry and documented one week of triage decisions." Avoid tool lists masquerading as experience — every bullet should survive the question "show me."

**Community and FOSS.** Sigma rules are the natural first door (small, reviewable, public). Beyond that: your home-lab build notes, a fix to a detection repo's README, answering a newcomer's question in a community forum — all of it compounds, and all of it is evidence of the exact habit this course taught: work in public, capture as you go, and let the artifacts argue for you.

**Interview prep: the Four-Question Framework as an answer skeleton.** When an interviewer says "walk me through how you'd handle this alert," answer in four beats: **What** is this alert claiming, in one plain sentence? **Why** does it matter here — what asset, what technique, what business cost? **When** would you escalate versus close, and what is the specific trigger? **How** would you verify it, concretely, starting from the raw evidence? Practicing this skeleton against the six Lab 0 alerts, the phish from Lab 2, and your own Lab 4 ticket gives you three rehearsed stories with real numbers in them — which is precisely what "the AI told me" never sounds like. Tools are rented; judgment is portable. Your evidence folder proves you have it.
