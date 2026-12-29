# Lab 0 — ATT&CK Mapping Drill and the Analyst's Compass

**Prerequisites:** none · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 45–60 minutes

## Lab 0.1 Overview

**Objective.** Turn six raw alerts into a mapped, staged attack story. By the end of this lab you will map each alert to a MITRE ATT&CK tactic and technique, test yourself on the twelve ports that matter most to a junior analyst, and sketch a personal kill chain that shows how the six alerts connect into one incident.

**Badge line.** Earns the `first-responder` badge. No prior lab required — this is the front door of the workbook.

**Estimated time.** 45–60 minutes, including the flashcard self-test.

> [!JARGON] **MITRE ATT&CK** — a free, public catalog of tactics (the attacker's *why*, such as Credential Access) and techniques (the attacker's *how*, each with an id like T1110.001). SOC teams use it as a shared language so "we saw T1110.001" means the same thing in every meeting.

> [!JARGON] **Kill chain** — a stage-by-stage model of an intrusion (reconnaissance through actions on objectives). It is a thinking tool: when you place each alert on a chain, gaps and next steps become obvious.

You will meet the six alerts that this workbook's whole storyline is built on. Two of them come from files you will parse for real in later labs; four are given to you fully written here. Nothing in this lab requires the app — it sharpens the drill.

## Environment

- **Environment A (portal sandbox):** open the Workbench, create a notebook. You do not need the app for Tasks 1–4; Task 5 uses the one-line `attack()` lookup.
- **Environment B (local):** Node 22 or newer with the `app/` built (`npm install && npm run build`). Run snippets with `npx tsx lab0.ts` from the `app/` directory. The CLI lookup also works: `node dist/cli.js attack --tech T1110.001`.
- **Environment C (home lab):** same as B, plus a paper notebook — seriously. Lab 0 is the one lab where handwriting the kill-chain sketch teaches more than typing it.

Create an evidence folder now: `mkdir -p evidence` from your working directory. Everything you save this session goes there.

## Tasks

### Task 1 — Read the six alerts like a detective

Here are the alerts, exactly as they arrived. Read them twice. The first time, react. The second time, ask of each one: *what did the attacker do, and why?*

1. **Alert A — auth-flood.** 3,412 failed-password lines for 61 different usernames from one source IP against `sshd` on `web01` over six hours, ending 09:12.
2. **Alert B — script fetch.** A `powershell.exe` process ran with encoded flags, then a download of `https://cdn-updates.example/linper.sh` from a root shell on `web01`.
3. **Alert C — new service.** Windows Event ID 7045 on host `FIN-WS-04`: service `PhotoFaxSvc` installed with its binary in a user profile `AppData` path.
4. **Alert D — internal sweep.** 46 TCP probes to 46 distinct ports between 1 and 1024, from `10.251.96.4` to `10.251.96.5`, in under five minutes.
5. **Alert E — bulk egress.** 48.4 MB sent in a single HTTP GET from backup server `10.44.7.2` to an external IP at 10:49:54.
6. **Alert F — account created.** `useradd` on `web01` created account `cleanupsvc`, immediately added to the `sudo` group.

Write one sentence per alert in your own words — no jargon allowed. If you cannot describe an alert to a friend without acronyms, you do not understand it yet.

### Task 2 — Map each alert to a tactic and a technique

Using the ATT&CK matrix (browser or printed page), assign each alert a **tactic** (the *why*) and a **technique id** (the *how*). Commit with ink before you check anything. Your table should look like the worksheet in Figure W0.1 — six rows, your guesses, then a verification column you fill in Task 5.

![Figure W0.1 — ATT&CK mapping worksheet.](figures/fig-0-3-attack-grid.png)

Hints without answers: Alert A is about *getting* credentials, not using them. Alert C is about *surviving a reboot*. Alert E is about data *leaving*. If two alerts tempt you toward the same technique, that is usually a sign one of them is subtly different — read the technique's "procedural examples" section.

### Task 3 — Build the ports flashcards

Copy this table onto paper or flashcard software, then cover the right two columns and quiz yourself: given the port, name the service and one analyst-relevant fact. Then reverse the direction: given the fact, name the port. Score yourself out of 24 (12 cards × 2 directions).

| Port | Service | Why an analyst cares |
|---|---|---|
| 20/21 | FTP | Legacy plaintext file transfer; rare, so its presence is a question |
| 22 | SSH | Remote shell; the classic brute-force target (Alert A) |
| 23 | Telnet | Plaintext remote shell; should simply not exist on a modern network |
| 25 | SMTP | Mail relay; the path phishing takes inbound |
| 53 | DNS | Name resolution; exfil and C2 sometimes hide inside it |
| 80 | HTTP | Web traffic; scanners hit it first (Alert D) |
| 443 | HTTPS | Encrypted web; most C2 chooses it for camouflage |
| 135/139/445 | RPC/SMB | Windows sharing; lateral movement's favorite highway |
| 1433/3306 | MSSQL/MySQL | Databases; where the valuable rows live |
| 3389 | RDP | Windows remote desktop; gold for attackers who have a password |
| 5900 | VNC | Remote control; appears in backdoored-VNC campaigns |
| 8080 | HTTP-alt | Alternative web port; often less monitored than 80/443 |

