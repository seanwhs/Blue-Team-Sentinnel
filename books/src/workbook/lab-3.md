# Lab 3 — Scans, Beacons, and a 46-Megabyte Goodbye

**Prerequisites:** Labs 0–2 complete (`phish-forensics` badge) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** 75–90 minutes

## Lab 3.1 Overview

**Objective.** Read network flow data the way a SOC analyst does: detect a port scan by counting distinct ports per source, prove data exfiltration by comparing outbound bytes to inbound bytes with arithmetic you did yourself, and hunt beaconing by measuring the gaps between connections. Two files, two stories, one attacker team.

**Badge line.** Requires the `phish-forensics` badge. Earns the `network-hound` badge.

**Estimated time.** 75–90 minutes — comfortably split into a scan session and an exfil session.

> [!JARGON] **Conn log** — a per-connection record: who talked to whom, on which port, with how many bytes each way. Tools like Zeek produce them; our kit's `parseNetworkEvents` reads the same shape as JSON Lines.

> [!JARGON] **Beaconing** — a compromised host phoning home on a metronome: repeated connections to the same destination at near-constant intervals. Humans are irregular; scripts are not. Regularity is the tell.

> [!JARGON] **Exfiltration** — unauthorized copying of data out of the network. The signature is asymmetry: a host that normally sips bandwidth suddenly sends tens of megabytes while receiving almost nothing.

The files are *sample data*: `samples/webshell-portscan.jsonl` (53 synthetic connection records from the lab network, including a 46-port internal sweep, a webshell conversation, and a reverse-shell callback) and `samples/telly-exfil.jsonl` (14 synthetic records from backup server `10.44.7.2`, including a Telnet foothold, ten 30-second beacons, and one enormous HTTP GET). All timestamps are 2026-03-14.

![Figure W3.1 — Port-scan timeline.](figures/fig-3-2-portscan-timeline.png)

## Environment

- **Environment A (portal sandbox):** Workbench, both files preloaded.
- **Environment B (local):** from `app/`, `npx tsx lab3.ts` per task. CLI: `node dist/cli.js triage --input samples/webshell-portscan.jsonl --format network --json` gives a quick cross-check.
- **Environment C (home lab):** as B; Wireshark opens the stretch goal where you recreate a scan in packets.

Set up your evidence folder, then read each file's first two lines with `head -2` before any code. Notice the field names — `src_ip`, `dst_ip`, `dst_port`, `proto`, `bytes_in`, `bytes_out` — because Tasks 2–4 do arithmetic with exactly those.

## Tasks

### Task 1 — Load both files into events

```ts
import { readFileSync } from 'node:fs';
import { parseNetworkEvents } from './src/index';

const web = parseNetworkEvents(readFileSync('samples/webshell-portscan.jsonl', 'utf8'), 'lab-net-01');
const exfil = parseNetworkEvents(readFileSync('samples/telly-exfil.jsonl', 'utf8'), 'lab-net-02');

console.log('webshell file:', web.length, 'events');
console.log('telly file:', exfil.length, 'events');
console.log('web first/last:', web[0].ts, web[web.length - 1].ts);
console.log('telly first/last:', exfil[0].ts, exfil[exfil.length - 1].ts);
```

Expected: 53 and 14 events. Note that ids are per-file (`network-001` in each) — always cite ids together with the file, like `telly: network-014`. Capture the console output.

### Task 2 — Detect the port scan by counting, not guessing

```ts
import { readFileSync } from 'node:fs';
import { parseNetworkEvents } from './src/index';

const web = parseNetworkEvents(readFileSync('samples/webshell-portscan.jsonl', 'utf8'), 'lab-net-01');

const bySrc = new Map<string, LogSummary>();
interface LogSummary { events: number; ports: Set<string>; peers: Set<string>; }

for (const e of web) {
  const s = e.fields.src_ip;
  if (!bySrc.has(s)) bySrc.set(s, { events: 0, ports: new Set(), peers: new Set() });
  const rec = bySrc.get(s)!;
  rec.events += 1;
  rec.ports.add(e.fields.dst_port);
  rec.peers.add(e.fields.dst_ip);
}

for (const [src, rec] of bySrc) {
  console.log(`${src}: ${rec.events} events, ${rec.ports.size} unique dst ports, ${rec.peers.size} peer(s)`);
}
```

