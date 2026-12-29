# Workbook Guide

**Prerequisites:** none — this guide is your starting point · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 30 minutes to read, 8–10 hours to work through all seven labs

This workbook turns *Blue Team Sentinel* from something you read into something you can do. Every lab hands you real-looking evidence, a small toolkit, and a checklist of artifacts to produce. You will parse logs, tune thresholds, write a detection rule, put an attacker on a timeline, and even boss around an AI assistant (and catch it when it lies). No prior SOC experience is assumed. If you can open a terminal and copy a command, you can finish every lab here.

> [!JARGON] **SOC** — Security Operations Center. The team (or the desk) that watches alerts, decides which ones matter, and kicks off the response when something bad is really happening.

## How the Labs Map to the Book

Each lab pairs with one book module. Read the module first, then do the lab while it is fresh. The lab assumes you understand the module's concepts but never assumes you have memorized them — every term of art is redefined in a jargon box the first time it appears.

| Lab | Pairs with | You will produce | Kit features exercised |
|---|---|---|---|
| Lab 0 | Module 0 — The analyst's map | ATT&CK mapping sheet, port flashcards, kill-chain sketch | `attack()` helper |
| Lab 1 | Module 1 — Triage funnel | Tuned threshold comparison + executive summary | `parseAuthLog`, `BUILTIN_RULES`, `triage`, `renderMarkdownReport` |
| Lab 2 | Module 2 — Email forensics | Phishing verdict memo with reasons | `parseEmail`, `extractIocs` |
| Lab 3 | Module 3 — Network signals | Scan detection, exfil asymmetry math, beacon hunt | `parseNetworkEvents` |
| Lab 4 | Module 4 — Incident response | Combined report, incident ticket, containment memo | combined `triage`, `renderMarkdownReport` |
| Lab 5 | Module 5 — Detection engineering | Two validated detection rules + false-positive review | `parseWindowsEvents`, `loadRules`, `runDetections` |
| Lab 6 | Module 6 — AI-augmented defense | AI advice review, failure drill, red-team notes | `HeuristicAdvisor`, `RemoteAdvisor` |

The labs deliberately reuse the same small set of synthetic sample files (`brutus-auth.log`, `phishing-netflix.eml`, `webshell-portscan.jsonl`, `telly-exfil.jsonl`, `unit42-sysmon.jsonl`). That is on purpose: in a real SOC you investigate one environment across many days, not a new universe every hour. By Lab 6 you will know the attacker's habits, the victim hosts, and even the sloppy admin who typo'd a root password at 08:15.

> [!KEY] **Key Concept — Evidence over vibes.** Every conclusion you write in this workbook must point at a specific event id, header line, or byte count. "I feel like this is malicious" is not an analyst sentence. "11 failed passwords from `10.66.12.4` in 236 seconds, followed by an accepted login" is.

## Choose Your Environment

You can complete every lab in any one of three environments. Pick the one that matches your hardware and your courage level. You can start in A today and graduate to B or C later — the snippets are identical in all three.

### Environment A — Portal Browser Sandbox (zero install)

The book portal runs a browser workbench with the `sentinel-triage-kit` already loaded. Open the Workbench page, create a new notebook, and paste lab snippets as-is. The sandbox maps file reads to the bundled `samples/` folder, so `readFileSync('samples/brutus-auth.log', 'utf8')` works exactly as written, and `writeFileSync` saves into your sandbox `evidence/` area for download. There is nothing to install, nothing to break, and the reset button forgives everything. This is the right choice if you are on a locked-down work laptop or you simply want to start in the next sixty seconds.

### Environment B — Local Node 22 + the sentinel-triage-kit app

Install Node.js 22 or newer, then fetch the book's companion app and build it:

```bash
git clone <portal-provided-url> sentinel-kit
cd sentinel-kit/app
npm install
npm run build
```

Save each lab snippet as a file such as `lab1.ts` inside the `app/` directory (so its relative import of `./src/index` resolves) and run it with:

```bash
npx tsx lab1.ts
```

The app also ships a command-line tool you will use for quick lookups:

```bash
node dist/cli.js attack --tech T1110.001
node dist/cli.js ioc --input samples/brutus-auth.log
node dist/cli.js email --input samples/phishing-netflix.eml
```

> [!TOOLBOX] **tsx** — a zero-config TypeScript runner for Node, FOSS (MIT). It lets you execute the book's `.ts` snippets directly, no compile step, so your feedback loop stays in seconds.

