/**
 * Blue Team Sentinel — sentinel-triage-kit
 * SPDX-License-Identifier: MIT
 * Email header forensics + indicator extraction.
 */

import type { EmailHeaderAnalysis, Ioc, EmailAttachment } from './types.js';

type AuthResult = 'pass' | 'fail' | 'softfail' | 'none' | 'unknown';

function normalizeAuth(value: string | undefined): AuthResult {
  switch ((value ?? '').toLowerCase()) {
    case 'pass': return 'pass';
    case 'fail': return 'fail';
    case 'softfail': return 'softfail';
    case 'none': return 'none';
    default: return 'unknown';
  }
}

function domainOf(address: string): string {
  const m = /@([\w.-]+)>?\s*$/.exec(address.trim());
  return m?.[1]?.toLowerCase() ?? '';
}

function headerValue(headers: Map<string, string[]>, name: string): string {
  const vals = headers.get(name.toLowerCase());
  return vals?.[0] ?? '';
}

/**
 * Parse a raw RFC-822 email (headers + optional body) and score the
 * authentication signals. This is header forensics only: it never executes
 * body content, URLs, or attachments.
 */
export function parseEmail(raw: string): EmailHeaderAnalysis {
  const headers = new Map<string, string[]>();
  const lines = raw.split(/\r?\n/);
  let currentKey = '';
  for (const line of lines) {
    if (line.trim() === '') break; // headers end at first blank line
    if (/^\s/.test(line) && currentKey) {
      const arr = headers.get(currentKey) ?? [];
      arr[arr.length - 1] = `${arr[arr.length - 1] ?? ''} ${line.trim()}`;
      headers.set(currentKey, arr);
      continue;
    }
    const m = /^([\w-]+):\s*(.*)$/.exec(line);
    if (m) {
      currentKey = m[1]?.toLowerCase() ?? '';
      const arr = headers.get(currentKey) ?? [];
      arr.push(m[2] ?? '');
      headers.set(currentKey, arr);
    }
  }

  const from = headerValue(headers, 'from');
  const displayMatch = /^\s*"?(.*?)"?\s*<([^>]+)>\s*$/.exec(from);
  const displayName = (displayMatch?.[1] ?? from).trim();
  const fromAddress = (displayMatch?.[2] ?? from).trim();
  const returnPath = headerValue(headers, 'return-path').replace(/^<|>$/g, '');
  const replyTo = headerValue(headers, 'reply-to') || undefined;

  // Authentication-Results may span multiple header instances; merge them.
  const arAll = (headers.get('authentication-results') ?? []).join(' ; ');
  const spf = normalizeAuth(/spf=(\w+)/.exec(arAll)?.[1]);
  const dkim = normalizeAuth(/dkim=(\w+)/.exec(arAll)?.[1]);
  const dmarc = normalizeAuth(/dmarc=(\w+)/.exec(arAll)?.[1]);
  const spfDomain = /(?:smtp\.mailfrom|header\.from)=([\w.-]+)/i.exec(arAll)?.[1]?.toLowerCase();

  const attachments: EmailAttachment[] = [];
  // Collect attachment declarations from the top-level headers AND any MIME
  // part headers in the body — parts carry their own Content-Type/Disposition.
  for (const line of lines) {
    if (!/^(content-(type|disposition))\s*:/i.test(line)) continue;
    const ct = /name="?([^";]+)"?/i.exec(line);
    const mimeMatch = /^\s*content-type\s*:\s*([^;]+)/i.exec(line);
    if (ct) {
      attachments.push({
        filename: ct[1] ?? '',
        mime: (mimeMatch?.[1] ?? 'application/octet-stream').trim()
      });
    }
  }

  const fromDomain = domainOf(fromAddress);
  const replyToDomain = replyTo ? domainOf(replyTo) : '';
  const returnPathDomain = returnPath ? domainOf(returnPath) : '';

  const reasons: string[] = [];
  let verdict: EmailHeaderAnalysis['verdict'] = 'benign';

  const bump = (level: EmailHeaderAnalysis['verdict'], reason: string): void => {
    const rank = { benign: 0, suspicious: 1, malicious: 2 } as const;
    if (rank[level] > rank[verdict]) verdict = level;
    reasons.push(reason);
  };

  if (dmarc === 'fail') {
    bump('malicious', `DMARC failed for sending domain ${fromDomain || 'unknown'}`);
  } else if (dmarc === 'none') {
    bump('suspicious', 'DMARC policy absent (dmarc=none) — brand display names are unauthenticated');
  }
  if (spf === 'fail') {
    bump('malicious', `SPF failed (sending domain: ${spfDomain ?? (fromDomain || 'unknown')})`);
  } else if (spf === 'softfail') {
    bump('suspicious', 'SPF softfail — sender not authorized by the domain owner');
  }
  if (spf === 'pass' && spfDomain && fromDomain && spfDomain !== fromDomain) {
    bump('suspicious', `SPF passed for ${spfDomain} but the From header claims ${fromDomain} — authentication validates the wrong identity`);
  }
  if (spfDomain && /phish|fraud|pay|invoice|billing/i.test(spfDomain)) {
    bump('malicious', `Sending domain name matches phishing-vocabulary pattern: ${spfDomain}`);
  }
  if (replyToDomain && fromDomain && replyToDomain !== fromDomain) {
    bump(replyToDomain && dmarc === 'fail' ? 'malicious' : 'suspicious',
      `Reply-To domain (${replyToDomain}) differs from From domain (${fromDomain}) — replies are diverted off-brand`);
  }
  for (const a of attachments) {
    if (/application\/(octet-stream|x-dosexec|javascript|zip)/i.test(a.mime) || /\.(exe|js|vbs|ps1|bat|cmd|scr|hta|jar)$/i.test(a.filename)) {
      bump('malicious', `Attachment "${a.filename}" (${a.mime}) is executable or disguised as octet-stream`);
    }
  }
  if (verdict === 'benign') {
    reasons.push('No authentication failures, domain mismatches, or executable attachments detected in headers');
  }

  return {
    from: fromAddress || from,
    displayName,
    returnPath,
    replyTo,
    spf, dkim, dmarc,
    spfDomain,
    attachments,
    verdict,
    reasons
  };
}

