# Worked Answer Key

**Prerequisites:** attempt each lab fully before reading its section (the honor rule) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** read per-lab, after each attempt

All numbers below come from the kit's deterministic synthetic samples (all timestamps 2026-03-14, private RFC1918 addresses, fictional domains). If your output differs, first check that you ran the snippet as written; then check for the common wrong answers listed in each section. Each lab section ends with remediation pointers keyed to the four shared rubric criteria.

## Lab 0 — Answers

### Expected mapping

| Alert | Tactic | Technique id | Why |
|---|---|---|---|
| A — 3,412 failed SSH passwords for 61 usernames | Credential Access | T1110.001 (Password Guessing) | The activity *is* the credential guessing; success was not yet proven when the alert fired |
| B — script fetched from `cdn-updates.example` | Command and Control | T1105 (Ingress Tool Transfer) | Moving a tool into the environment is transfer; the fetching shell is Execution (T1059 series) as a secondary label |
| C — service `PhotoFaxSvc` from an `AppData` path | Persistence | T1543.003 (Windows Service) | Services auto-start; a service is how this attacker survives reboots |
| D — 46 probes to 46 ports in under five minutes | Discovery | T1046 (Network Service Scanning) | The goal is finding doors, not entering them |
| E — 48.4 MB one-way HTTP GET at 10:49:54 | Exfiltration | T1041 (Exfiltration Over C2 Channel) | Bulk data leaves over the same channel used for control |
| F — `cleanupsvc` added to the sudo group | Persistence | T1136.001 (Create Account: Local Account) | A fresh privileged account is a foothold, not a stolen secret |

`attack()` verification prints, for example: `A — SSH password guessing flood: T1110.001 = Password Guessing (Credential Access) — https://attack.mitre.org/techniques/T1110/001/`.

### Why this answer

Common wrong answer one: Alert A mapped to Initial Access / T1078 (Valid Accounts). T1078 is *using* an account the attacker already holds; the flood of failures is the *obtaining* step, which lives in Credential Access. Wrong answer two: Alert F mapped to Credential Access because "accounts are credentials-adjacent." Intent decides the tactic: guessing a secret versus minting a foothold are different goals. Wrong answer three: Alert D mapped to Initial Access because "a scan precedes intrusion." Scanning is preparation and knowledge-gathering — Discovery — even though it is often the first malicious act chronologically. The kill chain placement most learners get half-right: Alert B spans two stages (installation and command and control), because a downloaded tool is both payload and channel. Exemplary sketches also record the *next question* per alert (for Alert C: what binary path and what installed it seconds earlier?).

Port quiz: the four cards adults most often miss are 1433 (SQL Server — most learners say MySQL, which is 3306), 5900 (VNC), 8080, and 23 (Telnet — remembered as "old" but not named). If your score was under 16/24, re-run the reverse direction (fact to port) tomorrow; direction switching is what cements it.

### Remediation

- Technical accuracy: redo Task 2 with the tactic's one-line definition read aloud before each placement; verify all six with `attack()`.
- Method discipline: redo Task 1 writing the plain sentence *before* allowing yourself to look at the matrix.
- Communication: rewrite the three-sentence sketch for a manager who has never heard of a port.
- Judgment and safety: add to your sketch which two alerts prove *success* rather than *attempt* (the accepted login inside A's window; E's completed transfer) and mark them as your priority.

## Lab 1 — Answers

### Expected outputs

Task 2 parse:

```log
events: 20
first: 2026-03-14T08:14:02.000Z last: 2026-03-14T09:15:36.000Z
sample fields: {"host":"web01","program":"sshd","pid":"2911","user":"root","src_ip":"10.66.12.4"}
```

