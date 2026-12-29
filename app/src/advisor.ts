/**
 * Blue Team Sentinel — sentinel-triage-kit
 * SPDX-License-Identifier: MIT
 * AI advisor adapters: deterministic heuristic advisor (default, offline-safe)
 * and a remote OpenAI-compatible advisor with schema validation and timeouts.
 * The advisor NEVER decides containment — it drafts advice the analyst signs.
 */

import type { Advice, Severity, TriageAdvisor, TriageReport } from './types.js';

const SEVERITY_ORDER: Severity[] = ['critical', 'high', 'medium', 'low'];

function worstSeverity(report: TriageReport): Severity {
  for (const s of SEVERITY_ORDER) {
    if (report.findings.some((f) => f.severity === s)) return s;
  }
  return 'low';
}

/**
 * Deterministic advisor: derives advice from the report itself. Useful as the
 * default in offline sandboxes, as the fallback when a remote advisor fails,
 * and as the golden baseline in evaluation sets.
 */
export class HeuristicAdvisor implements TriageAdvisor {
  readonly name = 'heuristic';

  async advise(report: TriageReport): Promise<Advice> {
    const steps: string[] = [];
    const priority = worstSeverity(report);

    if (report.findings.length === 0) {
      steps.push('Record a no-detection note with the ruleset version and data window.');
      steps.push('Schedule a hunt: widen the time window and re-run with a broader ruleset.');
    } else {
      for (const f of report.findings.slice(0, 3)) {
        steps.push(`[${f.severity}] ${f.name} (${f.count} events): ${f.recommendation}`);
      }
      if (priority === 'critical' || priority === 'high') {
        steps.push('Confirm the timeline: correlate successful logins and lateral movement from the same source before containment.');
      }
      steps.push('Verify the indicators against a reputation source before any block.');
      steps.push('Open a case record and attach the triage report as evidence.');
    }

    const summary = report.findings.length === 0
      ? `No detections in ${report.sourceLabel} with the active ruleset; recommend a broader hunt.`
      : `${report.findings.length} finding(s) in ${report.sourceLabel}, worst severity ${priority}; start with the ${report.findings[0]?.name ?? 'top'} finding.`;

    return {
      summary,
      priority,
      steps,
      caveats: [
        'Heuristic advice — derived only from this report, no external context.',
        'Validate indicators and scope before containment actions.',
        'The analyst, not the tool, owns the final call.'
      ]
    };
  }
}

export interface RemoteAdvisorConfig {
  endpoint: string;
  apiKey: string;
  model: string;
  timeoutMs?: number;
}

const ADVICE_SCHEMA_HINT = `Respond with JSON only: {"summary": string, "priority": "low"|"medium"|"high"|"critical", "steps": string[], "caveats": string[]}`;

/**
 * Remote advisor for any OpenAI-compatible chat completions endpoint.
 * Throws on network errors, non-200s, timeouts, or malformed payloads —
 * callers are expected to fall back to HeuristicAdvisor.
 */
export class RemoteAdvisor implements TriageAdvisor {
  readonly name = 'remote';
  constructor(private readonly config: RemoteAdvisorConfig) {
    if (!config.endpoint || !config.apiKey || !config.model) {
      throw new Error('RemoteAdvisor requires endpoint, apiKey, and model');
    }
  }

  async advise(report: TriageReport): Promise<Advice> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.config.timeoutMs ?? 15000);
    try {
      const res = await fetch(this.config.endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'content-type': 'application/json',
          'authorization': `Bearer ${this.config.apiKey}`
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: [
            { role: 'system', content: `You are a SOC triage assistant. Draft advice for a human analyst. Never invent indicators that are not in the report. ${ADVICE_SCHEMA_HINT}` },
            { role: 'user', content: JSON.stringify(report) }
          ]
        })
      });
      if (!res.ok) throw new Error(`advisor endpoint returned HTTP ${res.status}`);
      const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const content = body.choices?.[0]?.message?.content;
      if (!content) throw new Error('advisor response missing message content');
      const advice = JSON.parse(content) as Partial<Advice>;
      if (typeof advice.summary !== 'string' || !Array.isArray(advice.steps) || !Array.isArray(advice.caveats)) {
        throw new Error('advisor payload failed schema validation');
      }
      const priorities: Severity[] = ['low', 'medium', 'high', 'critical'];
      const priority = priorities.includes(advice.priority as Severity) ? (advice.priority as Severity) : worstSeverity(report);
      return {
        summary: advice.summary,
        priority,
        steps: advice.steps.map(String),
        caveats: advice.caveats.map(String).concat(['Remote AI draft — analyst must verify every claim.'])
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}

/** Resolve the advisor chain: remote if configured, heuristic fallback always safe. */
export async function adviseWithFallback(report: TriageReport, remote?: TriageAdvisor): Promise<{ advice: Advice; advisor: string }> {
  if (remote) {
    try {
      return { advice: await remote.advise(report), advisor: remote.name };
    } catch {
      // fall through to heuristic — availability must never block triage
    }
  }
  const heuristic = new HeuristicAdvisor();
  return { advice: await heuristic.advise(report), advisor: heuristic.name };
}