const IPV4 = /\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/g;
const DOMAIN = /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}\b/gi;
const URL = /\bhttps?:\/\/[^\s"'<>)]+/gi;
const HASH = /\b[a-f0-9]{64}\b|\b[a-f0-9]{40}\b|\b[a-f0-9]{32}\b/gi;

function isPrivateIp(ip: string): boolean {
  const [a = 0, b = 0] = ip.split('.').map(Number);
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
    a === 127 || (a === 169 && b === 254) || a === 0 || a === 100 && b >= 64 && b <= 127;
}

/** Extract deduplicated indicators (IPs, domains, URLs, hashes) from any text. */
export function extractIocs(text: string): Ioc[] {
  const out: Ioc[] = [];
  const seen = new Set<string>();
  const push = (kind: Ioc['kind'], value: string, context?: string): void => {
    const key = `${kind}:${value.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ kind, value, context });
  };

  for (const url of text.match(URL) ?? []) push('url', url);
  for (const ip of text.match(IPV4) ?? []) {
    push('ip', ip, isPrivateIp(ip) ? 'private RFC1918/loopback' : undefined);
  }
  for (const hash of text.match(HASH) ?? []) push('hash', hash.toLowerCase());
  for (const rawDomain of text.match(DOMAIN) ?? []) {
    const d = rawDomain.toLowerCase();
    // Skip bare TLD fragments, IPv4 literals already handled, and file extensions.
    if (/^\d+\.\d+\.\d+\.\d+$/.test(d)) continue;
    push('domain', d);
  }
  return out;
}
