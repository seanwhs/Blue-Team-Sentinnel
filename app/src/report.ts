/**
 * Blue Team Sentinel — sentinel-triage-kit
 * SPDX-License-Identifier: MIT
 * Markdown incident/triage report renderer.
 */

import type { TriageReport } from './types.js';

/** Render a TriageReport as a markdown handover document. */
export function renderMarkdownReport(report: TriageReport): string {
  const L: string[] = [];
  L.push(`# Triage Report — ${report.sourceLabel}`);
  L.push('');
  L.push(`_Generated ${report.generatedAt} by sentinel-triage-kit. Sample/laboratory data must be verified before any blocking action._`);
  L.push('');
  L.push('## Executive Summary');
  L.push('');
  L.push(report.narrative);
  L.push('');
  L.push('## Scope');
  L.push('');
  L.push(`| Metric | Value |`);
  L.push(`| --- | --- |`);
  L.push(`| Events | ${report.stats.events} |`);
  for (const [src, n] of Object.entries(report.stats.bySource).sort()) {
    L.push(`| Events (${src}) | ${n} |`);
  }
  if (report.stats.timeRange) {
    L.push(`| Window (UTC) | ${report.stats.timeRange.first} → ${report.stats.timeRange.last} |`);
  }
  L.push('');
  L.push('## Findings');
  L.push('');
  if (report.findings.length === 0) {
    L.push('_No detections fired with the active ruleset._');
  } else {
    L.push(`| Severity | Finding | Count | ATT&CK | Rule |`);
    L.push(`| --- | --- | --- | --- | --- |`);
    for (const f of report.findings) {
      L.push(`| ${f.severity} | ${f.name} | ${f.count} | [${f.techniqueId}](${f.mitreUrl}) | ${f.ruleId} |`);
    }
    L.push('');
    for (const f of report.findings) {
      L.push(`### ${f.name} (${f.ruleId}, ${f.severity})`);
      L.push('');
      L.push(f.description);
      L.push('');
      if (f.exemplar) {
        L.push('```log');
        L.push(f.exemplar.slice(0, 400));
        L.push('```');
        L.push('');
      }
      L.push(`**Recommended next step:** ${f.recommendation}`);
      L.push('');
    }
  }
  L.push('## Indicators');
  L.push('');
  if (report.iocs.length === 0) {
    L.push('_No indicators extracted._');
  } else {
    L.push(`| Kind | Value | Context |`);
    L.push(`| --- | --- | --- |`);
    for (const i of report.iocs.slice(0, 40)) {
      L.push(`| ${i.kind} | ${i.value} | ${i.context ?? ''} |`);
    }
    if (report.iocs.length > 40) L.push(`_…and ${report.iocs.length - 40} more._`);
  }
  L.push('');
  L.push('## Case Notes');
  L.push('');
  L.push('- Evidence preserved: the events and the generated report file.');
  L.push('- Verdict: _analyst decision pending — this report does not make the final call._');
  L.push('- Next review: after containment/eradication actions complete.');
  L.push('');
  return L.join('\n');
}
