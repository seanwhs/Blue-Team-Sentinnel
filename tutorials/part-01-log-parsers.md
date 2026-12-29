<!-- Status: Completed 2026-03-14 | Active: part-01 | Next: part-02 -->

# Part 1 — Log Parsers: Turning Raw Lines into LogEvents

**Prerequisites:** Part 0 completed (`npm test` green) · basic regex exposure helps · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** ~40 minutes

Every investigation in this series starts the same way: a blob of text nobody can query. In this part you dissect `app/src/parse.ts` — the module that converts a Debian-style `auth.log`, Windows JSON exports, and connection records into one uniform shape. By the end you will be able to explain, character by character, why the parser never drops a line, and prove it with the kit's own tests.

## What Is a Log Parser?

A log parser is a translator: it reads a source-specific format and emits normalized events. The kit's contract for "one event" lives in `src/types.ts`:

```ts
export interface LogEvent {
  id: string;                 // stable, deterministic: "auth-001"
  ts: string;                 // ISO-8601 UTC, e.g. "2026-03-14T09:12:03.000Z"
  source: 'auth' | 'windows' | 'network' | 'email' | 'alert';
  raw: string;                // original line, unmodified
  fields: Record<string, string>;
}
```

> [!JARGON] **Syslog** — the classic Unix log format: a timestamp, a hostname, a process name (often with a process id in square brackets), a colon, then free-form text. `/var/log/auth.log` on Debian and Ubuntu is syslog-style.

## Why Normalization Before Detection?

Because detection rules should not care where data came from. `SSH-BRUTE-001` (which you will meet in Part 3) tests for the text `Failed password` — that only works if every line arrived as a `LogEvent` with its `raw` text intact and its interesting bits already pulled into `fields`. Normalization is also where you keep promises: the kit promises to keep every non-empty line, even ones it does not understand, because silently dropped rows are how a 03:00 incident goes unseen.

## When Do These Parsers Earn Their Keep?

Three entry points map to three real-world feed types: `parseAuthLog` for syslog text (SSH, sudo, PAM), `parseWindowsEvents` for JSON-lines exports of Windows Event Log and Sysmon, and `parseNetworkEvents` for connection-style JSON-lines (Zeek `conn.log` exports or hand-rolled flow records).

> [!JARGON] **JSON Lines (JSONL)** — a text file where each line is one independent JSON object. It is the lingua franca of modern telemetry exports because it streams well and never needs a full-file parse.

## How Does Parsing Work in the Kit?

One shared skeleton: split the text into lines, skip blanks, assign each surviving line a stable id, then either match it against the format's grammar or mark it `other`/`parse_error` and keep it anyway. You will build it in five moves.

## Step 1 — Pin the Event Contract and the Helpers

### The Target

Write the foundations of `src/parse.ts`: the zero-padded event id generator and the syslog timestamp converter.

### The Concept

Two small promises make everything downstream trustworthy. First, ids are deterministic — `auth-007` is always the seventh non-empty line, so a finding can cite evidence that anyone can re-locate. Second, syslog timestamps carry **no year**, so the kit pins a deterministic one instead of guessing "current year" and producing results that change with the calendar.

> [!JARGON] **ISO 8601** — the international timestamp standard, e.g. `2026-03-14T09:00:07.000Z`. The trailing `Z` means UTC. Sorting ISO strings alphabetically sorts them chronologically — a free gift for report writers.

### The Implementation

```ts
/**
 * Blue Team Sentinel — sentinel-triage-kit
 * SPDX-License-Identifier: MIT
 * Parsers: syslog/ssh auth logs, JSON-lines (Windows/conn style), email headers.
 */

import type { LogEvent, EventSource } from './types.js';

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12
};

const BASE_YEAR = 2026; // syslog timestamps carry no year; kit pins a deterministic year.

/** Zero-pad an ordinal into a stable event id: auth-007. */
function eventId(source: EventSource, n: number): string {
  return `${source}-${String(n).padStart(3, '0')}`;
}

/** Build an ISO-8601 UTC timestamp from syslog parts; unknown times fall back to epoch sentinel. */
function isoFromSyslog(mon: string, day: string, time: string): string {
  const monthNum = MONTHS[mon.slice(0, 3).toLowerCase()];
  if (!monthNum) return '1970-01-01T00:00:00.000Z';
  const [hh = '00', mm = '00', ss = '00'] = time.split(':');
  const dayNum = String(Number(day)).padStart(2, '0');
  return `${BASE_YEAR}-${String(monthNum).padStart(2, '0')}-${dayNum}T${hh.padStart(2, '0')}:${mm.padStart(2, '0')}:${ss.padStart(2, '0')}.000Z`;
}
```

