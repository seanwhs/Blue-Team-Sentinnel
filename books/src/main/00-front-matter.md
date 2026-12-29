# Welcome to Blue Team Sentinel

**Prerequisites:** None — this is the front door · **Rigor path:** Applied/Simulation → Analytical/Standard → Deep-Dive/Formal · **Estimated study time:** 30 minutes

You picked up this book because you want a job where you get paid to notice things. Maybe you saw a headline about a ransomware crew shutting down a hospital, or a friend mentioned that their company "has a SOC" and you wanted to know what that even is. Maybe you are eight years into retail management or nursing or accounting and you are ready for work that feels like a puzzle instead of a queue. Whatever brought you here: welcome. You are exactly who this book was written for.

Here is the honest pitch. Every organization that stores anything valuable — customer data, money, medical records, factory control systems — is under low-grade attack pretty much all the time. Most of it is automated, boring, and misses. But every so often, something gets through, and when it does, the first people who notice are the defenders on the **blue team**.

> [!JARGON] **Blue team** — the defensive side of cybersecurity. Blue teamers monitor systems, investigate suspicious activity, contain incidents, and harden defenses so the same attack does not work twice. The "blue" comes from military exercises where blue forces defend and red forces attack.

The other side — attackers, penetration testers, and anyone probing systems for weaknesses — is loosely called the **red team**. You will meet them properly in Module 0. For now, picture a permanent, professionalized game of hide-and-seek played over networks at 3 a.m., and you have just been drafted onto the seeking team.

That job has a name in almost every mid-sized and large organization: the Security Operations Center, or SOC (rhymes with "rock," which is helpful, because your first weeks will feel like being thrown into one).

> [!JARGON] **SOC (Security Operations Center)** — the team and the room (physical or virtual) where an organization monitors its systems for security problems around the clock, triages alerts, investigates incidents, and coordinates response. If cybersecurity were a hospital, the SOC would be the emergency department.

This book takes you from "curious outsider" to "useful junior SOC analyst" using free and open-source software only. No expensive licenses, no vendor lock-in, nothing you cannot run tonight on a laptop you already own.

## What Blue Teaming Actually Is

Strip away the job ads and the conference talks, and blue teaming is four activities repeated forever:

1. **Watch** — collect logs and alerts from computers, networks, and email systems.
2. **Decide** — separate the genuine threats from the noise, quickly and honestly.
3. **Act** — contain what is real, help eradicate it, and get the business back to normal.
4. **Learn** — turn every incident into a better detection, a harder system, or a smarter teammate.

That loop — watch, decide, act, learn — is the spine of this entire book. Every module plugs into it somewhere.

![Figure 0.0 — The Blue Team Sentinel learning loop.](figures/fig-0-1-soc-loop.png)

You will notice the loop is circular, not a staircase. That is deliberate. Real SOCs do not "finish" security the way you finish painting a fence. Systems change, attackers adapt, and last quarter's brilliant detection becomes this quarter's background noise. The skill that compounds is not knowing one tool deeply — it is getting faster and more accurate at each turn of the loop.

![Cartoon — The First Shift.](figures/cartoon-0-first-shift.png)

## Inside the Modern SOC: Who Does What

A SOC is not one person staring at a wall of screens. It is a set of roles with a relay-race structure. Here is the cast you will join, described the way you will actually experience them:

| Role | What they do all day | Where you will likely start |
| --- | --- | --- |
| **Tier 1 (L1) analyst** | Triage the alert queue. Read alerts, pull logs, make the first call: real, false alarm, or escalate. Document everything. | Yes — almost everyone starts here. |
| **Tier 2 (L2) analyst** | Take L1's escalations and go deeper: correlate logs across systems, reconstruct timelines, contain compromised hosts. | After 1–2 years, or sooner if you are sharp with evidence. |
| **Tier 3 (L3) analyst / incident responder** | Handle the nastiest cases: full intrusions, forensics, memory analysis, coordinating recovery. Advise L1/L2. | A few years in, plus specialist skills. |
| **Cyber threat intelligence (CTI) analyst** | Study attacker groups, trends, and indicators outside the company, then brief the SOC on what to watch for. | Lateral move or specialist path. |
| **Detection engineer** | Write and tune the rules and analytics that generate alerts in the first place. Bridge between the SOC and data. | Skilled L2s often drift here. |

Two things worth underlining. First, the tiers are a *collaboration*, not a caste system — a good L1 who documents findings clearly makes the entire L2/L3 pipeline faster, and teams notice that quickly. Second, CTI and detection engineering are real career destinations, not just "senior analyst" relabels. This book touches both (Module 5 and Module 6), because hiring managers increasingly expect junior analysts to speak those languages.

## The Map: Seven Modules

The course is built as seven modules. Each one earns you a set of skills, a set of tools, and something you can show in an interview.

