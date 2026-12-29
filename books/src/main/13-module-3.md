# Module 3: Network Traffic Analysis

**Prerequisites:** Modules 1–2 (SOC basics and alert triage with `sentinel-triage-kit`) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 3–4 hours

It is 07:40 on a Monday morning. Your data loss prevention console (DLP — software that watches for sensitive information leaving the organization) has raised a flag, and the flag is odd: the backup server `bkp-02` sent 287 MB to `10.22.9.200`, a host it has never spoken to before. That is strange, because `bkp-02` is a *quiet* machine. Its whole job is to receive backup jobs from other servers, hold them, and send back the occasional status message. It is not supposed to push hundreds of megabytes anywhere.

You do your first-round checks and everything looks clean. Antivirus on `bkp-02` reports no detections. Patching is current. The server team shrugs: "It's just a backup box, nothing interesting runs on it." The host-based logs show nothing unusual either. You now face the classic analyst fork in the road: either this really is nothing, or something on that box is hiding from the tools that live on the box.

This is the moment you reach for network traffic analysis. Traffic on the wire cannot be edited by a compromised machine after the fact. If data really left `bkp-02`, the network saw it happen. In this module you will learn what network telemetry actually is, why analysts call it ground truth, when it answers questions that logs cannot, and how to hunt in it with connection logs and a few small, honest scripts — including a full walkthrough against the kit's `samples/telly-exfil.jsonl` sample export.

## What Is Network Traffic Analysis?

Network traffic analysis is the practice of reading records of what traveled across a network — who talked to whom, when, how much, and how often — and judging that behavior against what is normal. Before you can analyze anything, you need a vocabulary for the three forms the evidence takes: packets, flows, and full captures.

A **packet** is one envelope of data on the wire. A single web page load can be hundreds of packets. Each packet carries headers (addressing and control information) plus a small chunk of payload. Tools that record packets produce a **PCAP** (packet capture — a file that stores individual packets exactly as they crossed a sensor, byte for byte).

Reading packets one by one is slow and, for most triage questions, unnecessary. So sensors usually summarize packets into **flows**, and this is where most of your daily work will happen.

> [!JARGON] **flow** — a summary record of all packets sharing the same conversation key: same endpoints, same ports, same protocol, contiguous in time. A flow says "these two hosts talked on this port from time A to time B and moved this many bytes," without storing the bytes themselves.

> [!JARGON] **five-tuple** — the conversation key a flow is built from: source IP, source port, destination IP, destination port, and protocol. Name any five-tuple and you have named exactly one kind of conversation on the network.

> [!JARGON] **PCAP** — a packet capture file: the raw, full-fidelity recording of packets as they crossed the wire, including payload bytes. It is the most complete — and the largest — form of network evidence.

The kit's network format, and the one this module teaches you to read, is a **conn-style log**: one JSON line per connection, in the spirit of the connection logs produced by Zeek-class sensors. Think of it as the flow summary in a form a script can chew on.

![Figure 3.1 — From wire to decision: a sensor captures packets, summarizes them into connection records, normalization turns them into structured events, detection rules and hunting scripts judge them, and triage produces a report. (Illustrative.)](figures/fig-3-1-pcap-pipeline.png)

### Packets, flows, and captures: what each one is for

Each form of evidence answers a different depth of question:

| Evidence form | Size per hour (typical) | Answers questions like | Misses |
| --- | --- | --- | --- |
| Flow / conn log | kilobytes | Who talked to whom, when, how often, how much | Payload contents, exact handshake details |
| Full PCAP | gigabytes | What exactly was said, which credentials were typed, what file was sent | Nothing — but it must have been captured at the time |
| Single packets | (the raw material) | Forensic detail on one specific exchange | Context — you need the whole conversation around them |

The practical takeaway: flows are your daily bread, PCAP is the deep read you request when a specific conversation needs its contents examined. If your organization does not retain PCAP, that conversation's contents are gone forever — which is why sensor placement and retention policy are worth caring about even as a junior analyst.

### TCP flags: the handshake as evidence

Most internal traffic uses TCP, and every TCP packet carries control **flags** — single-bit signals describing the state of the conversation. You only need six to be dangerous:

