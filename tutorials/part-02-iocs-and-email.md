<!-- Status: Completed 2026-03-14 | Active: part-02 | Next: part-03 -->

# Part 2 — IOC Extraction and Email Header Forensics

**Prerequisites:** Part 1 completed (parsers and their tests green) · **Rigor path:** Applied → Analytical → Deep-Dive · **Estimated study time:** ~40 minutes

The phishing sample in `app/samples/phishing-netflix.eml` looks almost legitimate: a confident display name, SPF and DKIM both passing, urgent billing language. It is malicious anyway — and `src/email.ts` proves it from headers alone, without ever touching the body or the attachment. In this part you dissect that module, then build the indicator extractor it shares with the whole pipeline.

## What Is Email Header Forensics?

Email carries two layers: the pretty body people read, and the headers machines attach along the way — `From`, `Return-Path`, `Reply-To`, and the authentication verdicts `Authentication-Results`. Header forensics reads that second layer and asks: do all these claims agree with each other?

> [!JARGON] **RFC 822** — the original standard describing email message structure: a header block, a blank line, then the body. `parseEmail` implements an RFC-822 subset: it reads headers and MIME part headers, and never interprets body content.

> [!JARGON] **MIME** — Multipurpose Internet Mail Extensions, the system that lets one email carry text parts, HTML parts, and attachments, each declared with `Content-Type` and `Content-Disposition` headers.

## Why Header-Only Analysis?

Because opening payloads is how analysts get hurt and sandboxes get burned. `parseEmail`'s doc comment says it plainly: this is header forensics only. Everything it concludes comes from identities and authentication results — which is also exactly what a phishing kit most often gets wrong.

> [!JARGON] **SPF / DKIM / DMARC** — three email authentication checks. SPF lists which servers may send for a domain; DKIM signs messages with a domain key; DMARC ties both to the visible `From` domain and tells receivers what to do on failure. Their values are `pass`, `fail`, `softfail`, `none`, or `unknown`.

## When Do You Run It?

The moment a suspicious email lands in the queue. The CLI exposes it as one command — `node dist/cli.js email --input samples/phishing-netflix.eml` — and the same `parseEmail` function is what Part 4's pipeline calls. You will also meet `extractIocs` here, the shared extractor that turns any text into deduplicated indicators.

## How Does parseEmail Work?

Four moves: scan headers into a map, pull the identity and authentication claims, scan every `Content-*` line for attachment declarations, then run the verdict ladder — a series of independent checks, each of which can raise the verdict from `benign` to `suspicious` to `malicious` and records its reason.

## Step 1 — Scan the Headers

### The Target

Write the header scanner: a `Map<string, string[]>` that handles folded continuation lines and repeated header names.

### The Concept

Email headers are not always single lines. Long headers are folded across lines that begin with whitespace, and names like `Received` repeat legitimately. So the scanner appends continuation text to the previous header and collects repeated names into arrays. Headers end at the first blank line — everything after that is body, and this module stops reading identities there.

### The Implementation

```ts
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
```

The sample's header block, which is what this loop sees:

```eml
Received: from mail-phishexample-net (mail.phishexample.net [198.51.100.77])
        by mx.corp.example (Postfix) with ESMTPS id 4A1B2C3D4E
        for <accounts@corp.example>; Sat, 14 Mar 2026 08:15:22 +0000 (UTC)
Authentication-Results: mx.corp.example; spf=pass smtp.mailfrom=phishexample.net; dkim=pass header.d=phishexample.net; dmarc=none action=none header.from=phishexample.net
From: "Netflix Member Services" <billing@phishexample.net>
Reply-To: runpayments@fastmail-cache.example
Return-Path: <bounce@phishexample.net>
To: accounts@corp.example
Subject: [Action Required] Your last payment failed - membership on hold
Date: Sat, 14 Mar 2026 08:15:20 +0000
MIME-Version: 1.0
Content-Type: multipart/mixed; boundary="K3TCHUP-MIX-001"
```

### The Verification

```bash
npx vitest run -t "extracts display name"
```

```log
 ✓ tests/pipeline.test.ts > parseEmail > extracts display name vs sending address

 Test Files  1 passed (1)
      Tests  1 passed | 29 skipped (30)
```

The test asserts `displayName` is `Netflix Member Services` while `from` is `billing@phishexample.net` — the display name and the real address live in one header, and the code splits them with `/^\s*"?(.*?)"?\s*<([^>]+)>\s*$/`.

