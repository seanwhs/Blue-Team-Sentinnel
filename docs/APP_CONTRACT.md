# sentinel-triage-kit — Public API Contract (v1, stable)

Package `app/` exports from `src/index.ts`. Books and tutorials MUST quote exactly these names/signatures.

```ts
export interface LogEvent {
  id: string;                 // stable, deterministic: "<source>-<n>" zero-padded
  ts: string;                 // ISO-8601 UTC, e.g. "2026-03-14T09:12:03.000Z"
  source: 'auth' | 'windows' | 'network' | 'email' | 'alert';
  raw: string;                // original line/entry
  fields: Record<string, string>;
}

export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface Ioc { kind: 'ip' | 'domain' | 'url' | 'hash'; value: string; context?: string; }

export interface DetectionRule {
  id: string;                 // e.g. "SSH-BRUTE-001"
  name: string;               // e.g. "SSH credential brute force"
  description: string;
  severity: Severity;
  tactic: string;             // MITRE ATT&CK tactic, e.g. "Credential Access"
  techniqueId: string;        // e.g. "T1110.001"
  field?: string;             // event field to test (default "raw")
  pattern: string;            // RegExp source string
  patternFlags?: string;      // default "i"
  threshold?: { count: number; windowSeconds: number; groupBy?: string }; // groupBy: field name
  recommendation: string;
}

export interface Finding {
  ruleId: string; name: string; description: string;
  severity: Severity; tactic: string; techniqueId: string; mitreUrl: string;
  count: number;              // matching events (after threshold logic)
  eventIds: string[];         // first 25 event ids
  exemplar: string;           // one raw excerpt
  recommendation: string;
}

export interface EmailHeaderAnalysis {
  from: string; displayName: string; returnPath: string; replyTo?: string;
  spf: 'pass' | 'fail' | 'softfail' | 'none' | 'unknown';
  dkim: 'pass' | 'fail' | 'softfail' | 'none' | 'unknown';
  dmarc: 'pass' | 'fail' | 'softfail' | 'none' | 'unknown';
  spfDomain?: string;         // domain SPF actually authenticated (may differ from display brand!)
  attachments: { filename: string; mime: string; sha256?: string }[];
  verdict: 'malicious' | 'suspicious' | 'benign';
  reasons: string[];
}

export interface TriageStats { events: number; bySource: Record<string, number>; timeRange?: { first: string; last: string }; }

export interface TriageReport {
  generatedAt: string;        // ISO-8601 UTC
  sourceLabel: string;
  stats: TriageStats;
  findings: Finding[];        // sorted critical→low, then count desc
  iocs: Ioc[];                // deduped
  narrative: string;          // markdown executive summary
}

// Parsing
export function parseAuthLog(text: string, label?: string): LogEvent[];       // syslog/ssh auth.log
export function parseWindowsEvents(text: string, label?: string): LogEvent[]; // JSON Lines (EventID, Channel, ...)
export function parseNetworkEvents(text: string, label?: string): LogEvent[]; // JSON Lines (conn-style)
export function parseEmail(raw: string): EmailHeaderAnalysis;                 // RFC-822 subset

export function extractIocs(text: string): Ioc[];
export function runDetections(events: LogEvent[], rules: DetectionRule[]): Finding[];
export function triage(events: LogEvent[], rules: DetectionRule[], sourceLabel: string): TriageReport;
export function renderMarkdownReport(report: TriageReport): string;
export function attack(techniqueId: string): { name: string; tactic: string; url: string } | undefined;
export const BUILTIN_RULES: DetectionRule[];
export function loadRules(json: string): DetectionRule[]; // validates + throws Error with reason

// AI adapter (Module 6)
export interface Advice { summary: string; priority: Severity; steps: string[]; caveats: string[]; }
export interface TriageAdvisor { name: string; advise(report: TriageReport): Promise<Advice>; }
export class HeuristicAdvisor implements TriageAdvisor { name = 'heuristic'; advise(report: TriageReport): Promise<Advice>; }
export class RemoteAdvisor implements TriageAdvisor {   // OpenAI-compatible endpoint; JSON-validated response
  constructor(config: { endpoint: string; apiKey: string; model: string; timeoutMs?: number });
  name = 'remote'; advise(report: TriageReport): Promise<Advice>;
}
```

CLI (`app/dist/cli.js`, run via `node`):
```
node dist/cli.js triage --input <file> [--format auth|windows|network] [--rules rules.json] [--report report.md] [--json]
node dist/cli.js ioc --input <file>
node dist/cli.js email --input <file.eml>
node dist/cli.js attack --tech T1110.001
```

Deterministic sample data (labeled *sample data*, synthetic): `samples/brutus-auth.log`,
`samples/webshell-portscan.jsonl`, `samples/unit42-sysmon.jsonl`, `samples/phishing-netflix.eml`,
`samples/telly-exfil.jsonl`. All timestamps 2026-03-14, private RFC1918 IPs, example.com-ish domains
(`phishexample.net`, `cdn-updates.example`), no real-party data.

Test command: `npm test` (Vitest). Build: `npm run build` (tsc + tsup → dist/), demo bundle:
`npm run build:demo` (Vite, base './' → dist-demo/).