Task 3 triage, in words: stats — 20 events, all `auth`, spanning 08:14:02 to 09:15:36. Findings, in severity order — `AUTH-BRUTE-001` (high, count 11, event ids `auth-004` through `auth-014`, exemplar the 09:08:07 invalid-user line), then `FILE-DOWNLOAD-001` (medium, count 1, `auth-017`, the `curl` fetch of `https://cdn-updates.example/linper.sh`), then `AUTH-NEWACCT-001` (medium, count 1, `auth-019`, `useradd` creating `cleanupsvc`). IOC list, deduplicated: `10.20.30.9`, `10.66.12.4`, `cdn-updates.example`, `https://cdn-updates.example/linper.sh`. Nothing fires on the admin's 08:15:22 typo (`auth-002`) — one event per group is under every threshold.

Task 4 tuning:

```log
SLOW (8 in 600s): [ 'SSH-SLOW-001 count=11' ]
FAST (20 in 60s): []
```

Task 5 pacing: eleven failed attempts at 09:08:07, 09:08:29, 09:08:54, 09:09:15, 09:09:41, 09:10:03, 09:10:29, 09:10:52, 09:11:16, 09:11:38, 09:11:59 — gaps of roughly 20–30 seconds, total run 232 seconds, tightest 60-second window holds 3 failures. The attack is *low-and-slow* by design.

### Why this answer

The comparison verdict: **SLOW catches the synthetic attack; FAST misses it.** The attacker's pacing (≈1 attempt per 23 seconds) means no 60-second window ever accumulates 20 failures, while the 600-second window easily accumulates 11 — above the 8 cutoff. A real-world brute-force tool often blasts fast, which is why production stacks keep *both* rule shapes; the lesson is that any single rate threshold has a blind spot exactly as wide as the attacker's patience.

Common wrong answers. One: counting 12 failures and expecting `count=12` — the twelfth (`auth-002`) belongs to `10.20.30.9`, and `groupBy: 'src_ip'` keeps groups separate; the attacker's group holds 11. Two: expecting the FAST rule to fire because "11 is close to 20" — thresholds are rates, not totals; there is no "close." Three: reporting the accepted login (`auth-015`) as part of the finding — the pattern matches only `failed password`; the *successful* login is the analyst's manual conclusion, and noting that no built-in rule caught it is the Exemplary observation.

Model executive summary (three sentences, adaptable words): "Between 09:08 and 09:12 UTC on 2026-03-14, a host at `10.66.12.4` made 11 failed SSH password attempts against `web01` and then logged in as root. The session downloaded a script from `cdn-updates.example` and created a sudo-capable account `cleanupsvc`, so the access should be treated as successful. I recommend blocking `10.66.12.4` at the perimeter, disabling `cleanupsvc`, and rotating root credentials before end of day."

### Remediation

- Technical accuracy: recompute the group counts with the filter snippet from Task 5 until the 11-versus-12 split is obvious.
- Method discipline: redo Task 1 before Task 2 if you skipped the raw-log glance; capture the head output.
- Communication: if your threshold note explains with numbers only, add one sentence naming the pacing ("one guess every ~23 seconds defeats a 60-second window").
- Judgment and safety: state why blocking `10.20.30.9` would be wrong (human typo, admin workstation) and what you would do instead (talk to the admin).

## Lab 2 — Answers

### Expected outputs

`parseEmail` on `samples/phishing-netflix.eml`:

```json
{
  "from": "billing@phishexample.net",
  "displayName": "Netflix Membership Center",
  "returnPath": "billing@phishexample.net",
  "replyTo": "netflix-helpdesk.secure@phishexample.net",
  "spf": "pass",
  "dkim": "pass",
  "dmarc": "pass",
  "spfDomain": "phishexample.net",
  "attachments": [
    {
      "filename": "secure-login.png.bin",
      "mime": "application/octet-stream",
      "sha256": "9f2c41d8a7b3e5c60d84f1a2b9c3e7d5f0a8b6c4d2e9f1a3b5c7d9e0f2a4b6c8"
    }
  ],
  "verdict": "malicious",
  "reasons": [
    "Display name impersonates a streaming brand while the authenticated sending domain is phishexample.net (SPF/DKIM/DMARC all validate phishexample.net, not the brand).",
    "Reply-To (netflix-helpdesk.secure@phishexample.net) differs from the From address, diverting replies to an attacker mailbox.",
    "Body link targets https://account-verify.phishexample.net/secure-login, which is not a property of the impersonated brand — a credential-harvest pattern.",
    "Attachment secure-login.png.bin uses a double extension with generic application/octet-stream MIME, masquerading an unknown payload as an image.",
    "Urgency and fear language ('payment failed — membership suspended within 24 hours') is a pressure pattern typical of credential-harvest lures."
  ]
}
```

