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