### Environment C — Full Home Lab (Wazuh, Wireshark, virtual machines)

Environment C is Environment B plus a small virtual estate: a Linux VM to be your "victim" server, a second VM (or container) running the Wazuh manager and agent, and Wireshark for the network extensions. This is optional depth. The core labs never require it; the Stretch Goals sections tell you when it unlocks extra work — for example, replaying the port-scan sample against your own VM and watching Wazuh raise the same alert the kit found.

> [!TOOLBOX] **Wireshark** — the classic open-source packet analyzer (GPL). Lab 3's sample data is conn-style JSON, so Wireshark is not required, but the stretch goals use it to connect JSON abstractions back to real packets.
> [!TOOLBOX] **Wazuh** — an open-source SIEM/EDR platform (GPL). In stretch goals it receives the same detections you write by hand in Lab 5, which is a great "so that's what a rule looks like in production" moment.

## How Evidence Checklists Work

Each lab ends with an **Evidence Checklist** — a list of artifacts you must save before you can claim the lab done. Artifacts are boring on purpose: console output, a short markdown note, a filled template, the report file. Collect them in a folder called `evidence/` using the naming pattern given in each lab (for example `evidence/lab3-asymmetry.txt`).

Why bother? Two reasons. First, auditors — and interviewers — trust work they can inspect. When a hiring manager asks "tell me about a brute-force investigation," you will have a folder of your own analysis to open. Second, the checklist is a self-honesty device. It is embarrassingly easy to skim a lab, nod along, and retain nothing. If the artifact does not exist, you did not do the task. Screenshots count too: where a checklist says "screenshot description," save a screenshot or write three sentences describing exactly what your screen showed, including the numbers.

> [!PITFALL] **Pitfall Trap — The Finished-Feeling Skim.** A reader once "completed" Lab 1 in nine minutes by reading the tasks and agreeing with everything. At the evidence checklist he had: nothing. Not a single saved file. The checklist is the lab. If you only have time to do half the tasks and save half the artifacts, that is a genuinely better session than a full speed-read with empty hands.

## How Rubrics Work

Every lab finishes with a four-criterion rubric — **Technical accuracy**, **Method discipline**, **Communication**, and **Judgment and safety** — scored at three levels: Beginning, Proficient, Exemplary. The same four criteria run through all seven labs and through the shared grading guide in `90-rubrics.md`, so your growth is comparable across the book. Grade yourself first, honestly, then compare against the worked answers in `95-answer-key.md`. Facilitators running cohort training should grade from the evidence folder alone — that mirrors real assessment and catches nothing but real skill.

The pass bar is the same everywhere: **Proficient or better on at least three of the four criteria**. You can be weak in one area and still pass — the answer key tells you exactly how to patch each weak area before the next lab.

## Time Budgets

The labs are sized for working adults. Each lists its own estimate; here is the full picture:

| Lab | Estimated time | Best session shape |
|---|---|---|
| Lab 0 | 45–60 min | One evening, pencil nearby |
| Lab 1 | 60–75 min | One session, ends with a report you wrote |
| Lab 2 | 60–75 min | One session, coffee recommended |
| Lab 3 | 75–90 min | Two short sessions (scan lab, then exfil lab) |
| Lab 4 | 75–90 min | One focused session, no interruptions |
| Lab 5 | 75–90 min | Two short sessions (author rules, then FP review) |
| Lab 6 | 60–75 min | One session, ends with honest AI skepticism |

That is roughly eight to ten hours of genuine work. If a task takes you three times the budget, you are not slow — you are learning where the sharp edges are. Log your actual time in each lab's evidence notes; seeing it shrink across the book is one of the best motivators there is.

## The Honor Rule

> [!KEY] **Key Concept — Attempt before you open the key.** Work every task and save its artifacts *before* opening `95-answer-key.md`. Struggling is not a bug in the learning process; it is the process. The answer key is for checking and for patching gaps afterward — not a shortcut through the work.

Concretely, the rule has three clauses. One: attempt all numbered tasks unaided (searching documentation is allowed and encouraged; searching for this workbook's answers is not). Two: open the key only after your Evidence Checklist is complete, then grade yourself with the rubric. Three: when the key disagrees with your answer, write down *why* — one sentence per disagreement — in your evidence folder. That last sentence is where most of the learning actually happens.

> [!CARTOON] **Cartoon — The Open-Book Detective.** A detective reads the case file's final page first and arrests the butler at page one. Caption: the answer key spoils the mystery you paid tuition to enjoy.