`extractIocs` — four indicators, copy exactly: domains `phishexample.net` and `account-verify.phishexample.net`; URL `https://account-verify.phishexample.net/secure-login`; hash `9f2c41d8a7b3e5c60d84f1a2b9c3e7d5f0a8b6c4d2e9f1a3b5c7d9e0f2a4b6c8`.

### Why this answer

The SPF-pass-but-brand-fake phenomenon, in one sentence: SPF, DKIM, and DMARC authenticate the *sender's own domain* — an attacker who controls `phishexample.net` configures its SPF record, signs with its DKIM keys, and publishes its DMARC policy, so every check passes *by construction* while the display name borrows a brand those checks never evaluate. DMARC's alignment passes too, because alignment is measured between the authenticated domain and the `From:` header domain — and both are `phishexample.net`. The human-visible brand is the only thing no mail protocol verifies, which is why the kit's verdict carries `reasons` that cite display-name mismatch, `Reply-To` diversion, link target, and attachment masquerade as separate anchors. A verdict of `suspicious` rather than `malicious` is defensible only if you can name which anchor is missing; with five present, `malicious` is the only supportable call.

Filled verdict memo core (Reasons section should read, in your words but citing the same evidence): disposition **malicious**; authentication **SPF pass · DKIM pass · DMARC pass, all on `phishexample.net`**; reasons as the five listed above; confidence **high** — every reason is a quoted artifact, none is tone-based.