Note the honest failure mode: an unrecognizable month returns the epoch sentinel `1970-01-01T00:00:00.000Z` instead of crashing — and `triage.ts` later refuses to build a time range out of sentinel values.

### The Verification

The suite asserts the id sequence on the real brute-force sample:

```bash
npx vitest run -t "stable id sequence"
```

```log
 ✓ tests/pipeline.test.ts > parseAuthLog > parses every non-empty line into a stable id sequence

 Test Files  1 passed (1)
      Tests  1 passed | 29 skipped (30)
```

The test loads `samples/brutus-auth.log`, checks `auth[0]?.id` is `auth-001`, `auth[1]?.id` is `auth-002`, and that the file yields more than 20 events. Filtered runs show the rest as skipped — that is Vitest's `-t` doing its job.

## Step 2 — parseAuthLog and the Regex Anatomy

### The Target

Parse every syslog line into a `LogEvent` with month, day, host, process, pid, and message fields.

### The Concept

One regular expression does the structural split. Syslog lines are so regular that a single anchored pattern captures all seven parts; everything after the first colon stays untouched in `raw` and lands in `fields.message`.

> [!JARGON] **Regex (regular expression)** — a pattern language for matching text. Anchors matter: `^` pins the match to the start of the line, `$` to the end, so a mid-line lookalike cannot fool the parser.

### The Implementation

```ts
/**
 * Parse a syslog-style authentication log (Debian/Ubuntu `/var/log/auth.log`).
 * Non-auth lines are kept with source "auth" and event "other" so nothing is
 * silently dropped — dropping rows is how midnight incidents get missed.
 */
export function parseAuthLog(text: string, label = 'auth.log'): LogEvent[] {
  const events: LogEvent[] = [];
  let n = 0;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    n += 1;
    const m = /^([A-Z][a-z]{2})\s+(\d{1,2})\s+(\d{2}:\d{2}:\d{2})\s+(\S+)\s+([\w./-]+)(?:\[(\d+)\])?:\s*(.*)$/.exec(line);
    const fields: Record<string, string> = {};
    if (m) {
      const [, mon, day, time, host, proc, pid, msg] = m;
      fields.month = mon ?? '';
      fields.day = day ?? '';
      fields.host = host ?? '';
      fields.process = proc ?? '';
      if (pid) fields.pid = pid;
      fields.message = msg ?? '';
      classifyAuthMessage(proc ?? '', msg ?? '', fields);
    } else {
      fields.event = 'other';
      fields.message = line.trim();
    }
    const ts = m ? isoFromSyslog(m[1] ?? '', m[2] ?? '', m[3] ?? '') : '1970-01-01T00:00:00.000Z';
    events.push({ id: eventId('auth', n), ts, source: 'auth', raw: line, fields });
  }
  void label;
  return events;
}
```

The capture groups, left to right:

| Group | Pattern | Example from `brutus-auth.log` |
| --- | --- | --- |
| 1 | `([A-Z][a-z]{2})` | month abbreviation `Mar` |
| 2 | `(\d{1,2})` | day `14` |
| 3 | `(\d{2}:\d{2}:\d{2})` | time `09:00:07` |
| 4 | `(\S+)` | host `sentinel-web-01` |
| 5 | `([\w./-]+)` | process `sshd` (paths like `/usr/sbin/sshd` also fit) |
| 6 | `(?:\[(\d+)\])?` | optional pid `2000` |
| 7 | `(.*)` | the free-form message |