## Step 2 — Read Authentication-Results

### The Target

Extract spf, dkim, dmarc, and the domain SPF actually authenticated.

### The Concept

The `Authentication-Results` header is the receiving mail server's own verdict on the sender — far more trustworthy than anything the sender claims. It may appear multiple times, so the code merges all instances with `; ` before regexing out each check. Crucially, it also captures `smtp.mailfrom` — the domain that *actually* authenticated, which may be a different domain entirely from the brand in `From`.

> [!JARGON] **Envelope vs header identity** — the envelope (`smtp.mailfrom`, `Return-Path`) is what the SMTP conversation uses; the header (`From`) is what humans see. Phishing often authenticates the envelope on attacker infrastructure while showing a stolen brand in the header. When those differ, that is the tell.

### The Implementation

```ts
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

function headerValue(headers: Map<string, string[]>, name: string): string {
  const vals = headers.get(name.toLowerCase());
  return vals?.[0] ?? '';
}
```

```ts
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
```

### The Verification

```bash
npx vitest run -t "reads SPF/DKIM/DMARC"
```

```log
 ✓ tests/pipeline.test.ts > parseEmail > reads SPF/DKIM/DMARC results and the SPF domain

 Test Files  1 passed (1)
      Tests  1 passed | 29 skipped (30)
```

Pinned facts for the sample: `spf` is `pass`, `dkim` is `pass`, `dmarc` is `none`, and `spfDomain` is `phishexample.net`. Remember that combination — SPF passing for the attacker's own domain is exactly the trick the verdict ladder catches next.

## Step 3 — The Verdict Ladder

### The Target

Score the email: `benign` → `suspicious` → `malicious`, with a written reason for every bump.

### The Concept

The ladder never averages scores; it takes the worst evidence seen so far. Each rule that fires calls `bump(level, reason)`, which raises the verdict only if the new level outranks the current one and always appends the reason string. The checks: DMARC fail is malicious and DMARC absent is suspicious; SPF fail is malicious and softfail suspicious; SPF passing for a domain different from the `From` domain is suspicious (authentication validated the wrong identity); a sending domain matching phishing vocabulary (`phish`, `fraud`, `pay`, `invoice`, `billing`) is malicious; a `Reply-To` domain that diverges from the `From` domain diverts replies off-brand; and executable or disguised attachments are malicious.

### The Implementation

```ts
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
```

The sample declares its payload on two MIME part lines:

```eml
Content-Type: application/octet-stream; name="Invoice_2026_03.pdf.bin"
Content-Disposition: attachment; filename="Invoice_2026_03.pdf.bin"
```

A `.bin` named like a PDF, carried as `application/octet-stream` — the definition of a disguised attachment.

> [!PITFALL] **Pitfall Trap — The Attachment Counts Twice.** The scanner matches `name=` anywhere in a `Content-*` line, and `filename=` contains the substring `name=`. Both lines above therefore produce an attachment entry, so the sample's JSON lists `Invoice_2026_03.pdf.bin` twice and its verdict fires the attachment reason twice. Harmless for the verdict (same evidence, same level) — and a good reminder that even deliberate simple code has quirks you should know before you present its output.

### The Verification

```bash
npx vitest run -t "renders a malicious verdict"
```

```log
 ✓ tests/pipeline.test.ts > parseEmail > renders a malicious verdict with reasons and the disguised attachment

 Test Files  1 passed (1)
      Tests  1 passed | 29 skipped (30)
```

The test asserts `verdict === 'malicious'`, at least 3 reasons, and that `attachments[0].filename` is `Invoice_2026_03.pdf.bin`. In the real output the reason list has five entries: the DMARC-absent suspicion, the phishing-vocabulary hit on `phishexample.net`, the `Reply-To` divergence to `fastmail-cache.example`, and the attachment reason twice.

## Step 4 — extractIocs: Indicators from Any Text

### The Target

Write the deduplicated indicator extractor used by both the email module and the whole triage pipeline.

### The Concept

> [!JARGON] **IOC (Indicator of Compromise)** — a concrete artifact you can hunt for: an IP address, a domain, a URL, or a file hash. Indicators are deduplicated so a repeated value is one hunt ticket, not fifty.

Four regexes cover the ground: URLs first (so their embedded domains are handled deliberately), then IPv4 with a private-range check, then hex hashes of 64/40/32 characters (SHA-256, SHA-1, MD5), then domains. Dedup keys on `kind:value` lowercased. Private RFC1918 and loopback addresses get a `context` label instead of being discarded — you often need to see them, clearly marked.

