# Appendices

**Prerequisites:** Modules 1–6 · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** reference material — dip in as needed

These appendices are the book's reference shelf. Appendix A maps the techniques you will actually see in junior-SOC work to what they look like in logs, so an alert id never leaves you guessing. Appendix B is a plain-words glossary of every term this book leans on. Appendix C builds the entire lab this book assumes, using only free and open-source software on modest hardware. Appendix D is the one-page cheat sheet: the four questions, answered fast, per alert type. All framework names (MITRE ATT&CK, NIST) refer to public, attribute-safe frameworks; every description here is written fresh, and all sample identifiers are synthetic.

## Appendix A — ATT&CK Quick Map

MITRE ATT&CK (Adversarial Tactics, Techniques and Common Knowledge — the industry's shared catalog of attacker behaviors) gives every behavior an id. The tactic column tells you *why* the attacker does it; the last column tells you *what reaches your screen* when it happens. Technique coverage changes over time, so treat `attack.mitre.org` as the source of truth for definitions — this table is the junior analyst's field guide to recognition.

| ID | Technique | Tactic | What the analyst sees |
| --- | --- | --- | --- |
| T1110.001 | Password Guessing | Credential Access | Long runs of failed logins against one or a few accounts from one source — sometimes ending in a success line. |
| T1110.003 | Password Spraying | Credential Access | One or two failed attempts per account, spread across dozens of accounts, all from the same source. Low and slow, and easy to miss per-account. |
| T1078 | Valid Accounts | Initial Access / Persistence | Logins that look completely legitimate — right account, right protocol — at the wrong hour, from the wrong host, or right after a failure burst. |
| T1133 | External Remote Services | Initial Access | Successful VPN, RDP, or SSH sessions from geographies, ISPs, or times your user population never uses. |
| T1190 | Exploit Public-Facing Application | Initial Access | Malformed or encoded HTTP requests, sudden error spikes, or crash-and-restart loops on an internet-facing service. |
| T1566.001 | Spearphishing Attachment | Initial Access | A user-reported email with an attached document or archive; on the endpoint, the attachment spawning script or shell processes. |
| T1566.002 | Spearphishing Link | Initial Access | A URL click hours after delivery, often followed by redirects through redirector or credential-harvest domains. |
| T1059 | Command and Scripting Interpreter | Execution | Shells launched by unexpected parents — office documents, web servers — and command lines full of encoded or obfuscated strings. |
| T1059.001 | PowerShell | Execution | PowerShell started with encoded commands, download cradles, or execution-policy bypass flags, especially from user-writable paths. |
| T1505.003 | Web Shell | Persistence | A POST to a page that should not accept uploads, followed by a trickle of requests with command-like parameters from one source. |
| T1071.001 | Application Layer Protocol: Web Protocols | Command and Control | Regular HTTPS to a domain with no business relationship, with uniform request shapes and small, constant payloads. |
| T1071.004 | Application Layer Protocol: DNS | Command and Control | High-volume TXT queries and long, high-entropy subdomains aimed at one domain nobody else touches. |
| T1041 | Exfiltration Over C2 Channel | Exfiltration | Upload volume climbing on an already-established outbound channel; a host's send/receive ratio flipping to send-heavy. |
| T1048 | Exfiltration Over Alternative Protocol | Exfiltration | A host that never used FTP, ICMP, or odd high ports suddenly moving tens of megabytes over them. |
| T1486 | Data Encrypted for Impact | Impact | Mass file-extension changes, shadow-copy deletions, a ransom note appearing in many folders, and heavy disk churn on a file server. |
| T1490 | Inhibit System Recovery | Impact | The exact commands: shadow-copy deletion, backup catalog deletion, boot-recovery configuration changes — usually minutes before encryption. |
| T1003.001 | OS Credential Dumping: LSASS Memory | Credential Access | A process opening a handle to the local security authority process, or a dump file with a suspiciously familiar name appearing on disk. |
| T1053.003 | Scheduled Task/Job: Cron | Execution / Persistence | New crontab entries or files in cron directories, created within minutes of a login that should not have privileges to do that. |
| T1543.002 | Systemd Service | Persistence | New service unit files under system directories, enabling binaries that live in `/tmp`, `/dev/shm`, or a user's home. |
| T1547.001 | Registry Run Keys / Startup Folder | Persistence | New values under Run or RunOnce keys, written by scripts or office processes rather than an installer. |
| T1569.002 | System Services: Service Execution | Execution | New service installations (Windows Event 7045) whose binaries sit in user-writable directories, or remote service creation followed immediately by logons. |
| T1021.001 | Remote Desktop Protocol | Lateral Movement | A workstation opening RDP to servers it has never touched, followed by interactive logons on those servers. |
| T1021.004 | SSH | Lateral Movement | Internal SSH between hosts with no automation reason to talk, or new entries in authorized keys files. |
| T1046 | Network Service Discovery | Discovery | One internal source touching many distinct destination ports across many hosts inside a short window — the port scan from Module 3. |
| T1087 | Account Discovery | Discovery | Bursts of account- and group-enumeration commands from one process, or directory queries sweeping the whole org in minutes. |

## Appendix B — Glossary

Plain-words definitions, alphabetized. Cross-references point to the module that treats the term in depth.

| Term | Meaning |
| --- | --- |
| Alert | A notification that a detection rule matched. An alert is a claim, not a verdict — triage (Module 2) exists to decide what it really is. |
| Allowlist | A documented list of known-good values a rule exempts (scanner IPs, service accounts). Every entry needs a reason and a review date, or it becomes a mystery nobody dares delete. |
| ATT&CK | MITRE ATT&CK, the shared public catalog of attacker tactics and techniques, each with an id like `T1110.001`. The vocabulary that lets two SOCs compare coverage. |
| Auth log | The operating-system log recording authentication attempts (logins, failures, sudo use). The primary evidence for credential attacks. |
| Baseline | The measured "normal" for an environment — traffic rhythms, typical processes, expected accounts. Every anomaly verdict is a comparison against it (Module 3). |
| Beaconing | Small, periodic check-in connections from a compromised host to its controller, at a near-constant interval with near-constant size. The heartbeat of malware. |
| Botnet | A fleet of infected machines under one controller, used for spam, scanning, or attacks. From the analyst side: many unrelated victims calling one destination. |
| Brute force | Guessing credentials by trying many passwords. Visible as dense failed-login bursts in auth logs (Module 2). |
| C2 | Command and Control: the infrastructure an intruder uses to send instructions and receive stolen data. Often the same channel carries both commands and exfiltration. |
| Case management | The discipline of recording an incident — timeline, evidence, actions, decisions — in a durable ticket others can rely on (Module 4). |
| Chain of custody | The chronological record of who held each piece of evidence and what they did with it, so its integrity can be defended later. |
| Conn log | A connection log: one row per network conversation with endpoints, ports, bytes, and duration. The analyst's daily view of the network (Module 3). |
| Containment | Actions that stop an incident from spreading without necessarily removing the attacker: isolating hosts, disabling accounts, blocking addresses. |
| Credential stuffing | Replaying username/password pairs stolen from other breaches. Looks like brute force but fails in a distinctive "most attempts wrong, a few right" pattern. |
| Cron | The Unix scheduler. Attackers abuse it for persistence; new cron entries shortly after a compromise are a classic sighting. |
| Cyber kill chain | A model describing attack stages from reconnaissance to impact. Useful for asking "which stage did we see, and could we have seen earlier ones?" |
| Detection-as-code | Managing detection rules like software: versioned, reviewed, tested against golden samples, and retired deliberately (Module 5). |
| Detection rule | The explicit condition that turns telemetry into an alert: which field, which pattern, which threshold, which severity. |
| DFIR | Digital Forensics and Incident Response — the specialty that answers the deep questions after a confirmed compromise (Module 4). |
| DLP | Data Loss Prevention: tooling that watches for sensitive data leaving the organization, often the first sensor to raise an exfiltration flag. |
| DNS | Domain Name System, the service translating names into addresses. Almost always permitted outbound, which makes it a favorite smuggling channel. |
| DNS tunneling | Encoding stolen data or commands into DNS queries (long, high-entropy subdomains; TXT volume) so they ride out on a channel nobody blocks (Module 3). |
| East-west traffic | Traffic between machines inside the network. Where lateral movement lives; needs internal telemetry to see. |
| EDR | Endpoint Detection and Response: agent-based tooling that records and can steer endpoint activity (processes, files, connections). |
| Entropy | A measure of unpredictability per character. Encoded smuggled data scores high; human naming scores low. A cheap, content-free signal (Module 3). |
| Eradication | Removing the attacker's access and artifacts after containment: closing the entry point, deleting persistence, resetting credentials. |
| Evidence | Anything that supports or refutes a claim about the incident, preserved with hashes and custody records. |
| Exfiltration | Data leaving the environment under attacker control. Often visible as send/receive asymmetry long before anyone knows what was taken. |
| False negative | Malicious activity that produced no alert. The failure mode rules decay into silently (Module 5). |
| False positive | An alert that fired on benign activity. Budgeted and tracked per rule, because noise trains analysts to skim (Module 5). |
| Five-tuple | Source IP, source port, destination IP, destination port, protocol — the key that names exactly one kind of network conversation. |
| Flow | A summary record of all packets sharing a five-tuple in a time window: who, when, how much — without the payload. |
| Golden sample | A small, permanently kept, labeled event set with a known right answer, rerun against rules on every change so decay fails loudly (Module 5). |
| Golden set | The evaluation cousin: labeled triage cases with known-correct advice, rerun against AI advisors and prompts when anything changes (Module 6). |
| Hash | A fixed-length fingerprint of a file's bytes; one changed byte changes it completely. The proof that evidence copies match originals. |
| IOC | Indicator of Compromise: an address, domain, URL, or hash associated with malicious activity. Valuable, perishable, and occasionally hallucinated by AI — verify before blocking. |
| Jitter | Deliberate random variation, especially in beacon intervals, added to defeat regularity detection. Low jitter is itself suspicious. |
| Lateral movement | An attacker traveling between internal machines after the initial foothold. Mostly east-west traffic plus new logons. |
| LLM | Large language model: a text-predicting model used for summarizing and drafting. Probabilistic, fluent, and capable of confident nonsense — hence structured output and human sign-off (Module 6). |
| Log source | The stream a detection rule expects: auth logs, Windows events, network records. Feeding a rule the wrong source is the classic silent failure. |
| LSASS | The Windows process holding authentication secrets in memory. Attackers dump its memory to steal credentials; access to it by unusual processes is a high-severity sighting. |
| MTTD | Mean Time To Detect: on average, how long between compromise and detection. Half of the speed metric a SOC is judged on. |
| MTTR | Mean Time To Respond (or Resolve): how long detection takes to turn into action. The other half. |
| NIST SP 800-61 | The US standards body's incident-handling guide, whose preparation/detection/containment/recovery/lessons lifecycle shapes most SOC processes (Module 4). |
| North-south traffic | Traffic crossing the network perimeter, in or out. The direction firewalls and edge sensors watch best. |
| PCAP | Packet capture: the full-fidelity recording of packets including payloads. Deepest network evidence, largest storage cost, shortest retention (Module 3). |
| Persistence | An attacker's mechanisms for surviving reboots and logouts: new accounts, services, scheduled tasks, startup entries. |
| Phishing | Fraudulent messages impersonating trusted parties to harvest credentials or deliver malware. The email module's home turf. |
| Privilege escalation | Gaining rights beyond those granted — the step that turns a small foothold into an admin-level problem. |
| Ransomware | Malware that encrypts data (or threatens to publish it) for payment. Its preparation — recovery inhibition, staging — is more detectable than the encryption itself. |
| Reverse shell | A session where the target machine connects *out* to the attacker and offers a shell — defeating inbound firewall expectations. |
| Severity | The ranked urgency of an alert or incident (low, medium, high, critical) that drives acknowledgment and containment clocks (Module 4). |
| Sigma | The product-neutral, community standard for describing detection rules in YAML, translatable to many SIEM query languages (Module 5). |
| SIEM | Security Information and Event Management: the platform that centralizes logs, runs detections, and presents alerts. The SOC's primary instrument panel. |
| SLA | Service level agreement: committed response times per severity tier, turning "urgent" into measurable clocks (Module 4). |
| SOC | Security Operations Center: the team (and room) that watches detections, triages alerts, and coordinates response around the clock. |
| Sysmon | A free Windows add-on that records rich process, file, network, and DNS telemetry into the event log — the endpoint sensor this book's Windows samples imitate. |
| TCP | The reliable transport protocol behind most connections; its handshake and flags are the grammar of connection evidence (Module 3). |
| Telemetry | The collected record of what systems did — logs, flows, events. The raw material every module in this book consumes. |
| Threat hunting | Hypothesis-driven searching of telemetry for attacker behavior that no rule has caught yet (Module 5). |
| Tier | Analyst levels: Tier 1 triages alerts, Tier 2 investigates, Tier 3 engineers detections and hunts. This book targets Tier 1 entry. |
| Triage | The first structured pass over an alert: validate, scope, decide. Where Modules 1–2 live. |
| TTP | Tactics, Techniques, and Procedures: the full behavioral fingerprint of an attacker, beyond any single IOC. |
| Tuning | Adjusting thresholds and allowlists so a rule catches the bad and tolerates the good. The difference between a rule and a noise generator. |
| UTC | Coordinated Universal Time, the shared reference clock. Every timestamp in an incident record is stored in UTC (Module 4). |
| Volatile data | Evidence that dies quickly — RAM contents, live connections, running processes. Captured first, or not at all (Module 4). |
| Web shell | An attacker-planted script on a web server that executes commands via HTTP requests. Looks like legitimate traffic to a page that should not exist. |
| YARA | A free pattern-matching language and tool for describing malware families by textual or binary traits — the file-side sibling of network signatures (Module 5). |
| Zeek | The open source network sensor that turns traffic into structured logs; its conn-log shape is the model for this book's network samples. |
| Zero-day | A vulnerability unknown to the vendor, with no patch available. Rarer than breaches caused by unpatched known ones — which should shape your priorities. |

## Appendix C — Lab Environment Setup

Everything in this book runs on free and open-source software on hardware you probably already own. Build it in this order, snapshot as you go, and never let lab VMs touch your real network.

### Host requirements

| Component | Minimum | Comfortable | Notes |
| --- | --- | --- | --- |
| RAM | 8 GB | 16 GB | 8 GB runs one SIEM VM plus one victim VM tightly; close everything else |
| CPU | 4 cores | 6–8 cores | Virtualization extensions enabled in firmware |
| Disk | 120 GB free | 256 GB SSD | SIEM VMs are hungry; SSD makes the difference between usable and misery |
| OS | Any | Any | Windows, macOS, or Linux all host the lab fine |

### Virtualization: VirtualBox or UTM

- On Windows/Linux, use **VirtualBox** (free, GPL) — mature, scriptable, and the snapshots section below applies directly.
- On Apple-silicon Macs, use **UTM** (free, open source) — it runs ARM64 guests, so pick ARM Ubuntu images and ARM-friendly tool versions where they differ.

Create three machines, in this order: (1) `siem-01` — Ubuntu Server, 4 GB RAM, 2 cores, 60 GB disk; (2) `win-01` — a Windows evaluation VM, 4 GB RAM, for Sysmon telemetry; (3) `victim-01` — a second Ubuntu Server you will deliberately let get "compromised" by sample scenarios. Attach all three to an internal-only virtual network.

### The Ubuntu Server SIEM VM

Download the latest Ubuntu Server ISO, install minimally (SSH enabled, no desktop), then put the SIEM on it. **Wazuh** — free and open source, GPL — is the recommended all-in-one: manager, indexer, and dashboard in one installer.

```bash
curl -sO https://packages.wazuh.com/4.x/wazuh-install.sh
sudo bash ./wazuh-install.sh -a
```

Note the generated admin credentials, log in to the dashboard on port 443, and you have a working SIEM. Point `win-01` (Sysmon, below) and `victim-01` (standard syslog) at it, and every module's scenarios become repeatable lab exercises.

**Splunk Free versus Wazuh.** Both run free at lab scale; they teach different muscles. Splunk Free gives you the industry's most-cited query language (SPL) and looks great on a resume — but the free license caps daily ingest, omits alerting, and expires its trial features. Wazuh gives you a full detection-and-response stack, out-of-the-box rules mapped to compliance frameworks, and no alerting limitations. This book's exercises work with either; if you must choose one, choose Wazuh for the lab and learn SPL queries on Splunk's free online sandbox.

### Sysmon and a baseline configuration

On `win-01`, install **Sysmon** (free, from Microsoft's Sysinternals) with a community baseline configuration — the well-known SwiftOnSecurity-style config, whose *concept* matters more than the file: enable process creation with command lines and hashes, network connections, and DNS queries, while excluding known-noisy benign actors (updates, antivirus, browser churn) through explicit include/exclude rules so the telemetry stays rich but readable.

```bash
sysmon -accepteula -i sysmonconfig-export.xml
```

Forward those events to `siem-01`. The result is exactly the telemetry shape `parseWindowsEvents` consumes — Event IDs 1 (process), 3 (network), 11 (file), 22 (DNS) — which makes Module 5's rule exercises real.

### The sample-data bundle

This book's repository ships deterministic, fully synthetic samples under `app/samples/` — all timestamps on 2026-03-14, private RFC1918 addresses, example-style domains, no real-party data. Each file feeds one module: `brutus-auth.log` (SSH brute force, Modules 2 and 4), `webshell-portscan.jsonl` (internal scan and shell, Modules 3–4), `unit42-sysmon.jsonl` (Sysmon process tree, Module 5), `phishing-netflix.eml` (email triage, Module 2), and `telly-exfil.jsonl` (backup-server beacon and exfil, Module 3). Run the kit's CLI against any of them:

```bash
node dist/cli.js triage --input samples/brutus-auth.log --format auth --report report.md
node dist/cli.js triage --input samples/telly-exfil.jsonl --format network --json
node dist/cli.js email --input samples/phishing-netflix.eml
node dist/cli.js ioc --input samples/webshell-portscan.jsonl
```

### Network isolation checklist

Work through this before the first VM ever boots:

1. All lab VMs attach to an **internal-only** virtual network; the host's physical NIC is not bridged to them.
2. Internet access for VMs, when a tool needs it, goes through a temporary NAT setting you switch off afterward — never leave it on.
3. Shared folders between host and VMs are disabled by default; enable temporarily, copy one file, disable again.
4. No real credentials exist anywhere in the lab; every password is lab-fake and labeled as such.
5. Sample data stays inside the lab VMs; you export *findings* (notes, screenshots), never raw copies, to your host.
6. The host's VPN is never configured to route the lab network.
7. Any VM that ran deliberately malicious sample material gets rolled back to a clean snapshot at session end, never reused live.
8. Label every VM in its hostname (`lab-`, `victim-`) so a forgotten window can never be mistaken for production.

### Snapshot hygiene

Snapshots are the lab's time machine, and they reward discipline:

1. Snapshot before every risky change, with a dated, purposeful name: `clean-base-2026-03`, `post-sysmon-2026-03-14`.
2. Keep exactly three permanent snapshots per VM: pristine install, SIEM/agent installed, and exercises-ready. Delete intermediate rot weekly — long snapshot chains slow every disk operation.
3. Never snapshot a "compromised" state over a clean one; chain confusion is how labs quietly die.
4. Export a full appliance (OVA) of `siem-01` monthly; a reinstall from scratch teaches you things, but not monthly.
5. Rebuild-from-scratch once, on purpose, at least once a year — the documentation habit it forces is a career skill.

## Appendix D — Answering the Four Questions Fast

Every alert in this book is interrogated with the same four questions: **What is it? Why does it matter? When did it start — and is it still going? How do you respond right now?** Keep this table beside your queue; it is the whole book compressed to one page.

| Alert type | What is it? | Why does it matter? | When / still going? | How to respond now |
| --- | --- | --- | --- | --- |
| SSH/RDP brute-force burst | Credential guessing from one source (T1110.001) | Success would mean a foothold; check the lines *after* the burst | First failure timestamp; is it ongoing? | Check for success; block source; reset targeted accounts if any success |
| Success right after a burst | Compromise, until proven otherwise (T1078) | The attacker has valid credentials | The exact success line starts the clock | Declare incident (Module 4); isolate host; preserve evidence first |
| Port scan, external | Reconnaissance of your perimeter (T1046) | Usually automated noise; occasionally a pre-attack map | One burst or sustained? | Confirm noise vs targeted; block if targeted; tune threshold |
| Port scan, internal | Someone mapping inside the network (T1046) | Internal sources rarely scan legitimately — a compromised host is likely | Which host started it, when? | Identify the initiating process on that host; treat as suspected compromise |
| Web shell request pattern | Command execution on a web server (T1505.003) | Full server compromise; often follows a public-app exploit | First POST to the planted page | Isolate server; preserve; hunt the upload moment in web logs |
| Phishing report | Fraudulent message targeting a user (T1566.002) | One report usually means more recipients | Delivered-to-clicked gap matters | Pull headers, check auth results; search for the campaign across mailboxes |
| Malware process tree | User-executed or dropped binary executing children (T1059) | Persistence and C2 usually follow | Process tree start time; is it still running? | Hash binary; isolate endpoint; sweep the estate for the same hash |
| DNS tunneling | Data smuggled through DNS queries (T1071.004) | Means exfiltration or C2 through a door you cannot just close | Which host, since when? | Identify the querying process; block domain; expect malware on that host |
| C2 beacon | Compromised host checking in (T1071.001) | The channel is live; commands may already have run | Interval, start time, still beating? | Isolate host at the network edge first — cutting the beacon before the box |
| Exfil asymmetry | Bulk data sent out (T1041/T1048) | Sensitive data may already be gone | The transfer window, in UTC | Freeze the channel; identify what was readable in that window; PDPA/legal clock may start |
| New service install | Persistence or admin work (T1569.002) | Unknown binaries in writable paths are classic persistence | Event 7045 timestamp | Check binary path against inventory; unknown = raise severity, hash it |
| Ransomware prep | Recovery-inhibition and staging (T1486/T1490) | Encryption is minutes away; this is the last cheap moment | Command timestamps vs known stage times | Isolate immediately and broadly; protect backups; page IR and management |

Two reading rules make the table work under pressure. First, the "Why" column is where severity comes from — an alert type whose Why includes "success" or "compromise" skips the queue ahead of ones that say "usually noise." Second, the "When" column always ends in a question because recency changes the answer: a brute-force burst that stopped yesterday and one running right now are the same technique but different incidents. Answer the four questions in order, in writing, every time — that written habit is what Modules 4 through 6 build on.