Expected: `10.251.96.4: 52 events, 46 unique dst ports, 1 peer` and `10.251.96.5: 1 event, 1 unique dst port, 1 peer`. Forty-six distinct ports from one source to one peer in minutes is not browsing — it is **scanning**. Capture the output into `evidence/lab3-scan-notes.md` and add: the scan's first and last timestamps (from the matching events' `ts`), the scan rate (probes per second), and which destination ports actually answered (their events show nonzero `bytes_in`).

### Task 3 — Put the scan on a timeline

```ts
import { readFileSync } from 'node:fs';
import { parseNetworkEvents } from './src/index';

const web = parseNetworkEvents(readFileSync('samples/webshell-portscan.jsonl', 'utf8'), 'lab-net-01');
const scan = web.filter(e => e.fields.src_ip === '10.251.96.4' && e.ts < '2026-03-14T09:46:00.000Z');
const first = scan[0];
const last = scan[scan.length - 1];
const seconds = (new Date(last.ts).getTime() - new Date(first.ts).getTime()) / 1000;
console.log('scan window:', first.ts, '->', last.ts, '=', seconds, 'seconds');
console.log('probes:', scan.length, 'rate:', (scan.length / seconds).toFixed(2), 'probes/second');
```

Expected: 09:41:02 to 09:45:47, 285 seconds, 46 probes, about 0.16 probes/second. Compare Figure W3.1: a dense cluster, then a quieter burst of web requests, then the callback. In your scan notes, write the three-sentence story this timeline tells: sweep, exploit, callback.

### Task 4 — Compute the exfil asymmetry by hand

This task is arithmetic you own. Sum `bytes_out` and `bytes_in` for every event *sent by the backup server* in the telly file:

```ts
import { readFileSync } from 'node:fs';
import { parseNetworkEvents } from './src/index';

const exfil = parseNetworkEvents(readFileSync('samples/telly-exfil.jsonl', 'utf8'), 'lab-net-02');
const serverFlows = exfil.filter(e => e.fields.src_ip === '10.44.7.2');

let out = 0;
let inb = 0;
for (const e of serverFlows) {
  out += Number(e.fields.bytes_out);
  inb += Number(e.fields.bytes_in);
}
console.log('flows:', serverFlows.length);
console.log('bytes_out total:', out);
console.log('bytes_in total:', inb);
console.log('asymmetry ratio:', (out / inb).toFixed(0), ': 1');
```

Expected: 12 flows, `bytes_out` 48,397,616, `bytes_in` 3,328, ratio about 14,537 : 1. Convert the outbound total to mebibytes (`out / 1048576`) — about 46.15 MiB. Then identify the single event carrying almost all of it (its `bytes_out` dwarfs every other flow) and record its id, timestamp, and the HTTP request string in its raw line. Capture all console output verbatim into `evidence/lab3-asymmetry.txt`.

> [!KEY] **Key Concept — Asymmetry is the alarm.** A backup server might legitimately push large files — that is why the *ratio* matters more than the volume. Receiving 3 KB while sending 46 MiB in the same minutes is a one-way conversation, and one-way conversations to one unfamiliar IP are how quiet exfil shows up in conn data.

### Task 5 — Hunt the beacons

Filter the telly file to the command-and-control port and measure the gaps:

```ts
import { readFileSync } from 'node:fs';
import { parseNetworkEvents } from './src/index';

const exfil = parseNetworkEvents(readFileSync('samples/telly-exfil.jsonl', 'utf8'), 'lab-net-02');
const c2 = exfil
  .filter(e => e.fields.src_ip === '10.44.7.2' && e.fields.dst_port === '4422')
  .sort((a, b) => a.ts.localeCompare(b.ts));

const deltas: number[] = [];
for (let i = 1; i < c2.length; i++) {
  deltas.push((new Date(c2[i].ts).getTime() - new Date(c2[i - 1].ts).getTime()) / 1000);
}
console.log('c2 events:', c2.length);
console.log('deltas (s):', deltas);
```