`\s+` between day and the rest quietly absorbs the space-padded single-digit days real syslog files produce (`Mar  7`). The `sudo` lines have no `[pid]`, and the optional group handles that without a second pattern.

### The Verification

```bash
npx vitest run -t "extracts ISO-8601 UTC timestamps"
```

```log
 ✓ tests/pipeline.test.ts > parseAuthLog > extracts ISO-8601 UTC timestamps pinned to 2026-03-14

 Test Files  1 passed (1)
      Tests  1 passed | 29 skipped (30)
```

The first line of the sample, `Mar 14 09:00:07 sentinel-web-01 sshd[2000]: Failed password …`, must come out with `ts` matching `/^2026-03-14T09:/` — the pinned year plus the untouched clock time.

## Step 3 — classifyAuthMessage: The Event Vocabulary

### The Target

Give each auth line a small semantic tag — `failed_password`, `accepted_password`, `sudo_command` — plus extracted user, ip, and port.

### The Concept

Downstream rules want to say "count events where `event` equals `failed_password`", not "count lines containing this exact sentence". So the parser maps prose into a tiny vocabulary. The kit's set: `failed_password`, `accepted_password`, `accepted_publickey`, `invalid_user`, `session_opened`, `connection_closed`, `sudo_command`, and the catch-all `other`.

> [!JARGON] **SSH brute force** — an attacker hammering a login service with password guesses. On the wire it looks like a burst of `Failed password` lines, often for `invalid user` names that do not exist on the box.

### The Implementation

```ts
/** Classify an auth line into a small event vocabulary, using process + message. */
function classifyAuthMessage(proc: string, msg: string, fields: Record<string, string>): void {
  let matched = 'other';
  let user = '';
  let ip = '';
  let port = '';

  let m = /Failed password for (?:invalid user\s+)?(\S+) from (\d+\.\d+\.\d+\.\d+) port (\d+)/.exec(msg);
  if (m) {
    matched = 'failed_password';
    user = m[1] ?? '';
    ip = m[2] ?? '';
    port = m[3] ?? '';
  } else if ((m = /Accepted password for (?:invalid user\s+)?(\S+) from (\d+\.\d+\.\d+\.\d+) port (\d+)/.exec(msg))) {
    matched = 'accepted_password';
    user = m[1] ?? '';
    ip = m[2] ?? '';
    port = m[3] ?? '';
  } else if ((m = /Accepted publickey for (\S+) from (\d+\.\d+\.\d+\.\d+) port (\d+)/.exec(msg))) {
    matched = 'accepted_publickey';
    user = m[1] ?? '';
    ip = m[2] ?? '';
    port = m[3] ?? '';
  } else if ((m = /Invalid user (\S+) from (\d+\.\d+\.\d+\.\d+)/.exec(msg))) {
    matched = 'invalid_user';
    user = m[1] ?? '';
    ip = m[2] ?? '';
  } else if ((m = /session opened for user (\S+)/.exec(msg))) {
    matched = 'session_opened';
    user = m[1] ?? '';
  } else if (/Connection (closed|reset)/.test(msg)) {
    matched = 'connection_closed';
  } else if (proc === 'sudo' || /^sudo:/.test(msg)) {
    matched = 'sudo_command';
    m = /USER=root ; COMMAND=(.*)$/.exec(msg);
    if (m) fields.command = m[1] ?? '';
  }

  fields.event = matched;
  if (user) fields.user = user;
  if (ip) fields.ip = ip;
  if (port) fields.port = port;
}
```

Two honest edges worth noticing now, because Part 5 leans on them. The `session_opened` branch captures with `\S+`, so the PAM line in the sample yields `user` = `deploy(uid=1001)` — the uid ride-along is not stripped. And the eight `systemd-logind` lines (`New session 100 of user deploy.`) match nothing in the vocabulary, so they land as `other` — kept, counted, but not interpreted.

### The Verification

Run the whole `parseAuthLog` block, including classification:

```bash
npx vitest run -t "parseAuthLog"
```