> [!KEY] **Key Concept — Ports are context, not verdicts.** No port is "bad." Telnet on a 1998 router photo is nostalgia; Telnet on a 2026 backup server is an incident. The alert plus the asset plus the port equals meaning.

### Task 4 — Sketch your personal kill chain

Draw a seven-stage chain on paper: reconnaissance, weaponization, delivery, exploitation, installation, command and control, actions on objectives. Now place alerts A–F onto the stages where each one *first* shows its face. Some alerts belong to one stage; one of them spans two. Under each placed alert, write the single next question you would ask as the analyst on duty. Keep this sketch — it becomes the spine of your Lab 4 incident ticket.

### Task 5 — Verify with the `attack()` helper

Type your technique ids into the kit and let it correct you. Save the snippet as `lab0.ts` and run it in B (in A, paste it into a notebook cell):

```ts
import { attack } from './src/index';

const myMappings: { alert: string; techniqueId: string }[] = [
  { alert: 'A — SSH password guessing flood', techniqueId: 'T1110.001' },
  { alert: 'B — PowerShell fetches a script', techniqueId: 'T1105' },
  { alert: 'C — New service PhotoFaxSvc installed', techniqueId: 'T1543.003' },
  { alert: 'D — Internal sweep of ports 1-1024', techniqueId: 'T1046' },
  { alert: 'E — 48 MB one-way HTTP egress', techniqueId: 'T1041' },
  { alert: 'F — cleanupsvc added to sudo group', techniqueId: 'T1136.001' },
];

for (const m of myMappings) {
  const t = attack(m.techniqueId);
  if (!t) {
    console.log(`${m.alert}: ${m.techniqueId} NOT FOUND — re-check the id.`);
  } else {
    console.log(`${m.alert}: ${m.techniqueId} = ${t.name} (${t.tactic}) — ${t.url}`);
  }
}
```

Capture the console output. If a line says `NOT FOUND`, your id has a typo or the technique is real but wrong — fix the row and rerun. This loop (guess, commit, verify, correct) is the mapping habit for the rest of the book.

### Task 6 — Write the three-sentence incident sketch

Write exactly three sentences: what happened, how far the attacker got, and what you would do first. Plain language, no techniques, no ids. You will compare it against the model answer later — and reuse the improved version in Lab 4.

## Evidence Checklist

- [ ] `evidence/lab0-alert-notes.md` — your one plain-language sentence for each of alerts A–F
- [ ] `evidence/lab0-attack-mapping.md` — the six-row worksheet from Task 2, including your pre-verification guesses
- [ ] `evidence/lab0-port-quiz.md` — your flashcard score (e.g., "17/24, missed Telnet, 1433, 5900, 8080") plus the cards you missed
- [ ] `evidence/lab0-kill-chain.md` — photo or transcription of your seven-stage sketch with the next-question notes
- [ ] Screenshot or console description of the `attack()` output from Task 5
- [ ] `evidence/lab0-sketch.md` — your three-sentence incident sketch

## Pitfall Trap

> [!PITFALL] **Pitfall Trap — The Technique-Taxonomy Tetris.** A student mapped Alert A to *Initial Access / T1078 (Valid Accounts)*, reasoning that "the attacker got in with credentials, so it is initial access." It is an easy map and a wrong one. T1078 describes an attacker *using* legitimate accounts they already hold (bought, phished, stolen). Alert A shows the *guessing* — thousands of failed passwords — and the attack had not yet succeeded when the alert fired. That is **Credential Access / T1110.001 (Password Guessing)**. The tactic answers "what is the attacker trying to obtain?" not "what did the alert look like?" The same student then mapped Alert F to Credential Access because accounts were involved; but *creating* an account is **Persistence / T1136.001** — the goal there is to keep a foothold, not to obtain a secret. When two alerts both mention "accounts" but the attacker's *intent* differs, the tactic differs. Read the tactic's one-line definition before placing anything.

## Stretch Goals

- :::deep-dive
  Open the ATT&CK matrix and find the sub-technique *siblings* of your six choices (for example, what is T1110.002 and how would its alerts look different from Alert A?). Write one line per sibling in your mapping file.
  :::
- Re-derive Alert D without numbers: write the five facts you would need from a conn log to prove scanning on any network, then check yourself when you reach Lab 3.
- If you run Environment C, do the whole lab offline, then verify every id from the CLI in a single loop of `node dist/cli.js attack --tech <id>` calls.

## Rubric

| Criterion | Beginning | Proficient | Exemplary |
|---|---|---|---|
| Technical accuracy | 3+ mappings wrong or ids guessed without verification | 5–6 correct tactic/technique pairs, all verified by `attack()` | All 6 correct, plus sub-technique siblings noted unprompted |
| Method discipline | Mapped alerts from memory without reading fully | Read twice, committed guesses before verifying | Same, plus recorded why each early guess was wrong |
| Communication | Acronym-heavy sentences, unclear to an outsider | Plain-language alert notes a friend could follow | Three-sentence sketch reads like a real shift handover |
| Judgment and safety | Treated every alert as equally urgent | Flagged the successful-login and egress alerts as highest priority | Prioritized with reasons tied to kill-chain stage and blast radius |