- **Module 0 — Foundations: Blue Teaming and the Modern SOC.** The landscape: how attacks unfold, how defenders organize, the vocabulary (MITRE ATT&CK, kill chains, ports) that every job ad assumes you know.
- **Module 1 — Alert Triage and Log Analysis.** The L1 core skill: reading raw logs, judging severity, and turning 3,000 overnight alerts into three decisions.
- **Module 2 — Phishing and Email Forensics.** Dissecting suspicious emails: headers, SPF/DKIM/DMARC authentication, attachments, and safe handling.
- **Module 3 — Network Traffic Analysis.** Reading packets with Wireshark and Zeek: what normal traffic looks like, and how exfiltration and command-and-control stand out.
- **Module 4 — Incident Response and Case Management.** The containment playbook: scoping an incident, preserving evidence, writing the case notes your leadership will actually read.
- **Module 5 — Detection Engineering and Threat Hunting.** Flipping from reactive to proactive: writing Sigma rules, tuning thresholds, hunting for the attacker nobody alerted on.
- **Module 6 — AI-Augmented SOC Operations.** Using large language models as a triage assistant: where AI genuinely helps an analyst, where it lies confidently, and how to keep a human accountable for every decision.

The order matters. Module 1's triage instincts make Module 3's packet analysis meaningful; Module 2's evidence discipline makes Module 4's case management natural. If you are ever tempted to skip ahead (you will be), at least skim the module you skipped — later chapters lean on earlier vocabulary.

## How to Use This Book

This is a workbook with a book attached, not a reference manual. Here is the machinery.

### The Four-Question Framework

Every module is organized around four questions, in this order:

1. **What is it?** — the concept, defined plainly, no jargon left standing.
2. **Why does it matter?** — the attacker economics, the business stakes, the reason your manager funds this.
3. **When does it apply?** — the judgment layer: which situations call for this skill, which tier handles it, when to escalate instead of improvise.
4. **How do I do it?** — the hands-on part: commands, code, worked scenarios, and simulations.

We are explicit about this because "learning security" usually fails at steps 2 and 3. People memorize commands (step 4 is easy to google) but freeze in interviews when asked *why* a detection matters or *when* to escalate. The Four Questions force the judgment to grow alongside the mechanics.

> [!KEY] **Key Concept — Answers over tools.** Hiring managers do not ask "which SIEM have you used" half as often as they ask "walk me through how you'd handle this alert." The Four-Question Framework trains the second skill. Tools are rented; judgment is portable.

### Rigor Levels: Three Depths, One Path

Not every reader wants the same depth on every topic, so every module offers a path:

- **Applied / Simulation** (the default body text) — concepts plus hands-on walkthroughs using the bundled `sentinel-triage-kit` toolkit and synthetic sample data. If you only ever read this layer, you will still be job-useful.
- **Analytical / Standard** — labeled `:::deep-dive` fences and the worked math: severity scoring models, threshold calculus, log schema design. Read these when a topic hooks you or when you are prepping for an interview at a mature SOC.
- **Deep-Dive / Formal** — the formal underside: the reasoning behind the frameworks, edge cases, and the places where industry "best practice" is quietly contested. This is the layer that turns a technician into a professional.

The path is a suggestion, not a rule: Applied first on your first read-through, then circle back to the deeper layers for the modules you will actually work in.

### Pitfall Trap Labs

Throughout the book you will find **Pitfall Trap** callouts and lab exercises — deliberately staged mistakes, drawn from real SOC war stories, where the naive move feels correct and costs you. Examples: trusting an email's display name, tuning a detection threshold until it goes silent, analyzing malware on the same laptop you do your banking on. The point is not to embarrass you; it is to let you make the expensive mistakes on synthetic data instead of in production, where mistakes get renamed "incidents."

### Prerequisite Badges (Non-Blocking)

Each module opens with a row of prerequisite badges — little labels like `linux-basics` or `networking-101`. Treat them as a heads-up, not a gate: if a badge is missing, the module tells you which appendix or tutorial to skim, and you can proceed anyway. Nobody is checking your badge collection. We would rather you start and fill gaps on demand than "prepare forever" and never start.

### The Companion Workbook and Tutorial Series

Every module has a matching **workbook lab**: a guided exercise with deliverables, a grading rubric, and an answer key written the way a senior analyst would give feedback. There is also a **tutorial series** that walks through building your home lab step by step — installing the toolchain, generating the sample telemetry, and running every code snippet in this book. The book explains *why*; the workbook makes you *do*; the tutorials make sure *doing* actually works on your machine.

> [!PITFALL] **Pitfall Trap — The tool-collection illusion.** Beginners often burn months installing eleven security tools and mastering none. A hiring manager can tell in one question ("show me how you triaged this brute force") whether you have worked a tool or merely launched one. Pick the tool this book hands you, finish its labs, and add tools only when a real task demands it.

## Choosing Your Path

Three ways through, depending on your calendar and your goal.

### Path A: Six-Week Self-Paced (8–10 hours per week)

The default route. A realistic split per week: roughly 4 hours reading, 3 hours in the labs, and 1–2 hours writing up what you did (the write-ups become portfolio material — more below).

- **Week 1:** Module 0, plus home-lab setup from the tutorials.
- **Week 2:** Module 1 — triage and log analysis; run the toolkit against the bundled samples.
- **Week 3:** Module 2 — phishing forensics; dissect the sample emails.
- **Week 4:** Module 3 — network traffic analysis with Wireshark and Zeek.
- **Week 5:** Module 4 — incident response and case management; complete the full case walkthrough.
- **Week 6:** Modules 5 and 6 — write your own detections and wire up the AI triage assistant.

