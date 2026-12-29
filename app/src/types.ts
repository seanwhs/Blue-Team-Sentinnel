/**
 * Blue Team Sentinel — sentinel-triage-kit
 * SPDX-License-Identifier: MIT
 * Core domain types shared across the toolkit.
 */

export type Severity = 'low' | 'medium' | 'high' | 'critical';

export type EventSource = 'auth' | 'windows' | 'network' | 'email' | 'alert';

/** A normalized telemetry event produced by one of the parsers. */
export interface LogEvent {
  /** Stable, deterministic id: `<source>-<zero-padded ordinal>`. */
  id: string;
  /** ISO-8601 UTC timestamp, e.g. "2026-03-14T09:12:03.000Z". */
  ts: string;
  source: EventSource;
  /** The original line/entry, unmodified. */
  raw: string;
  /** Flattened fields extracted from the raw entry (all values stringified). */
  fields: Record<string, string>;
}

export interface Ioc {
  kind: 'ip' | 'domain' | 'url' | 'hash';
  value: string;
  /** Where the indicator was seen, e.g. the rule or header that surfaced it. */
  context?: string;
}

export interface DetectionRule {
  /** Short upper-case id, e.g. "SSH-BRUTE-001". */
  id: string;
  name: string;
  description: string;
  severity: Severity;
  /** MITRE ATT&CK tactic, e.g. "Credential Access". */
  tactic: string;
  /** MITRE ATT&CK technique (sub-)id, e.g. "T1110.001". */
  techniqueId: string;
  /** Event field to test; defaults to "raw". */
  field?: string;
  /** RegExp source string applied against the field value. */
  pattern: string;
  /** RegExp flags; defaults to "i". */
  patternFlags?: string;
  /**
   * Optional aggregation: fires only when `count` matches occur for the same
   * `groupBy` field value within any sliding `windowSeconds` window.
   */
  threshold?: { count: number; windowSeconds: number; groupBy?: string };
  /** What the analyst should do when this finding fires. */
  recommendation: string;
}

export interface Finding {
  ruleId: string;
  name: string;
  description: string;
  severity: Severity;
  tactic: string;
  techniqueId: string;
  /** Canonical ATT&CK URL for the technique. */
  mitreUrl: string;
  /** Number of matching events after threshold logic. */
  count: number;
  /** Event ids contributing to the finding (first 25). */
  eventIds: string[];
  /** One raw excerpt as evidence. */
  exemplar: string;
  recommendation: string;
}

export interface EmailAttachment {
  filename: string;
  mime: string;
  sha256?: string;
}

export interface EmailHeaderAnalysis {
  from: string;
  displayName: string;
  returnPath: string;
  replyTo?: string;
  spf: 'pass' | 'fail' | 'softfail' | 'none' | 'unknown';
  dkim: 'pass' | 'fail' | 'softfail' | 'none' | 'unknown';
  dmarc: 'pass' | 'fail' | 'softfail' | 'none' | 'unknown';
  /** Domain SPF actually authenticated — may differ from the brand in the display name. */
  spfDomain?: string;
  attachments: EmailAttachment[];
  verdict: 'malicious' | 'suspicious' | 'benign';
  reasons: string[];
}

export interface TriageStats {
  events: number;
  bySource: Record<string, number>;
  timeRange?: { first: string; last: string };
}

export interface TriageReport {
  /** ISO-8601 UTC generation timestamp. */
  generatedAt: string;
  sourceLabel: string;
  stats: TriageStats;
  /** Sorted critical → low, then count descending. */
  findings: Finding[];
  /** Deduplicated indicators found in the raw events. */
  iocs: Ioc[];
  /** Markdown executive summary (3-6 sentences). */
  narrative: string;
}

export interface Advice {
  summary: string;
  priority: Severity;
  /** Ordered next actions the analyst should consider. */
  steps: string[];
  caveats: string[];
}

export interface TriageAdvisor {
  readonly name: string;
  advise(report: TriageReport): Promise<Advice>;
}