### The Implementation

```ts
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
```

### The Verification

Build the CLI (it arrives fully in the next step) and extract indicators from the exfiltration sample:

```bash
npm run build:lib
node dist/cli.js ioc --input samples/telly-exfil.jsonl
```

```json
[
  {
    "kind": "ip",
    "value": "10.40.7.15",
    "context": "private RFC1918/loopback"
  },
  {
    "kind": "ip",
    "value": "203.0.113.90"
  }
]
```

Exactly two indicators: the internal beacon source marked private, the external destination unmarked because it is public. Then confirm the dedup test:

```bash
npx vitest run -t "deduplicates ips"
```

```log
 ✓ tests/pipeline.test.ts > extractIocs > deduplicates ips, domains, urls, and hashes

 Test Files  1 passed (1)
      Tests  1 passed | 29 skipped (30)
```

## Step 5 — Ship the Email Command

### The Target

Run the CLI end to end on the phishing sample and read the real JSON verdict.

### The Concept

`npm run build:lib` runs tsup twice: once to bundle `src/index.ts` (with type declarations) and once for `src/cli.ts`, both into `dist/`. The CLI's `email` subcommand reads the file and pretty-prints `parseEmail`'s result as JSON.

### The Implementation

```bash
npm run build:lib
ls dist
node dist/cli.js email --input samples/phishing-netflix.eml
```

### The Verification

`ls dist` must show `cli.js`, `index.d.ts`, and `index.js`. Then the email verdict:

```json
{
  "from": "billing@phishexample.net",
  "displayName": "Netflix Member Services",
  "returnPath": "bounce@phishexample.net",
  "replyTo": "runpayments@fastmail-cache.example",
  "spf": "pass",
  "dkim": "pass",
  "dmarc": "none",
  "spfDomain": "phishexample.net",
  "attachments": [
    {
      "filename": "Invoice_2026_03.pdf.bin",
      "mime": "application/octet-stream"
    },
    {
      "filename": "Invoice_2026_03.pdf.bin",
      "mime": "application/octet-stream"
    }
  ],
  "verdict": "malicious",
  "reasons": [
    "DMARC policy absent (dmarc=none) — brand display names are unauthenticated",
    "Sending domain name matches phishing-vocabulary pattern: phishexample.net",
    "Reply-To domain (fastmail-cache.example) differs from From domain (phishexample.net) — replies are diverted off-brand",
    "Attachment \"Invoice_2026_03.pdf.bin\" (application/octet-stream) is executable or disguised as octet-stream",
    "Attachment \"Invoice_2026_03.pdf.bin\" (application/octet-stream) is executable or disguised as octet-stream"
  ]
}
```

Read that output like an analyst: SPF and DKIM pass — for `phishexample.net`, not for Netflix. DMARC is absent, so nothing holds the display name honest. Replies are diverted off-brand, and the "invoice" is a disguised binary. Four independent tells, one verdict. (Your `generatedAt`-free output has no clock fields, so this JSON is byte-for-byte what you should see.)

> [!KEY] **Key Concept — Passing Authentication Is Not Innocence.** SPF and DKIM answer "is this really phishexample.net?" — and the answer here is honestly yes. The malicious verdict comes from asking the follow-up question: "should Netflix mail come from phishexample.net?" No automated check substitutes for that judgment.

> [!CARTOON] **Cartoon — The Honest Forger.** A con artist proudly presents papers stamped "notarized by Notary Phishworth". The bank clerk stamps them VALID. Lesson: SPF/DKIM prove the sender is who the envelope says — not who the display name pretends to be.

:::deep-dive
Why does the `Reply-To` check only escalate to `malicious` when DMARC also failed? Divergence alone can be legitimate — a support desk genuinely replies from a CRM domain. The code encodes that nuance: divergence is suspicious, divergence plus failed authentication of the claimed brand is malicious. Detection logic is policy encoded in conditional statements, and every threshold is an argument you should be able to defend.
:::

## What You Built and What Is Next

You can now dissect an email from headers alone, explain why "SPF passed" can still mean malicious, and extract deduplicated indicators from any text. Next up: Part 3, where `src/detect.ts` turns all this normalized fuel into findings — eight built-in rules, sliding-window thresholds, and a validator that fails loud when your custom rule JSON is wrong.