```log
 ✓ tests/pipeline.test.ts > parseAuthLog > parses every non-empty line into a stable id sequence
 ✓ tests/pipeline.test.ts > parseAuthLog > extracts ISO-8601 UTC timestamps pinned to 2026-03-14
 ✓ tests/pipeline.test.ts > parseAuthLog > classifies failed passwords with user, ip, port fields
 ✓ tests/pipeline.test.ts > parseAuthLog > records the accepted-password compromise event
 ✓ tests/pipeline.test.ts > parseAuthLog > keeps sudo and session lines (never drops rows silently)

 Test Files  1 passed (1)
      Tests  5 passed | 25 skipped (30)
```

The classification test pins hard numbers from the real sample: at least 20 `failed_password` events, the first one with `ip` `65.2.161.68` and `port` `44210`; exactly one `accepted_password` event, for user `deploy` from that same IP; and at least one `sudo_command` and one `session_opened`.

## Step 4 — JSON Lines and the Windows EventData Flatten

### The Target

Write the shared JSON-lines reader and `parseWindowsEvents`, including the EventData flattening trick.

### The Concept

Windows and network telemetry arrive as JSONL, so the kit has one tolerant reader used by both parsers. It never throws on a bad line: the line survives with `fields.parse_error = 'invalid-json'`. Windows events carry a nested `EventData` object whose keys are CamelCase (`CommandLine`, `TargetObject`), so the parser flattens them into snake_case field names — one consistent naming style for every rule to target.

> [!JARGON] **Sysmon** — a FOSS Windows system monitor (part of Sysinternals) that records process creations, network connections, registry writes, and more as rich event records. Event ID 1 is process creation; 13 is registry set; 7045 in the System channel is a new service.

### The Implementation

```ts
interface JsonLine {
  [key: string]: unknown;
}

/** Shared JSON-lines reader: tolerates blank lines, reports (never drops) malformed rows. */
function parseJsonLines(text: string, source: EventSource, fieldMap: (obj: JsonLine) => Record<string, string>): LogEvent[] {
  const events: LogEvent[] = [];
  let n = 0;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    n += 1;
    const fields: Record<string, string> = {};
    let ts = '1970-01-01T00:00:00.000Z';
    try {
      const obj = JSON.parse(line) as JsonLine;
      if (typeof obj['ts'] === 'string') ts = obj['ts'];
      else if (typeof obj['TimeCreated'] === 'string') ts = obj['TimeCreated'] as string;
      Object.assign(fields, fieldMap(obj));
    } catch {
      fields.parse_error = 'invalid-json';
    }
    events.push({ id: eventId(source, n), ts, source, raw: line, fields });
  }
  return events;
}

/**
 * Parse Windows event JSON lines (Event Viewer export / Sysmon JSON).
 * Recognized fields: EventID, TimeCreated, Channel, Computer plus every
 * EventData entry flattened to snake_case.
 */
export function parseWindowsEvents(text: string, label = 'windows.jsonl'): LogEvent[] {
  return parseJsonLines(text, 'windows', (obj) => {
    const fields: Record<string, string> = {};
    fields.event_id = String(obj['EventID'] ?? obj['EventId'] ?? obj['event_id'] ?? '');
    fields.channel = String(obj['Channel'] ?? '');
    fields.computer = String(obj['Computer'] ?? '');
    fields.provider = String(obj['Provider'] ?? '');
    const ed = obj['EventData'];
    if (ed && typeof ed === 'object') {
      for (const [k, v] of Object.entries(ed as Record<string, unknown>)) {
        const key = k.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/\s+/g, '_').toLowerCase();
        fields[key] = String(v);
      }
    }
    return fields;
  });
}
```

The flattening line does all the work: `CommandLine` becomes `command_line`, `DestinationIp` becomes `destination_ip`, `TargetObject` becomes `target_object`, `Hashes` becomes `hashes`. A rule that wants new-service events can simply test `event_id` against `^7045$`.

### The Verification

```bash
npx vitest run -t "flattens Sysmon"
```

```log
 ✓ tests/pipeline.test.ts > parseWindowsEvents / parseNetworkEvents > flattens Sysmon EventData into snake_case fields

 Test Files  1 passed (1)
      Tests  1 passed | 29 skipped (30)
```