| Flag | Meaning in plain words | Why an analyst cares |
| --- | --- | --- |
| SYN | "Let's start a connection" | A flood of SYNs to many ports is a port scan |
| ACK | "I acknowledge your data" | SYN *without* completing the handshake is scan behavior |
| FIN | "I'm done sending, politely" | Fin-less dead connections hint at dropped or filtered traffic |
| RST | "No — go away" (abrupt refusal) | Many RSTs back at a scanner reveal closed ports; silent drops reveal firewalls |
| PSH | "Push this to the app now" | Rarely diagnostic alone |
| URG | "This data is urgent" | Rarely seen; noteworthy when it appears oddly |

A normal connection is a polite dance: SYN, SYN-ACK, ACK, data both ways, FIN. A **SYN scan** (a common reconnaissance technique) sends SYNs to many ports but never completes the dance — the scanner just listens for SYN-ACK (port open) or RST (port closed) and moves on. That asymmetry — thousands of starts, almost no real conversations — is one of the loudest things you can spot in flow data without reading any payload at all.

### DNS: the door that is always open

One more protocol matters disproportionately: DNS (Domain Name System — the service that turns names like `cdn-updates.example` into IP addresses). Firewalls almost always permit outbound DNS, because blocking it breaks everything. Attackers know this, and DNS queries have room to smuggle data: a query for `q7x2p9m4k1vz8r3t5n2w.cdn-updates.example` carries a chunk of information *inside the name being looked up*. We will return to how you spot this in the How section.

Two tools deserve a formal introduction before we go further.

> [!TOOLBOX] **Wireshark** — the standard interactive packet explorer, free and open source (GPL). Point it at a PCAP file or a live interface; filter, follow TCP streams, export objects. For reading a handful of conversations by hand, nothing beats it.

> [!TOOLBOX] **Zeek** — an open source network sensor (BSD license) that turns live traffic or PCAP into structured, queryable logs — connections, DNS, HTTP, files. Its `conn.log` is the reason "conn-style log" is a household phrase in SOC work. The kit's `parseNetworkEvents` reads a JSONL cousin of that format.

## Why Network Telemetry Is Ground Truth

Endpoints lie, in three specific ways. First, malware can disable or evade host defenses: kill the agent, suppress the log, sleep while you are looking. Second, host logs only exist if something was configured to record them — a container, an appliance, or a misconfigured service may simply produce nothing. Third, an attacker with administrator rights can edit local logs outright. A flow record, by contrast, is produced by a sensor *outside* the machine. To un-send a packet is not a thing. To un-see it at the sensor is also not a thing, once it is recorded.

> [!KEY] **Key Concept — The wire does not take sides.** Host telemetry tells you what the machine *claims* happened. Network telemetry records what actually crossed the wire. When the two disagree, start from the network side and work backward — it is the version of events the attacker had the least ability to rewrite.

This is why the DLP flag from our scene-setter is worth taking seriously even though "the endpoints look clean." The flag is a network-side claim about bytes that moved. Your job is to interrogate it: did the bytes really move, when, how often, and to whom?

Two honest caveats keep this claim humble:

1. **Encryption hides content, not behavior.** Most modern traffic is TLS-encrypted (TLS — Transport Layer Security, the protocol behind the padlock), so you usually cannot read what was said. But encryption cannot hide the *shape* of a conversation: who, when, how often, how much, and how regularly. Shape is exactly where beacons and scans give themselves away.
2. **Network evidence is perishable.** If nobody captured packets, payload-level questions ("what file left?") may be unanswerable. Flows and conn logs usually survive longer, but retention windows vary. Ask what your sensor keeps, and for how long, in week one on the job.

> [!PITFALL] **Pitfall Trap — "It's encrypted, so we can't do network analysis."** You cannot read the letter, but you can weigh the envelope, count the envelopes, and time the mail deliveries. Beaconing, scanning, bulk transfer, and DNS tunneling are all *behavioral* patterns that survive encryption. Analysts who believe the first caveat excuse them from network work miss the majority of what flow analysis exists to catch.

## When to Reach for the Wire

Logs answer "what happened on this machine." Network telemetry answers questions that logs structurally cannot. Reach for it in these situations:

1. **Did data actually leave?** Endpoint telemetries can suggest exfiltration; a conn log proves bytes moved and shows you exactly how many.
2. **Who else is involved?** One infected host is a finding. The same destination IP contacted by five hosts is a campaign. Only network data gives you that sweep in one query.
3. **Is this still happening right now?** A live beacon is a live compromise indicator; flow data updates in near real time.
4. **How far did the attacker get inside?** After an initial foothold, attackers move between internal machines. That movement shows up as new internal-to-internal conversations — and this is where direction matters.

