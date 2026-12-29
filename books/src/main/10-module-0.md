# Module 0: Blue Teaming and the Modern SOC

**Prerequisites:** `none — start here` · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 4–5 hours

It is 08:41 on a Monday morning at the SOC of Meridian Parcel, a fictional logistics company we will use all book long. All telemetry in this chapter is synthetic *sample data*. You are the new Tier 1 analyst. Your coffee is still too hot to drink, and the queue already has forty-one alerts in it. The first one reads, in full, "SSH authentication anomaly — web01 — severity: medium." The second is a phishing report from someone in accounts payable. The third just says "impossible travel" and shows a map with two arrows that make no sense unless someone flew from Singapore to São Paulo in forty minutes.

You could click the first alert, read it, close it, and repeat forty times. Plenty of bad SOCs run exactly that way, and it produces exactly the outcomes you would expect: noise, burnout, and missed breaches. A good analyst instead asks four questions about each alert — and about the whole system they operate in. What is this actually showing me? Why does it matter to the business? When should I act versus wait versus escalate? And how do I investigate it properly? Those four questions organize this entire module, and this entire book.

## What Is Blue Teaming, and What Does a SOC Actually Do?

Blue teaming is the discipline of defending computer systems against people actively trying to misuse them. It sounds simple and is not, because the defender faces a problem the attacker does not: you must win every day, and the attacker only has to win once. That asymmetry shapes everything about the job, from the tools to the shift patterns to the vocabulary.

> [!JARGON] **Defense in depth** — the practice of stacking multiple, independent layers of defense (email filtering, endpoint monitoring, network segmentation, strong authentication, trained users) so that a single failure does not equal a compromise. The analogy: not one big wall around the castle, but a moat, a gate, guards, and a locksmith, each able to catch what the others miss.

The **SOC's mission statement** fits in one sentence: detect, understand, and stop security incidents fast enough that they stay cheap. Everything else — the dashboards, the alert tiers, the 3 a.m. calls — exists to serve that sentence.

### Blue, Red, and Purple

You will hear three color words constantly, so let's sort them now.

> [!JARGON] **Red team** — a group (internal or hired) that attacks an organization's systems the way a real adversary would, to expose weaknesses before criminals find them. Related: a **penetration test** is a narrower, scoped version of the same idea — find and prove exploitable weaknesses in a defined target.

- **Blue team** (you, soon): defends. Monitors, detects, investigates, responds, hardens.
- **Red team**: attacks, with permission and rules of engagement, to stress-test the blue team.
- **Purple team**: not a separate staffed team most days, but a working mode — red and blue collaborating so every attack technique the red team uses becomes a detection, a control, or a lesson the blue team keeps. When your SOC writes a new detection rule the day after a red-team exercise succeeds, that was a purple-team week.

A junior analyst should care about this because interviews love it ("how would you use a red team report?") and because the answer reveals the mindset: every attack you see, simulated or real, is raw material for better defense.

### The Roles in the Room

We met the cast in the front matter; here is the same table with the lens this module adds — what each role *decides*:

| Role | Decides | Typical output |
| --- | --- | --- |
| **Tier 1 (L1)** | Is this alert real, false, or worth more eyes? | Triage notes, escalations, closed false positives |
| **Tier 2 (L2)** | What is the scope, and how do we contain it? | Timelines, containment actions, deeper log dives |
| **Tier 3 / IR (L3)** | How did they get in, what did they touch, and what must change? | Forensic reports, recovery plans, detection gaps |
| **CTI analyst** | Who is likely to attack us, and with what? | Threat profiles, indicator feeds, warnings |
| **Detection engineer** | What should the machines watch for on our behalf? | New and tuned detection rules |

Notice the word "decides." Machines generate alerts; people make decisions. The SOC is, at its core, a decision factory wearing a server room costume.

## Why Does the SOC Exist — and Why Should You Care?

Your manager will never fund a SOC because attackers exist. They fund it because attackers are *cheap* and breaches are *expensive*, and that gap is where you work.

### Attacker Economics

Modern attacking is industrialized. The people who compromise a company are frequently not writing the code that does it: ransomware kits, phishing pages, botnet rentals, and stolen-credential markets all exist as services, priced like software subscriptions. An attacker does not need to be clever to hit your company — they need a credit card, a weekday, and patience. Automation lets one person spray credential-guessing traffic at thousands of SSH servers before lunch.