Expected: 11 events, deltas `[298, 30, 30, 30, 30, 30, 30, 30, 30, 30]`. In `evidence/lab3-beacon-deltas.txt`, answer two questions: what does the single 298-second outlier represent (look at the flow's byte counts versus the beacons'), and why does *nine identical* 30-second intervals point to a script rather than a human? Save your answers.

### Task 6 — Verdict and indicator list

Write `evidence/lab3-timeline.md`: one paragraph per file — who attacked whom, over which ports, when, with what volume — followed by an indicator list copied exactly from your outputs (attacker IPs, the C2 IP, the exfil filename from the request string, the callback port). End with the one recommendation you would hand IT: what single change would have made both stories hard to execute?

## Evidence Checklist

- [ ] Task 1 console output (53 and 14 events, both time ranges)
- [ ] `evidence/lab3-scan-notes.md` — per-source counts, 46 unique ports, timestamps, rate, responding ports
- [ ] Task 3 console output (285 seconds, 0.16 probes/second)
- [ ] `evidence/lab3-asymmetry.txt` — flows 12, bytes_out 48,397,616, bytes_in 3,328, ratio, plus the single exfil event's id/ts/request
- [ ] `evidence/lab3-beacon-deltas.txt` — the deltas array and your outlier + regularity answers
- [ ] `evidence/lab3-timeline.md` — verdict paragraphs and exact indicator strings

## Pitfall Trap

> [!PITFALL] **Pitfall Trap — The Averaged Beacon.** A student computed one number — the *average* interval across all eleven C2 events — got about 60.7 seconds, and wrote "intervals are irregular, no beaconing." The average hid the story it existed to reveal: one 298-second gap (the initial callback session, clearly different in byte volume) plus nine exact 30-second repeats. Averaging irregular data manufactures regular-looking nonsense. The discipline is: *look at the distribution before you summarize it* — print every delta, sort them, and let the identical run of 30s values present itself. The student's second error was including the two inbound Telnet flows in the exfil asymmetry sum, which mixed the attacker's outbound bytes into the server's totals and muddied the ratio. The lab's filter (`src_ip === '10.44.7.2'`) exists precisely to keep the server's side of the conversation clean. When a summary stat surprises you, print the raw list it was built from.

## Stretch Goals

- :::deep-dive
  Re-run the beacon hunt with a jittered variant: copy `telly-exfil.jsonl` to `telly-jitter.jsonl` (never edit the original), nudge five beacon timestamps by ±3 seconds, and rerun. Your deltas become 27–33 — still obviously beaconing, but now write down what threshold (max deviation from median) you would use to flag it automatically.
  :::
- Add a third aggregation to Task 2: unique `dst_ip` per source across *both* files combined. Which source talks to the most peers, and does that change your scan verdict?
- :::simulation
  Environment C: from a second VM, run a real scan (`nmap -sT --top-ports 50 <your-victim>`) while capturing in Wireshark, then compare your capture's probe rate and port spread with the 46-in-285-seconds profile from the sample. Note in your evidence why the sample's slower rate would be *harder* to catch by eye.
  :::

## Rubric

| Criterion | Beginning | Proficient | Exemplary |
|---|---|---|---|
| Technical accuracy | Ratios or deltas miscomputed (averaged beacons, mixed flows) | All numbers correct: 46 ports/285s, 48,397,616 vs 3,328, deltas array | Converts to MiB, identifies the 10:49:54 exfil event by id, explains zero-jitter regularity |
| Method discipline | Aggregated without filtering, results muddied | Filters by `src_ip` first, then computes; captures every output | Same, plus cross-checked one result against the CLI `--json` run |
| Communication | Verdicts without numbers | Timeline paragraphs carry exact counts and timestamps | Story reads shift-handover ready; indicators copy-paste clean |
| Judgment and safety | Calls the backup server "hacked, wipe it" | Distinguishes scan story from exfil story, separate recommendations | Adds the "what control prevents this" recommendation with tradeoff noted |