> [!JARGON] **east-west vs north-south** — north-south traffic crosses your perimeter (client to internet, internet to your servers); east-west traffic moves *between* machines inside your network (server to server, laptop to laptop). Attackers inside the perimeter generate almost no north-south noise — their movement is east-west, which is why internal flow telemetry matters so much for spotting lateral movement.

5. **What was the exact timing?** Reconstructing an incident timeline often hinges on seconds: when the login succeeded versus when the outbound connection began. Connection logs carry precise timestamps.

Conversely, do not reach for the wire when a cheaper source answers the question. "Did this user exist?" is a directory query, not a PCAP question. Network analysis is powerful and relatively expensive; aim it at questions only it can answer.

## How to Hunt in Connection Data

Now we get practical. Everything below runs against `samples/telly-exfil.jsonl`, the kit's deterministic, synthetic sample export (labeled *sample data*: private RFC1918 addresses, timestamps on 2026-03-14, nothing that touches a real network). The story it encodes is the one from our scene-setter: a quiet backup server that started behaving like a staging host for an intruder.

### Reading a conn-style record

Here is a short excerpt in the same shape as the shipped file (a teaching excerpt — run the kit yourself for the authoritative lines):

```json
{"ts": "2026-03-14T00:06:12.000Z", "src": "10.22.7.41", "dst": "10.22.9.200", "port": 8443, "bytes": 96, "duration": 0.2}
{"ts": "2026-03-14T00:07:12.000Z", "src": "10.22.7.41", "dst": "10.22.9.200", "port": 8443, "bytes": 96, "duration": 0.2}
{"ts": "2026-03-14T00:08:13.000Z", "src": "10.22.7.41", "dst": "10.22.9.200", "port": 8443, "bytes": 96, "duration": 0.2}
{"ts": "2026-03-14T00:10:02.000Z", "src": "10.22.7.41", "dst": "10.22.7.9", "port": 445, "bytes": 1204, "duration": 0.06}
{"ts": "2026-03-14T02:31:40.000Z", "src": "10.22.7.41", "dst": "10.22.9.200", "port": 8443, "bytes": 287321344, "duration": 812.0}
```

Read each line as one completed connection. `ts` is the connection start, in UTC (always UTC — more on that in Module 4). `src` and `dst` are the initiator and receiver. `port` is the destination port. `bytes` is the payload volume, and `duration` is how long the conversation lasted, in seconds. The parser (`parseNetworkEvents`) wraps each line into a kit `LogEvent`: a stable id like `network-0001`, the ISO timestamp, `source: 'network'`, the original raw line, and a `fields` record carrying `src`, `dst`, `port`, `bytes`, and `duration` for scripting.

Train your eye on four things, in this order:

1. **Who talks to whom** — new pairs of (src, dst) are candidates for attention.
2. **Ports** — the service being used frames the story (445 is file sharing; 8443 is often a management or alternate HTTPS service).
3. **Rhythm** — timestamps one minute apart, repeating, are a mechanical pulse. Humans are not that punctual.
4. **Volume** — 96 bytes is a whisper. 287,321,344 bytes in one connection is a shout.

### Port-scan detection: one source, many doors

The classic first hunt: did any single source touch an implausible number of distinct destination ports in a short window? A pattern like that is reconnaissance — someone mapping the network before choosing a target. The kit's rule engine catches regex-shaped patterns; "many distinct ports" is a counting pattern, so we compute it directly and then let `triage` handle the regex-shaped rest.

