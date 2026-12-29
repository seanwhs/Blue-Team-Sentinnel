/**
 * Blue Team Sentinel — sentinel-triage-kit
 * SPDX-License-Identifier: MIT
 * Triage pipeline: events → stats → findings → IOCs → narrative report.
 */

import type { DetectionRule, Finding, Ioc, LogEvent, Severity, TriageReport, TriageStats } from './types.js';
import { runDetections } from './detect.js';
import { extractIocs } from './email.js';

const SEVERITY_ORDER: Severity[] = ['critical', 'high', 'medium', 'low'];

function worstSeverity(findings: Finding[]): Severity {
  for (const s of SEVERITY_ORDER) {
    if (findings.some((f) => f.severity === s)) return s;
  }
  return 'low';
}

function buildStats(events: LogEvent[]): TriageStats {
  const bySource: Record<string, number> = {};
  let first: string | undefined;
  let last: string | undefined;
  for (const ev of events) {
    bySource[ev.source] = (bySource[ev.source] ?? 0) + 1;
    if (!first || ev.ts < first) first = ev.ts;
    if (!last || ev.ts > last) last = ev.ts;
  }
  const stats: TriageStats = { events: events.length, bySource };
  if (first && last && first !== '1970-01-01T00:00:00.000Z') stats.timeRange = { first, last };
  return stats;
}

function buildNarrative(sourceLabel: string, findings: Finding[], eventCount: number): string {
  const lines: string[] = [];
  if (findings.length === 0) {
    lines.push(
      `Triage of **${sourceLabel}** (${eventCount} events) surfaced no detections with the active ruleset.`,
      'Absence of detections is not absence of compromise: broaden rules, add telemetry, or escalate to hunting.'
    );
    return lines.join(' ');
  }
  const worst = worstSeverity(findings);
  const top = findings.slice(0, 3).map((f) => `**${f.name}** (${f.count}×, ${f.severity}, ${f.techniqueId})`);
  lines.push(
    `Triage of **${sourceLabel}** (${eventCount} events) produced ${findings.length} finding${findings.length === 1 ? '' : 's'}, worst severity **${worst}**.`,
    `Top items: ${top.join('; ')}.`
  );
  const first = findings[0];
  if (first) lines.push(`Immediate attention: ${first.recommendation}`);
  return lines.join(' ');
}

/**
 * Run the full pipeline over a set of normalized events.
 * IOC extraction scans raw event text; findings come from the ruleset.
 */
export function triage(events: LogEvent[], rules: DetectionRule[], sourceLabel: string): TriageReport {
  const findings = runDetections(events, rules);
  const iocMap = new Map<string, Ioc>();
  for (const ev of events) {
    for (const ioc of extractIocs(ev.raw)) {
      const key = `${ioc.kind}:${ioc.value.toLowerCase()}`;
      if (!iocMap.has(key)) iocMap.set(key, ioc);
    }
  }
  return {
    generatedAt: new Date().toISOString(),
    sourceLabel,
    stats: buildStats(events),
    findings,
    iocs: [...iocMap.values()],
    narrative: buildNarrative(sourceLabel, findings, events.length)
  };
}