Against `samples/unit42-sysmon.jsonl` the test pins: exactly 6 events, `events[0].fields.event_id` is `'1'`, `events[0].fields.image` contains `uvnc_helper.exe`, and `events[3].fields.target_object` contains `Run` — that fourth event is the registry Run-key persistence write.

## Step 5 — parseNetworkEvents

### The Target

Parse connection records with sensible defaults, and prove malformed rows are reported rather than dropped.

### The Concept

Connection telemetry is tabular: source, destination, ports, byte counts. The parser mirrors the Zeek `conn`-style schema and fills missing numeric fields with `'0'` and missing event type with `'conn'`, so rules never read `undefined`.

> [!JARGON] **Zeek conn.log** — the classic open-source network monitor's connection record: endpoints, ports, protocol, byte volumes, duration. Many honeypots and lab exercises export this shape.

### The Implementation

```ts
/**
 * Parse connection-style network JSON lines (Zeek conn.log exports or
 * hand-rolled flow records): ts, uid, src, sport, dst, dport, proto,
 * bytes_out, bytes_in, duration.
 */
export function parseNetworkEvents(text: string, label = 'network.jsonl'): LogEvent[] {
  return parseJsonLines(text, 'network', (obj) => {
    const fields: Record<string, string> = {};
    fields.uid = String(obj['uid'] ?? '');
    fields.src = String(obj['src'] ?? '');
    fields.sport = String(obj['sport'] ?? '');
    fields.dst = String(obj['dst'] ?? '');
    fields.dport = String(obj['dport'] ?? '');
    fields.proto = String(obj['proto'] ?? 'tcp');
    fields.bytes_out = String(obj['bytes_out'] ?? '0');
    fields.bytes_in = String(obj['bytes_in'] ?? '0');
    fields.duration = String(obj['duration'] ?? '0');
    fields.event = String(obj['event'] ?? 'conn');
    return fields;
  });
}
```

### The Verification

```bash
npx vitest run -t "parses conn-style rows"
```

```log
 ✓ tests/pipeline.test.ts > parseWindowsEvents / parseNetworkEvents > parses conn-style rows and marks malformed JSON instead of dropping it

 Test Files  1 passed (1)
      Tests  1 passed | 29 skipped (30)
```

The test appends `{ broken json` to `samples/webshell-portscan.jsonl` and asserts the broken row survives with `fields.parse_error === 'invalid-json'`, while a healthy row with `dport` `'445'` carries `src` `10.251.96.4`.

> [!PITFALL] **Pitfall Trap — The Year Trap.** Syslog has no year, and this parser pins 2026. If you feed it an authentic 2024 log, every timestamp will silently say 2026. For the training samples that is a feature (determinism); in real casework, record the true year in your case notes.

> [!KEY] **Key Concept — Never Drop a Line.** Unknown auth lines become `event: 'other'`; broken JSON becomes `parse_error: 'invalid-json'`. The parser's first duty is completeness; understanding can come later.

:::deep-dive
Why keep `raw` when `fields` already has the good parts? Because rules and humans disagree about what is interesting. The threshold engine matches on `raw` by default (`field` defaults to `'raw'` in `DetectionRule`), the IOC extractor scans `raw`, and the report prints `raw` excerpts as evidence. Normalized fields are for counting; the raw line is for proving.
:::

:::simulation
Prove the vocabulary to yourself with your own eyes. The port-scan sample's last row is a reverse connection from `10.251.96.5` to `10.251.96.4` on port `4444` with `bytes_in` 14910. After this part you can already say from the code alone: that row parses with `event` `conn`, `src` `10.251.96.5`, `dport` `4444` — and nothing in `parse.ts` judges it suspicious. Judgment arrives in Part 3.
:::

## What You Built and What Is Next

You now own the ingest layer: stable ids, pinned-year ISO timestamps, an auth vocabulary that never drops a line, tolerant JSONL readers, and snake_case Windows fields. Next up: Part 2, where `src/email.ts` applies the same "keep everything, judge honestly" philosophy to email headers — and where you will meet the verdict ladder that calls the Netflix phishing sample `malicious` for three independent reasons.