```ts
import { parseNetworkEvents, BUILTIN_RULES, triage } from 'sentinel-triage-kit';
import { readFileSync } from 'node:fs';

// 1. Parse the conn-style export into kit LogEvent objects
const text = readFileSync('samples/telly-exfil.jsonl', 'utf-8');
const events = parseNetworkEvents(text, 'bkp-02 segment — conn export');

// 2. Port-scan hunt: distinct destination ports per source, per 2-minute window
const WINDOW_MS = 120_000;
const DISTINCT_PORT_LIMIT = 20;

const touches = new Map<string, { ts: number; port: number }[]>();
for (const ev of events) {
  const src = ev.fields['src'] ?? '';
  const port = Number(ev.fields['port'] ?? '0');
  const ts = Date.parse(ev.ts);
  if (src === '' || Number.isNaN(port) || port <= 0) continue;
  if (!touches.has(src)) touches.set(src, []);
  touches.get(src)!.push({ ts, port });
}

for (const [src, list] of touches) {
  list.sort((a, b) => a.ts - b.ts);
  let left = 0;
  for (let right = 0; right < list.length; right++) {
    while (list[right].ts - list[left].ts > WINDOW_MS) left++;
    const ports = new Set(list.slice(left, right + 1).map((t) => t.port));
    if (ports.size >= DISTINCT_PORT_LIMIT) {
      console.log(
        `PORT SCAN — ${src} touched ${ports.size} distinct ports within ${WINDOW_MS / 1000}s`,
      );
      break; // one verdict per source is enough at triage depth
    }
  }
}

// 3. The kit's rule engine for everything a regex can express
const report = triage(events, BUILTIN_RULES, 'bkp-02 segment — network triage');
for (const f of report.findings) {
  console.log(`[${f.severity}] ${f.name} — ${f.count} event(s), technique ${f.techniqueId}`);
}
console.log('---');
console.log(report.narrative);
```

The scanning loop is a **sliding window**: for each source, walk its connections in time order, keep only the ones inside the last 120 seconds, count the distinct ports, and fire when the count crosses 20. Two knobs to remember: widen the window and you catch slower scans but risk tying together unrelated traffic; lower the port limit and you catch quieter scans but trip over chatty legitimate software. There is no universally correct setting — there is only a setting that fits your network's baseline (more on baselines below).

![Figure 3.2 — A port-scan timeline rebuilt from *sample data*: one source IP touching more than 20 distinct destination ports in 90 seconds, each bar a distinct port, the gap after it the moment the scanner chose its target. (Illustrative rendering of sample data.)](figures/fig-3-2-portscan-timeline.png)

### DNS tunneling: smuggling through the phone book

Recall from the What section: DNS names have room to carry data, and DNS is nearly always allowed out. Tunneling works like this: the malware encodes a chunk of data into a subdomain — say the first slice of a stolen file, base32-encoded — and asks the resolver for `tmgmvymfzmuqgk2bnrsw2ylfon2gc3tfoqqts4y.cdn-updates.example`. The attacker's authoritative name server receives the query, decodes the label, reassembles slices across many queries, and answers. Responses can smuggle data back out too, most famously via **TXT records** (DNS record type designed for arbitrary text notes).

Heuristics that catch this, roughly in order of usefulness:

1. **Long subdomain labels.** Human names are short (`www`, `api`, `mail`). Encoded payloads are long — treat any single label over about 30 characters as suspicious and over about 60 as a crisis.
2. **High-entropy labels.** Encoded data looks random: lots of character variety, no dictionary words. (See the deep-dive below for a plain-words version of entropy.)
3. **TXT record volume.** Normal businesses use TXT for email anti-spoofing records, queried rarely. A host generating hundreds of TXT queries to one domain is either broken or tunneling.
4. **Query volume to one domain, from one host.** Ten thousand queries for unique subdomains of `cdn-updates.example` in an hour is not a lookup pattern; it is a conveyor belt.
5. **A domain nobody has heard of** resolving almost exclusively from one internal host.

No single heuristic is proof. Two or three firing together on the same (host, domain) pair is a hunt-me-now signal.

:::deep-dive
**Entropy in plain words.** Entropy measures how unpredictable a string is, per character. `backup-job-monday` uses a small alphabet with strong patterns — low entropy. `tmgmvymfzmuqgk2bnrsw2ylfon2gc3tfoqqts4y` uses a wide alphabet with almost no repeated structure — high entropy. A common rough threshold: base32-ish encoded labels tend to sit above 4 bits per character of Shannon entropy, while ordinary hostnames sit well below 3. You do not need to compute this by hand: most log tools have an entropy function, and even a crude proxy — "does this label contain no vowel runs and no repeated bigrams?" — filters most noise. Compute entropy on the *label* (the part before the registrable domain), not the whole name, or you will just measure the domain everyone shares.
:::

### Beaconing: machines keep appointments

Attackers want their malware to check in with command-and-control (C2 — the infrastructure an intruder uses to send commands and receive stolen data) at a steady cadence: every 60 seconds, say, with a small "still alive" payload. A connection that small would vanish into the noise of one-off traffic — except for two features that are almost impossible for legitimate software to fake convincingly: *regularity* and *uniformity*.