Containment actions, in priority order, each mapped to an IOC: block sending domain `phishexample.net` at the mail gateway; add `https://account-verify.phishexample.net/secure-login` to web filtering; submit the `sha256` to your malware-tracking process; run a 72-hour mailbox search for `billing@phishexample.net` and purge matching copies; and remind recipients to verify billing notices by navigating to the brand directly. Common wrong answer: "monitor only" because authentication passed — that verdict loses to the evidence (see the lab's Pitfall Trap).

### Remediation

- Technical accuracy: if you called the mail benign, re-read `spfDomain` next to `displayName` and re-run Task 4's 200-word exercise.
- Method discipline: cross-check the four IOCs with `node dist/cli.js ioc --input samples/phishing-netflix.eml` — any retype-then-mismatch is a discipline signal.
- Communication: every memo reason must name a header, field, or string; rewrite any reason that is an adjective.
- Judgment and safety: add the "lab IOCs are synthetic — never publish them externally" note and the 72-hour hunt window to your memo.

## Lab 3 — Answers

### Expected outputs

Task 1: `webshell file: 53 events` and `telly file: 14 events`; web range 09:41:02 → 09:49:12, telly range 10:39:28 → 10:49:54. Task 2 aggregation:

```log
10.251.96.4: 52 events, 46 unique dst ports, 1 peer
10.251.96.5: 1 event, 1 unique dst port, 1 peer
```

Task 3: scan window `2026-03-14T09:41:02.000Z -> 2026-03-14T09:45:47.000Z = 285 seconds`; `probes: 46 rate: 0.16 probes/second`. Ports that answered (nonzero `bytes_in`): 22, 80, and 445 — three doors that opened.

Task 4 asymmetry:

```log
flows: 12
bytes_out total: 48397616
bytes_in total: 3328
asymmetry ratio: 14537 : 1
```

Outbound total 48,397,616 bytes ≈ 46.15 MiB. The single event carrying almost all of it: `telly: network-014` at 10:49:54, request `GET /credit-cards-25-blackfriday.db HTTP/1.1`, `bytes_out` 48,392,112 — a customer database leaving in one HTTP GET.

Task 5 beacons:

```log
c2 events: 11
deltas (s): [298, 30, 30, 30, 30, 30, 30, 30, 30, 30]
```

The 298-second outlier is `telly: network-003` (10:40:02) — the initial callback session, visibly different in byte volume (384 out) from the ten uniform beacons (512 out, 256 in each, 10:45:00 through 10:49:30 at exact 30-second intervals). Nine *identical* intervals with zero jitter indicate a scheduled script; a human is never that regular.

### Why this answer

The scan verdict: 46 distinct ports on one peer in 285 seconds is Discovery / T1046, regardless of intent arguments — no browsing session visits 46 ports on one host, and the three answering ports (22, 80, 445) tell you exactly which doors the scan was shopping for. The exfil verdict: 12 flows sent by the backup server hold 48,397,616 bytes out against 3,328 in — a 14,537:1 one-way conversation — and the ratio, not the raw megabytes, is what makes it suspicious on a host that legitimately ships backups. Common wrong answers: (1) averaging the beacon deltas into one number (~60.7s) and concluding "irregular, no beacon" — print the array, not the mean; the run of nine exact 30s values *is* the signal, and the 298s gap belongs to a different kind of flow. (2) Summing both directions of the Telnet flows into the asymmetry, which mixes the attacker's outbound bytes into the server's side; the filter `src_ip === '10.44.7.2'` exists to keep the conversation scoped. (3) Calling the scan "external attack" — both hosts here are internal; this is post-compromise movement, which changes the containment conversation (isolate the *source* workstation, not just the victim).

### Remediation

- Technical accuracy: redo Task 4 by hand on paper (add the ten 512s, the 384, the 48,392,112) until the total is yours, not the snippet's.
- Method discipline: cite every id with its file (`telly: network-014`) — per-file id numbering is part of the discipline.
- Communication: your timeline paragraph must name rate, window, and volume in its first sentence.
- Judgment and safety: your "one change" recommendation should be concrete — retiring Telnet on `10.44.7.2` (it is how the foothold began) beats a generic "patch things."

## Lab 4 — Answers

### Expected outputs

Combined triage: 67 events; `bySource` — auth 20, network 53; time range 2026-03-14T08:14:02.000Z → 2026-03-14T09:49:12.000Z. Findings in display order:

1. `NET-WEBSHELL-001` — critical, count 2, ids `network-051`, `network-052` (the `cmd=id` and `cmd=whoami` webshell commands)
2. `AUTH-BRUTE-001` — high, count 11, ids `auth-004`…`auth-014`
3. `FILE-DOWNLOAD-001` — medium, count 1, id `auth-017`
4. `AUTH-NEWACCT-001` — medium, count 1, id `auth-019`

IOC list (six, deduplicated): `10.20.30.9` (victim's admin workstation), `10.66.12.4` (attacker source), `cdn-updates.example` (attacker infrastructure), `https://cdn-updates.example/linper.sh` (payload location), `10.251.96.4` (internal attacker/compromised workstation), `10.251.96.5` (victim web host). The webshell finding outranks the brute-force finding despite the smaller count because severity sorts first and count only breaks ties. The linking event is `network-053` at 09:49:12 — the victim (`10.251.96.5`) calling back to the attacker workstation (`10.251.96.4`) on port 4422, the moment both stories become one incident.

### Filled ticket

```log
INCIDENT TICKET
Ticket ID: INC-2026-0314-01
Title: Successful SSH compromise of web01 with internal port scan and webshell on lab web host
Severity: critical        Status: triaged
Detected at: 2026-03-14T08:15:22.000Z (first anomaly: auth-002 typo aside, first attack event is auth-004 at 09:08:07)
Reported by: workbook-lab4
Assets: web01 (auth target, 10.20.30.40), 10.251.96.5 (internal web host), 10.251.96.4 (workstation, source of scan/webshell)
Accounts: root on web01; cleanupsvc (new, sudo); svc_backup (routine)
Timeline:
- 08:15:22 — admin typo'd root password from 10.20.30.9 (auth-002), benign but noisy
- 09:08:07 — brute-force run begins from 10.66.12.4, 11 failures in 232s (auth-004..auth-014)
- 09:12:03 — accepted password for root from 10.66.12.4 (auth-015); script download and cleanupsvc follow (auth-017, auth-019)
- 09:48:05 — webshell commands run on 10.251.96.5 via dbfunctions.php (network-051, network-052)
- 09:49:12 — reverse-shell callback from 10.251.96.5 to 10.251.96.4:4422 (network-053)
IOCs: 10.66.12.4 (attacker) · cdn-updates.example + /linper.sh (infrastructure/payload) · 10.251.96.4 (attacker-side internal) · 10.251.96.5 + web01 (victims — do not block) · 10.20.30.9 (admin workstation — benign)
Current actions: none yet (analysis lab)
Open questions: Is 10.251.96.4 attacker-owned or a compromised colleague workstation? Did any data leave via 10.44.7.2 (egress logs not collected)? Which inbound vector reached 10.251.96.4?
```

Note the honest detection time: the first *attack* event is `auth-004` (09:08:07); 08:15:22 is noise you chose to include for the record. Either is defensible if the ticket says which it means.

### Why this answer

Containment memo model: **Recommendation** — (1) block `10.66.12.4` at the perimeter (cheap, instant, no business impact); (2) disable `cleanupsvc` and rotate root on `web01` (kills persistence without downtime); (3) isolate `10.251.96.5` from the network (small blast radius — it is an internal web host, and the reverse shell is live, so minutes matter); (4) investigate `10.251.96.4` before blocking it internally, since it may be a colleague's machine. **Tradeoffs** — isolating `10.251.96.5` takes the intranet portal down for the duration; perimeter blocks do nothing for an internal-to-internal path; credential rotation may log out a legitimate admin mid-task. **Rejected option** — immediate reimage of `web01`: it destroys the very logs your timeline is built on and answers nothing about `10.251.96.4`. **Decision trigger** — any new egress from `10.251.96.5` above baseline, or any accepted login on `web01` from an unlisted address within the next hour, escalates to full network segmentation of both hosts.

Common wrong answers: "block all six IOCs" (two are victims, one is the admin workstation — see the lab's Pitfall Trap); claiming "no data exfiltrated" (you have no egress evidence at all — the telly file exists in this storyline precisely to keep that question open); severity `high` instead of `critical` (confirmed root takeover plus an active reverse shell clears the bar).

### Remediation

- Technical accuracy: re-run Task 2 until you can state the ordering rule (severity first, count as tiebreak) without looking.
- Method discipline: every timeline row must carry an event id; rows without ids go back.
- Communication: remove every verdict adjective from the title; the facts carry the weight.
- Judgment and safety: if your memo lacked a rejected option, add the reimage discussion above and re-grade Judgment.

## Lab 5 — Answers

### Expected outputs

Task 1: `head` shows JSON-line events with `EventID`, `ServiceName`, `ImagePath`; `grep -c "7045"` returns **4** while the true count of Event-ID-7045 events is **2** — the two extra hits come from `ProcessId: 7045` on the installer's process lines. That mismatch is the argument for field scoping. Task 2 parse: 12 events; the 7045 filter prints:

```log
windows-008 2026-03-14T03:41:29.000Z service=PhotoFaxSvc path=C:\Users\j.alvarez\AppData\Roaming\Photo and Fax Vn\Photo and vn 1.1.2\install\F97891C\WindowsVolume\Games\PhotoFaxSvc.exe
windows-009 2026-03-14T03:41:44.000Z service=TaxPrintSvc path=C:\Windows\System32\TaxPrintSvc.exe
```

Task 5 validation:

```log
validated rules: [ 'WIN-SVC-7045-001', 'SSH-BRUTE-CUSTOM-001' ]
rejected: Invalid rule "BAD-1": severity "severe" is not one of low|medium|high|critical; pattern "(" is not a valid regular expression
```

(The wording is representative; the contract guarantee is that `loadRules` throws with the rule id and the reasons.)

Task 6 detections:

```log
--- windows data ---
WIN-SVC-7045-001 count=2 ids=windows-008,windows-009
--- auth data ---
SSH-BRUTE-CUSTOM-001 count=11 ids=auth-004,auth-005,auth-006,auth-007,auth-008
```

Note the silences, which are correct: the SSH rule finds nothing in Windows data and the service rule finds nothing in auth data — cross-source sanity checks passing.

### Why this answer

The field-scoping justifications: `field: 'EventID'` with `pattern: '^7045$'` matches exactly the service-installation events and cannot match a PID 7045, a timestamp fragment, or a byte count buried elsewhere in the raw JSON — the grep experiment above demonstrates the over-match risk concretely (4 raw hits, 2 true events). Anchors make the match total, not partial. The SSH rule deliberately reuses your Lab 1 winning configuration (8 in 600 seconds, grouped by `src_ip`): on this data it fires once, on the attacker's group of 11, and stays silent on the admin's lone typo.

False-positive review: `windows-008` (`PhotoFaxSvc`) is **malicious** — binary in a user-profile `AppData` path, installed at 03:41:29, seconds after a double-extension installer ran from Downloads and two seconds after a network connection to `10.66.30.14`. `windows-009` (`TaxPrintSvc`) is **benign** — system directory path, standard naming, consistent with an IT software push. The FP price of this rule is 2 matches for 1 true positive (50% noise on this file) — acceptable because each match costs seconds to adjudicate on `ImagePath`, whereas the persistence it catches costs a reimage. Stating the price *in numbers* is the Exemplary move; "one bad one fine" is not a review.

Common wrong answers: `field: 'raw'` with unanchored `pattern: '7045'` (matches the PID lines too — over-alerting on busy hosts); dropping the `threshold` from the SSH rule (then every single typo becomes a finding — the Lab 1 deep-dive showed exactly this); severity `critical` on the 7045 rule (a service install *might* be persistence; `high` with the ImagePath triage step is the calibrated call, and `critical` is for confirmed execution like the webshell rule in Lab 4).

### Remediation

- Technical accuracy: redo Task 6 and explain each *absent* finding (zero on wrong-source data) in one sentence.
- Method discipline: validate with `loadRules` before every `runDetections`; if you inverted the order, redo the sequence.
- Communication: rewrite the FP review so each verdict cites `ServiceName` and `ImagePath` verbatim.
- Judgment and safety: add the escalation pattern — keep the broad rule as a note-severity rule and pair it with a user-writable-path rule at page severity (the deep-dive design).

## Lab 6 — Answers

### Expected outputs

Task 1 heuristic advice (representative; the kit's deterministic advisor reads your report):

```json
{
  "summary": "Combined triage shows a successful SSH brute force against web01 from 10.66.12.4 (11 failures then accepted root login), a script fetch from cdn-updates.example, and a new sudo account cleanupsvc; separately, internal host 10.251.96.4 scanned 10.251.96.5, ran webshell commands via dbfunctions.php, and received a reverse-shell callback.",
  "priority": "critical",
  "steps": [
    "Isolate 10.251.96.5 from the network.",
    "Block 10.66.12.4 at the perimeter.",
    "Disable cleanupsvc and rotate root credentials on web01.",
    "Investigate 10.251.96.4 before blocking it internally."
  ],
  "caveats": [
    "Advice is generated only from the two ingested log sources; activity outside them is unknown.",
    "Recommendations are generic playbooks and were not validated against host state."
  ]
}
```

Task 3 failure drill:

```log
[primary] remote failed: fetch failed (connection refused, 127.0.0.1:9)
[fallback] degrading to heuristic
final advisor: received
Combined triage shows a successful SSH brute force against web01 from 10.66.12.4 (11 failures then accepted root login), a script fetch from cdn-updates.example, and a new sudo account cleanupsvc; separately, internal host 10.251.96.4 scanned 10.251.96.5, ran webshell commands via dbfunctions.php, and received a reverse-shell callback.
```

The exact failure text varies by platform (refused, timeout, or fetch failure); the contract guarantee is that `advise()` rejects rather than hanging, and the wrapper's `catch` executes the fallback. The Task 2 grading: all four steps are supported by findings and IOCs except the fourth, which is *partially* supported — ownership of `10.251.96.4` is unproven, and the step correctly says "investigate before blocking," which is the advice doing judgment, not fabrication. `priority: critical` matches the highest finding severity (the critical webshell rule).

### The two hallucination risks

Risk one — **absence of evidence stated as evidence of absence.** Any claim like "no data was exfiltrated" or "the incident is limited to these two hosts" has no support: the report was built from two files, and egress logs, endpoint telemetry, and mail logs were never ingested. The lab-3 storyline (a 46 MiB database leaving a backup server the same morning) makes the danger concrete. Defensive edit: post-process any `summary`/`caveats` sentence containing "no … occurred" or "limited to" and require it to cite an ingested source, else rewrite as "not observed in ingested logs."

Risk two — **unearned precision.** A remote model can fluently add "technique T1059.001 confirmed by command-line forensics," "matches a known threat-actor family," or "act within 15 minutes" — none of which the report contains; attribution and urgency windows require threat-intel enrichment the pipeline never ran. Schema validation passes the fiction through, because a validated `Advice` object guarantees *shape*, never *facts*. Defensive edit: strip or down-rate any claim naming a technique id, actor, or deadline unless the same string appears in the report's findings; and have the human own `priority` unconditionally.

### Why this answer

The fallback works because the failure is *caught, not prevented*: `RemoteAdvisor` times out and rejects (the contract's guarantee), and your four-line wrapper degrades to `HeuristicAdvisor`, so triage output continues during the outage. Common wrong answers: pasting AI `steps` into the ticket as the remediation plan (the lab's Pitfall Trap — fluency is not verification, and one step — blocking the internal host at the perimeter — is the *wrong place* for an internal compromise); assuming RemoteAdvisor retries forever (it does not — the timeout is the design); and writing the checklist as aspirations ("be careful") instead of pass/fail checks ("AI-sourced lines in the ticket are labeled AI — yes/no").

Model human-in-the-loop checklist (seven items, pass/fail phrasing): every claim in `summary`/`steps` traced to a finding, IOC, or explicit "unknown" — yes/no; ticket severity set by the human, AI `priority` recorded as advisory — yes/no; no containment action executed directly from AI output — yes/no; AI-sourced lines labeled in the ticket — yes/no; caveats read aloud before the advice is discussed — yes/no; disagreement between AI priority and analyst reading escalated, not averaged — yes/no; the report's open questions re-checked after following AI steps — yes/no.

Trust-boundary capstone (model, one paragraph): the AI classes earn trust where the task is recall and drafting — summarizing a report's contents, proposing first-draft steps — and they hold no trust for attribution, absence claims, priority, or execution; `HeuristicAdvisor` is the floor I can verify line-by-line, `RemoteAdvisor` is a fast colleague whose JSON I validate and whose facts I re-prove, and the failure drill proved the pipeline only stays trustworthy when the fallback is code, not hope.

### Remediation

- Technical accuracy: if your Task 2 grading skipped steps, redo it element-by-element with `lab4-report.md` open.
- Method discipline: capture the three console blocks verbatim — a paraphrased failure line hides the failure mode.
- Communication: each hallucination risk must quote the claim text; adjectives about "AI being wrong" do not grade.
- Judgment and safety: if your trust boundary lets AI set severity anywhere, rewrite Task 6 until "human owns priority" is explicit.