Two consequences follow, and both matter to you:

1. **Volume.** Defenses face a constant automated background hum. That is why SOCs drown in alerts, and why Module 1 is entirely about triage.
2. **Commodity vs. targeted.** Most attacks are commodity — automated, indiscriminate, defeated by hygiene. Targeted attacks are rarer and much worse, and they usually begin with something that *looked* commodity. The junior analyst who dismisses every alert as noise is precisely the one who misses the targeted attack hiding in the noise.

### Dwell Time and the Cost of Waiting

> [!JARGON] **Dwell time** — the number of days an attacker operates inside a network between initial compromise and detection. Shorter dwell time means less time to steal data, encrypt files, or expand access. Industry studies (for example, Mandiant's M-Trends reports) have shown dwell time falling from hundreds of days a decade ago toward the low tens of days — improvement, but still an eternity in attacker time.

That is the whole argument for the SOC's existence in one line: every hour an intrusion goes unnoticed, its eventual cost compounds. The attacker who is caught in 48 hours typically gets a containing action and a case report. The attacker who lives undetected for months gets a data-breach notification letter, a regulator, and a board meeting with lawyers present.

The money is not abstract. IBM's *Cost of a Data Breach Report 2025* put the global average cost of a breach at roughly USD 4.4 million, with heavily regulated industries paying multiples of that (IBM 2025). Meanwhile the defensive workforce is thin: ISC2's 2025 workforce study continues to measure a global cybersecurity staffing gap in the millions of people (ISC2 2025). Read those two facts together and you have the economic reason your job posting exists.

> [!KEY] **Key Concept — You are paid to shrink dwell time.** Every skill in this book — log parsing, alert triage, ATT&CK mapping, escalation judgment — is ultimately a technique for moving the moment of detection earlier and the moment of containment sooner. When you cannot decide whether an alert matters, ask: "If this is real, is time currently on my side or the attacker's?" That question alone will make you better than half the analysts you will meet.

## When Does the SOC Work — and When Do You Escalate?

Security operations never truly sleeps, but SOCs staff differently depending on the organization's risk appetite and budget. Understanding the staffing model matters because it defines what "escalate" means for you, hour by hour.

### Two Staffing Models

- **24/7 follow-the-sun SOC.** Large organizations run three shifts or hand the queue between regional offices — Singapore closes out the day and hands a clean queue to a European team, who hand it to the Americas. The alert queue never goes cold, and every alert gets a first look within minutes.
- **Business-hours SOC.** Many mid-sized organizations staff the SOC during office hours only, relying on automated alerting, email filters, and an on-call phone for nights. This is common, legitimate, and — for you — the most likely environment of your first job. It changes your calculus: an alert at 17:55 on Friday must be assessed *now*, because "I'll look Monday" might mean a three-day dwell time all by itself.

Two staffing models, then, but one shared habit: the queue is never allowed to age silently. Whether coverage comes from a Singapore day shift or a handover to Amsterdam, every alert has an owner and a clock.

> [!JARGON] **Follow-the-sun** — a staffing pattern where support (here, alert monitoring) passes between offices in different time zones as each region's business day ends, so the queue is always handled during someone's daytime. No heroics, no 3 a.m. burnout — the sun does the shifting.

### Escalation Is a Message, Not a Button

One more skill belongs in the *when* column, and it is the one L2 colleagues silently grade you on: how you escalate. An escalation that just says "see attached alert" forces someone else to redo your thinking. A good escalation answers four things in three sentences: **what** happened (the finding, with its ATT&CK mapping), **why it matters** (the trigger you fired on — confirmed impact, uncertainty, or blast radius), **what you already did** (checked the user, pulled the surrounding logs, preserved the evidence), and **what you recommend** (the next concrete action). Notice that this is the Four-Question Framework in miniature, applied at the handoff point. Write escalations like that from day one and you will develop a reputation as the L1 whose handoffs are safe to act on — which is exactly the reputation that turns into an L2 chair.

### When to Escalate: The Three-Trigger Rule

Escalation is not an admission of failure; it is the product. L1 exists to find the alerts that deserve L2's scarcer attention. Three triggers justify escalation, and you should internalize them now:

1. **Confirmed impact.** Evidence shows (not suggests) that an attacker or malware actually succeeded: a brute force ended in a successful login, malware executed, data moved somewhere it should not have.
2. **Threshold of uncertainty.** You cannot decide, and the decision is above your pay grade — for example, a valid account logon from an unusual country with no user reachable to confirm.
3. **Blast radius risk.** The affected asset is critical (domain controller, payment server) or the issue could spread (worm-like behavior, mass email sending).

Anything else gets documented and closed or monitored. That last clause is important: closing alerts with clear notes is doing the job, not dodging it. Which brings us to the loop.

## How Does Defense Actually Work? The Loop, the Chain, and the Grid

You now know the *who*, the *why*, and the *when*. Time for the *how*, in three layers: the response loop, the attacker's chain, and the shared language of MITRE ATT&CK.

### The Response Loop

When something bad is detected, mature teams work a repeatable cycle. You will meet it formally in Module 4, but learn its shape now, because every alert you ever touch sits somewhere on it:

1. **Detect** — a rule, a user report, or a hunt surfaces something suspicious.
2. **Triage** — a human (usually you) decides whether it is real and how bad.
3. **Contain** — stop the bleeding: isolate a host, disable an account, block a sender.
4. **Eradicate** — remove the attacker: delete malware, close the entry point, evict persistence.
5. **Recover** — restore normal operation and verify nothing was quietly left behind.
6. **Learn** — turn the incident into better detections, better controls, and a better runbook.

This mirrors the structure of NIST SP 800-61, the US guidance standard for incident handling, which describes preparation, detection and analysis, containment/eradication/recovery, and post-incident activity — the same cycle in formal clothing. The loop is circular on purpose: step 6 feeds step 1.

![Figure 0.2 — The intrusion kill chain, mapped against the defense loop: attacker progression on top, defensive opportunities below.](figures/fig-0-2-kill-chain.png)

### The Kill Chain, in Our Own Words

While defenders work a loop, attackers work a chain — a sequence of steps that must each succeed for the intrusion to pay off. The widely cited Lockheed Martin Cyber Kill Chain modelled this progression, and although real intrusions are messier than the model, it remains the best mental map a beginner can carry. Here it is, paraphrased, with our own commentary:

1. **Reconnaissance** — the attacker studies you: your staff on LinkedIn, your exposed servers, your leaked email addresses. *Defense:* leak hygiene and attack-surface monitoring.
2. **Weaponization** — they build the payload: a phishing lure with a malicious attachment, or an exploit matched to your exposed software. *Defense:* you mostly cannot see this stage, which is why CTI exists.
3. **Delivery** — the payload arrives: an email lands, a link is clicked, a VPN credential is reused. *Defense:* email filtering, awareness training — and your triage, which is often the first human eye on delivery evidence.
4. **Exploitation** — the payload runs: the macro executes, the vulnerability fires, the stolen password works. *Defense:* patching, application control, and — again — you, if any telemetry from this moment raises an alert.
5. **Installation** — the attacker establishes a foothold: malware installed, a web shell dropped, a new account created for persistence. *Defense:* endpoint detection and your friend the detection engineer.
6. **Command and Control (C2)** — the foothold phones home for instructions. *Defense:* network monitoring (Module 3's whole job).
7. **Actions on Objectives** — the attacker does the thing they came for: steal data, encrypt files, move deeper. *Defense:* too late for prevention; time for incident response.

The strategic insight: break any link and the intrusion fails, no matter how good the rest was. This is defense in depth, applied to time instead of layers.

### MITRE ATT&CK: A Shared Language

The kill chain tells you *when* in the intrusion something happens. MITRE ATT&CK tells you *what* it was. ATT&CK is a free, continuously updated knowledge base that catalogs attacker behavior in three levels:

- **Tactics** — the attacker's *goal* at each stage: Initial Access, Persistence, Credential Access, Command and Control, and so on. Think "columns."
- **Techniques** — the *how* of reaching that goal, each with an ID like `T1566` (Phishing). Think "rows."
- **Sub-techniques** — finer-grained versions of a technique, using a dotted ID like `T1566.001` (Spearphishing Attachment). Think "rows, zoomed in."

![Figure 0.3 — The MITRE ATT&CK grid: tactics as columns, techniques as rows; our SSH brute-force-to-web-shell storyline traced across the matrix.](figures/fig-0-3-attack-grid.png)

Why should you care about a taxonomy? Because it converts vague chatter into precise, searchable, tool-readable statements. "Someone was brute-forcing SSH" becomes "T1110.001 — Password Guessing under the Credential Access tactic," which your SIEM can query, your manager can report, and your counterpart in another company can act on instantly. ATT&CK is the closest thing security has to English as a lingua franca.

> [!KEY] **Key Concept — Tactics are goals, techniques are behaviors.** If you remember one ATT&CK fact, make it this: the tactic column answers "what is the attacker trying to achieve right now," and the technique row answers "how are they choosing to do it." One technique can serve several tactics (Valid Accounts, `T1078`, appears under Initial Access, Persistence, and more), because logging in with a stolen password is useful at many stages. When you map an alert, map the behavior first, then let the technique tell you which tactic(s) it implies.

### A Mini ATT&CK Walkthrough: From Brute Force to Web Shell

Let's trace a complete, realistic storyline through the grid — the same storyline you will triage for real in Module 1. A fictional attacker, let's call them "PRUNEWOOD," targets Meridian Parcel's internet-facing web server, `web01`:

| Step | What happens in the logs | ATT&CK technique | Tactic |
| --- | --- | --- | --- |
| 1 | Hundreds of failed SSH logins for `root` and `administrator` from one external IP | `T1110.001` Password Guessing | Credential Access |
| 2 | One "Accepted password" line — the guess finally works | `T1078` Valid Accounts | Initial Access / Defense Evasion |
| 3 | Attacker runs `useradd` to create a backup login | `T1136.001` Create Account: Local Account | Persistence |
| 4 | Attacker drops a small PHP web shell into the web root | `T1505.003` Server Software Component: Web Shell | Persistence |
| 5 | Attacker runs `curl` to fetch a second-stage script | `T1105` Ingress Tool Transfer | Command and Control |
| 6 | Attacker probes internal hosts from `web01` | `T1046` Network Service Discovery | Discovery |

Six lines of activity, six precise ATT&CK coordinates, one coherent story: Credential Access, Initial Access, Persistence, Persistence, Command and Control, Discovery. Notice step 2 doing double duty — `T1078` is legitimately listed under multiple tactics, exactly as promised. When your L1 shift touches only line 1 and line 2, your ATT&CK mapping is what lets L2 instantly see lines 3–6 as the likely continuation.

> [!JARGON] **TTPs** — Tactics, Techniques, and Procedures: the full behavioral fingerprint of an attacker. Threat intelligence reports describe groups by their TTPs ("this group favors spearphishing attachments and living-off-the-land tools") because infrastructure like IP addresses changes weekly, but habits die hard.

## The Ports You Will See Every Day

Network conversations happen on numbered ports, and security alerts constantly reference them. You do not need to memorize every RFC — you need the working set below, plus an instinct for what "unusual port" means. This is our own plain-language version of the standard table every analyst keeps taped to their monitor:

| Port | Service | What it does | Why you care in the SOC |
| --- | --- | --- | --- |
| **22** | SSH | Encrypted remote administration of Linux/Unix boxes | Classic brute-force target; outbound SSH from a server can signal an attacker moving laterally |
| **53** | DNS | Translates names to IP addresses | Exfiltration and C2 often hide in DNS queries; DNS to weird domains is a daily hunt |
| **80** | HTTP | Unencrypted web traffic | Malware downloads and C2 love HTTP; no encryption means your sensors see the payload |
| **443** | HTTPS | Encrypted web traffic | Most legit traffic — and most C2 — lives here; you must judge by behavior, not content |
| **445** | SMB | Windows file sharing and remote administration | The lateral-movement artery; also the port worms and ransomware use to spread |
| **3389** | RDP | Windows remote desktop | Brute-force and stolen-credential magnet; exposed RDP is a finding all by itself |
| **25 / 587** | SMTP | Mail delivery / mail submission | Phishing arrives via 25; a workstation sending mail on 25 is running a spam bot |
| **20 / 21** | FTP | Legacy file transfer | Unencrypted and ancient; data leaving via FTP deserves a long look |
| **67 / 68** | DHCP | Hands out and receives IP addresses | Rogue DHCP servers can reroute traffic — rare but nasty |
| **389 / 636** | LDAP / LDAPS | Directory lookups (Active Directory's phone book) | Recon target: one query can map your entire user database |
| **88** | Kerberos | Windows network authentication | Ticket abuse (forged or stolen tickets) shows up here in big intrusion reports |
| **514** | Syslog | Standard log shipping | Your telemetry's plumbing; if syslog dies, you go blind — monitor the monitor |
| **161 / 162** | SNMP | Device monitoring and traps | Often left with default community strings ("public"), which is a free recon gift |

Pattern worth noticing: for most of these ports, the security question is the same — *is this conversation normal for this machine?* A web server accepting SSH from the internet may be fine; a printer making outbound connections on 445 probably is not. Baselines first, alerts second.

## Simulation: Map Five Real Alerts to ATT&CK

Time to do the job. The five alerts below are synthetic, written the way a SIEM writes them — terse, evidence-first, incomplete. Your task: map each to an ATT&CK tactic and technique, then decide whether it escalates under the three-trigger rule.

1. **ALERT A:** `web01` recorded 612 failed SSH password attempts for users `root` and `administrator` from `65.2.161.68` within 9 minutes, followed by one successful login from the same IP.
2. **ALERT B:** `fin-ws-04` (finance workstation) shows `winword.exe` spawning `powershell.exe` with the `-enc` flag on its command line.
3. **ALERT C:** A new Windows service named `SysHealthSrv` was installed on a domain controller; its binary path points to a file in `C:\Windows\Temp`.
4. **ALERT D:** `vpn-gw` logged a successful authentication for user `j.tan` at 02:47 local time from a country `j.tan` has never logged in from; `j.tan`'s badge shows no building entry that night.
5. **ALERT E:** `web01` has been making repeated outbound HTTPS connections, every 60 seconds, to a domain registered 11 days ago.

Work each one before reading on. Here is our mapping, with reasoning — *illustrative modeling parameters, one defensible answer rather than the only one*:

| Alert | Best-fit technique | Tactic | Escalate? | Reasoning |
| --- | --- | --- | --- | --- |
| A | `T1110.001` Password Guessing (the success adds `T1078`) | Credential Access | **Yes** — confirmed impact | A brute force that *ends in success* is a compromise, not an anomaly. Trigger 1. |
| B | `T1059.001` PowerShell | Execution | **Yes** — threshold of uncertainty | Word spawning PowerShell is a classic document-lure chain; `-enc` hides the intent. L2 should pull the full command line. |
| C | `T1543.003` Windows Service | Persistence / Privilege Escalation | **Yes** — blast radius | A new, weirdly-placed service on a *domain controller* is how serious intrusions persist. Trigger 3. |
| D | `T1078` Valid Accounts | Initial Access / Defense Evasion | **Yes** — threshold of uncertainty | Valid credentials, anomalous context. You cannot verify; that is exactly trigger 2. |
| E | `T1071.001` Web Protocols (beaconing pattern) | Command and Control | **Yes** — confirmed impact | Regular-interval outbound to a young domain is textbook C2 beaconing from a host that was also brute-forced in Alert A. Connect them. |

The last row hides the deepest lesson: Alert E and Alert A share a host. Good analysts read alerts as *events*; great analysts read them as *fragments of one story*. The toolkit you build in Module 1 exists to make that joining automatic.

> [!TOOLBOX] **MITRE ATT&CK Navigator** — a free, open-source web tool (built and published by The MITRE Corporation) for visualizing the ATT&CK matrix: you can layer mappings onto the grid, color-code which techniques a threat actor or a red-team exercise used, and export the layer for reports. When you map alerts — like the five above — pasting your technique IDs into a Navigator layer turns your table into the one-page picture leadership remembers. It runs in the browser, needs no license, and pairs perfectly with the toolkit's `attack()` lookup function.

## Pitfall and the Road Ahead

> [!PITFALL] **Pitfall Trap — The checkbox-compliance mindset.** The most dangerous L1 analyst is not the ignorant one; it is the one who treats the queue as a checklist — read, close, read, close — and optimizes for the count of closed alerts rather than the accuracy of decisions. Compliance frameworks can be satisfied by a SOC like this; attackers are not stopped by it. The fix is structural, not moral: for every alert you close, write one sentence a colleague could audit — what you saw, what rule you applied, why it is benign. If you cannot write the sentence, you have not made the decision yet.

You now hold the module's core cargo: the loop (detect, triage, contain, eradicate, recover, learn), the chain (recon through actions on objectives), the grid (ATT&CK tactics, techniques, sub-techniques), the ports, and the escalation triggers. In Module 1 we put you inside the loop's busiest junction — the triage desk — with 3,214 alerts waiting overnight and a toolkit that can finally do something about it.