> [!JARGON] **beacon** — a small, periodic check-in connection from a compromised host to its controller, typically at a near-constant interval with a near-constant payload size. The malware equivalent of a heartbeat monitor: quiet, steady, and very hard to disguise.

> [!KEY] **Key Concept — Hunt the shape, not the content.** A beacon hides its payload behind encryption but cannot hide its shape: interval regularity plus payload uniformity plus persistence over time. Those three together, over a single src→dst pair, are the highest-value pattern in flow analysis — and none of them require you to read a single byte of the conversation.

```ts
import { parseNetworkEvents } from 'sentinel-triage-kit';
import { readFileSync } from 'node:fs';

const events = parseNetworkEvents(readFileSync('samples/telly-exfil.jsonl', 'utf-8'), 'bkp-02 segment');

// ---- Beacon hunt: regular rhythm + small, near-constant payloads ----
type Hit = { ts: number; bytes: number };
const conversations = new Map<string, Hit[]>();
for (const ev of events) {
  const key = `${ev.fields['src']} -> ${ev.fields['dst']}:${ev.fields['port']}`;
  if (!conversations.has(key)) conversations.set(key, []);
  conversations
    .get(key)!
    .push({ ts: Date.parse(ev.ts), bytes: Number(ev.fields['bytes'] ?? '0') });
}

for (const [key, hits] of conversations) {
  if (hits.length < 5) continue; // fewer than 5 connections is not yet a rhythm
  hits.sort((a, b) => a.ts - b.ts);
  const gaps: number[] = [];
  for (let i = 1; i < hits.length; i++) gaps.push((hits[i].ts - hits[i - 1].ts) / 1000);
  const mean = gaps.reduce((sum, g) => sum + g, 0) / gaps.length;
  const jitter = Math.max(...gaps) - Math.min(...gaps);
  const bytes = hits.map((h) => h.bytes);
  const sizeSpread = Math.max(...bytes) - Math.min(...bytes);
  const regular = jitter / mean < 0.15; // intervals barely vary
  const uniform = sizeSpread < 512;     // payloads nearly identical
  if (mean >= 10 && mean <= 300 && regular && uniform) {
    console.log(
      `BEACON? ${key} — ~${mean.toFixed(0)}s apart (jitter ${jitter.toFixed(1)}s), ` +
        `${bytes[0]}B payloads (spread ${sizeSpread}B)`,
    );
  }
}

// ---- Exfiltration ratio: who sends far more than they receive? ----
const sent = new Map<string, number>();
const received = new Map<string, number>();
for (const ev of events) {
  const b = Number(ev.fields['bytes'] ?? '0');
  sent.set(ev.fields['src'], (sent.get(ev.fields['src']) ?? 0) + b);
  received.set(ev.fields['dst'], (received.get(ev.fields['dst']) ?? 0) + b);
}
for (const [host, out] of sent) {
  const got = received.get(host) ?? 0;
  const ratio = got > 0 ? out / got : out;
  if (ratio >= 10 && out > 1_000_000) {
    console.log(
      `ASYMMETRY — ${host} sent ${out} bytes vs ${got} received (ratio ${ratio.toFixed(1)}x)`,
    );
  }
}
```

Two thresholds in that script deserve a word. **Jitter ratio below 0.15** means the gaps between connections vary by less than 15 percent of their mean — real malware does add random jitter to its intervals precisely to defeat this test, so treat "perfectly regular" as a strong signal and "regular with modest jitter" as a suspicious one. **The 10:1 send/receive ratio** is a back-of-envelope exfiltration screen, not a law: a backup server is *supposed* to be receive-heavy, so `bkp-02` sending 287 MB against a few megabytes received is a screaming anomaly for that host's role — while a backup *client* pushing its nightly archive to `bkp-02` would show the same ratio and be perfectly healthy. Role context turns a ratio into a verdict.

### Fingerprinting clients when encryption hides everything

Even fully encrypted, a conversation leaks small details of *how* it was built: which TLS extensions are offered, in what order, with which cipher preferences. Different client software produces different patterns.

> [!JARGON] **JA3-style fingerprinting** — hashing the parameters a client offers when starting an encrypted connection (TLS version, cipher suites, extensions) into a short fingerprint that identifies the client software family. Plain words: you cannot read the letter, but the way the envelope is addressed can tell you which mail client licked the stamp.