At that pace you finish in about six weeks with six lab write-ups and a working home lab.

### Path B: Two-Day Workshop

Compressed for classroom delivery (this maps to how the material is taught live in Singapore and beyond). Day 1: Modules 0–2 — foundations, live triage drills on the sample logs, and a phishing dissection exercise in isolated VMs. Day 2: Modules 4 and 6 — a tabletop-to-terminal incident simulation and the AI-assistant build, with Modules 3 and 5 assigned as take-home deep dives. The workshop works because every attendee arrives having read Module 0; do not skip that homework.

### Path C: The Project-Based Portfolio Path

If your goal is a job offer, build the **six-project portfolio** this course is structured around — one project per major skill, all on your own hardware with free software:

1. **Project 1 — Home-lab SOC monitoring and triage:** stand up Wazuh, feed it Windows and Linux logs from your own machines, and document how you triaged a week of alerts.
2. **Project 2 — Phishing and BEC forensics lab:** analyze suspicious `.eml` files end-to-end with the toolkit, `oletools`, and CyberChef; publish two case write-ups.
3. **Project 3 — SIEM incident response:** take a simulated compromise (the book supplies synthetic telemetry) through detection, scoping, containment, and a case report.
4. **Project 4 — Forensics deep dive:** memory analysis with Volatility 3 and packet analysis with Wireshark on the bundled scenarios.
5. **Project 5 — Threat hunt with a SIEM:** pick a hypothesis, hunt it across your lab's logs, and document what you found and what you tuned.
6. **Project 6 — Detection engineering:** author your own Sigma rules, test them against the sample data, and measure their false-positive rate.

For each project, publish a short write-up: the scenario, the queries you ran, screenshots, a MITRE ATT&CK mapping, and — the part interviewers love — what went wrong and how you fixed it. Say plainly that the data is synthetic and the lab is home-hosted. Recruiters in this field consistently prefer an honest home-lab project with clear reasoning over vague claims of enterprise experience. Your write-ups are your resume's evidence section: link them, do not just list them.

## The Tools: Free and Open Only

Everything in this book runs on free and open-source software (FOSS). That is a deliberate stance, not a budget accident. You are learning judgment, and judgment transfers across tools; licenses do not. It also means every reader, everywhere, can run 100 percent of the book on the hardware they already own.

| Tool | What it does for you | License (check the repo for exact terms) |
| --- | --- | --- |
| **Wazuh** | SIEM and endpoint monitoring: collects logs, runs detections, raises alerts | GPLv2 |
| **Wireshark** | Interactive packet capture and analysis | GPLv2 |
| **Zeek** | Network security monitor: turns raw traffic into structured, queryable logs | BSD |
| **Sigma** | Open detection-rule format you can write once and translate between SIEMs | Open specification; community rules under the Detection Rule License |
| **Volatility 3** | Memory forensics: pull evidence out of a machine's RAM | Volatility Foundation open license |
| **CyberChef** | The "cyber Swiss-army knife": decode, decode again, and decode once more | Apache 2.0 |
| **YARA** | Pattern matching for malware hunting and classification | BSD 3-Clause |
| **Velociraptor** | Endpoint visibility, remote triage, and forensics at scale | Community edition; AGPL-based — check the repo |

> [!TOOLBOX] **Wazuh** — the anchor SIEM for this course: a genuinely free, self-hostable platform that ingests logs from Linux, Windows, and network sources, runs built-in detection rules, and gives you the alert-queue experience a junior SOC analyst lives in daily. Licensed GPLv2, backed by an active community, and used by real organizations — which makes your home-lab hours directly resume-worthy.

## About the Author

Sean Wong is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified Technical Trainer based in Singapore. He works at the intersection of agentic AI engineering and cybersecurity operations, designing secure, AI-augmented systems for high-stakes environments. Through training in Singapore and regulated industries, he helps engineers and technical leaders move from experimental AI pilots to resilient production systems.

His teaching approach grew out of a simple observation from years of corporate training rooms: adults do not learn security by absorbing definitions, they learn it by making decisions and finding out quickly whether those decisions were right. So every lesson in this book puts you in the analyst's chair first — an alert on the screen, incomplete information, a clock ticking — and only then supplies the theory that explains what just happened. Sean's courses emphasize the unglamorous skills that actually get juniors hired: reading raw logs line by line, writing findings that a non-technical manager can act on, and saying "I don't know yet, here's how I'll find out" with confidence instead of apology. The same philosophy drives this book: synthetic incidents with real stakes, free tools you can run tonight, and a bias for showing you the wrong turn before showing you the right one.

## Before You Turn the Page

One expectation to set. This book will occasionally be uncomfortable — you will run a command and get an error, or a detection will fire on data you expected to be clean, and you will not immediately know why. That is not the book failing. That is the job. Every SOC analyst alive starts most mornings not knowing, and finishes more mornings than not knowing less. Turn the page; the alert queue is waiting.