A server that has spoken only browser fingerprints for a year, suddenly talking with a fingerprint known to belong to a scripting tool, is worth a look. Fingerprints are not proof — they change with library versions — but they are another cheap, content-independent signal to stack on top of shape-based ones.

### Baselines: knowing what "normal" means here

Every judgment above — scan, beacon, asymmetry — is a comparison against *normal for this network*. Building that baseline is a first-week task with a first-year payoff.

> [!PITFALL] **Pitfall Trap — Baselining a week that included a backup job.** A team once measured "normal" traffic for five days, and the measurement window happened to include month-end. On the 31st, every server pushed archives to the backup host, so giant internal transfers scored as *normal*, and the real exfiltration two weeks later looked exactly like the baseline. Measure a full business cycle (ideally two to four weeks including month-end and patch windows), and annotate every scheduled job in the baseline document. If you cannot explain a baseline spike with a named, scheduled activity, do not write it off as normal.

> [!CARTOON] **Cartoon — The Backup Job Ate My Baseline.** An analyst proudly presents a traffic chart labeled "normal" while a giant vacuum cleaner marked "month-end backup" has already swallowed half the graph. Lesson: a baseline built on the wrong week does not just miss the intruder — it certifies the intruder's traffic as ordinary.
>
> ![Cartoon — The Backup Job Ate My Baseline.](figures/cartoon-3-baseline-noise.png)

## Five Misconceptions About Network Evidence

1. **"Full PCAP everywhere is always better."** It is better evidence and a worse default: storage costs explode, and privacy/legal exposure grows with every byte of retained payload. Flow-first, PCAP-on-demand is the mature posture.
2. **"The port tells me the protocol."** Port 8443 does not guarantee HTTPS; attackers pick ports because sensors trust them. Treat ports as hints, verified against handshake behavior when it matters.
3. **"One beacon means one compromised host."** Beacons often precede lateral movement. When you find one, immediately sweep the same destination across *all* sources.
4. **"Absence of alerts means absence of activity."** Rules catch patterns someone thought to write. The whole point of this module's scripts is that a 60-second question you ask yourself beats a rule nobody wrote.
5. **"DNS is boring."** DNS is the most reliably permitted, most under-monitored channel in most environments. It is where a lot of clever hiding happens.

## Your Practice Path

This module pairs with the kit's network samples and a home sensor. A reasonable progression:

1. Run the two scripts in this module against `samples/telly-exfil.jsonl` and explain each finding in a written note, as if briefing a colleague.
2. Load the same file into Wireshark-style tooling via a PCAP you generate in the lab (Appendix C builds one) and match flow records to individual packets until the relationship feels concrete.
3. Raise and lower `DISTINCT_PORT_LIMIT` and the beacon thresholds; document what each change catches and misses.
4. Hunt one full week of your lab's own conn logs for beaconing, knowing the answer is "probably nothing" — the skill being built is the disciplined empty hunt.

:::simulation
**Goal:** hunt a beaconing pattern in `samples/telly-exfil.jsonl` and write it up like a real triage note.

1. Run the kit's CLI over the sample first, so you have the rule-engine view before scripting:

```bash
node dist/cli.js triage --input samples/telly-exfil.jsonl --format network --json > telly-findings.json
node dist/cli.js ioc --input samples/telly-exfil.jsonl
```

2. Save the beacon-hunt script from this module as `scripts/beacon-hunt.ts` (outside any downloaded-data directory) and run it with your TypeScript runner of choice against the sample.
3. In the output, identify the src→dst pair that fires. Ask the four questions: what is it (a repeating 96-byte connection from `bkp-02` to `10.22.9.200:8443`)? why does it matter (the destination is a host `bkp-02` has no business relationship with)? when (from shortly after midnight, then a 287 MB single connection at 02:31)? how to respond (isolate the pair at the firewall, then hand to Module 4's IR process)?
4. Write a five-line triage note in this shape: *finding, evidence (two conn log lines), ATT&CK technique you would map it to, confidence, recommended next step.*
5. Stretch exercise: modify the script to also print the hour-by-hour byte totals for `bkp-02`, and confirm the send/receive asymmetry spikes exactly when the beaconing stops — the classic rhythm of "talk quietly, then take the goods."
:::
