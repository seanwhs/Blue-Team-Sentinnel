/**
 * Blue Team Sentinel — sentinel-triage-kit
 * SPDX-License-Identifier: MIT
 * Detection rules (Sigma-inspired, JSON) and the threshold-aware matching engine.
 */

import type { DetectionRule, Finding, LogEvent, Severity } from './types.js';
import { attackUrl } from './attack.js';

/** The kit's curated starter ruleset. Ships as code so `BUILTIN_RULES` always matches tests. */
export const BUILTIN_RULES: DetectionRule[] = [
  {
    id: 'SSH-BRUTE-001',
    name: 'SSH credential brute force',
    description: 'Repeated failed SSH password attempts for the same source address within a sliding window.',
    severity: 'critical',
    tactic: 'Credential Access',
    techniqueId: 'T1110.001',
    field: 'raw',
    pattern: 'Failed password',
    patternFlags: 'i',
    threshold: { count: 8, windowSeconds: 600, groupBy: 'ip' },
    recommendation: 'Confirm the source IP is external, review successful logins from the same IP, then block at the edge and reset affected credentials.'
  },
  {
    id: 'SSH-INVALID-SUCCESS-001',
    name: 'Successful SSH login for nonexistent user',
    description: 'An "Accepted password" line for an invalid user indicates an attacker reached a valid credential outside account management.',
    severity: 'high',
    tactic: 'Defense Evasion',
    techniqueId: 'T1078',
    field: 'raw',
    pattern: 'Accepted password for invalid user',
    patternFlags: 'i',
    recommendation: 'Treat as confirmed compromise: isolate the host, capture process/memory evidence, rotate keys.'
  },
  {
    id: 'WIN-NEW-SERVICE-001',
    name: 'New Windows service installation',
    description: 'Event ID 7045 records a new service — a classic persistence mechanism for tools like backdoored remote-access software.',
    severity: 'medium',
    tactic: 'Execution',
    techniqueId: 'T1569.002',
    field: 'event_id',
    pattern: '^7045$',
    recommendation: 'Validate the service binary path and signature against the change record; escalate if unrecognized.'
  },
  {
    id: 'WIN-LOCKOUT-BURST-001',
    name: 'Windows authentication failure burst',
    description: 'Many 4625 failures for one target account hint at password spraying or a mistyped scheduled task.',
    severity: 'medium',
    tactic: 'Credential Access',
    techniqueId: 'T1110.003',
    field: 'event_id',
    pattern: '^4625$',
    threshold: { count: 10, windowSeconds: 300, groupBy: 'target_user_name' },
    recommendation: 'Check source hosts for each failure; distinguish scheduled-task misconfigurations from spraying before escalating.'
  },
  {
    id: 'NET-CONN-BURST-001',
    name: 'High-volume connection burst',
    description: 'An unusually large number of connections from one source in two minutes is consistent with scanning or C2 chatter.',
    severity: 'high',
    tactic: 'Discovery',
    techniqueId: 'T1046',
    field: 'raw',
    pattern: '"event"\\s*:\\s*"conn"',
    patternFlags: 'i',
    threshold: { count: 25, windowSeconds: 120, groupBy: 'src' },
    recommendation: 'Pull the distinct destination ports/hosts for the source; a clean sweep of sequential ports is a scan — quarantine and review.'
  },
  {
    id: 'NET-EXFIL-BIG-OUT-001',
    name: 'Large outbound transfer repetition',
    description: 'Repeated multi-megabyte outbound transfers from one source suggest staged exfiltration.',
    severity: 'medium',
    tactic: 'Exfiltration',
    techniqueId: 'T1048',
    field: 'raw',
    pattern: '"bytes_out"\\s*:\\s*(?:[2-9]\\d{6}|\\d{8,})',
    threshold: { count: 3, windowSeconds: 3600, groupBy: 'src' },
    recommendation: 'Correlate with DLP and backup schedules; verify whether the peer endpoint is an approved destination.'
  },
  {
    id: 'WIN-SUSPECT-RAS-001',
    name: 'Suspicious remote-access process',
    description: 'Process creation for a remote-access helper binary outside Program Files is a known hands-on-keyboard indicator.',
    severity: 'high',
    tactic: 'Command and Control',
    techniqueId: 'T1219',
    field: 'raw',
    pattern: 'uvnc_helper|ultravnc|vnc-helper|screenconnect',
    patternFlags: 'i',
    recommendation: 'Capture the process tree and hash the binary; hunt the same image name fleet-wide before containing.'
  },
  {
    id: 'AUTH-SUDO-SPIKE-001',
    name: 'Sudo command burst',
    description: 'A burst of sudo command lines from one user right after login suggests attacker-driven privilege use.',
    severity: 'low',
    tactic: 'Privilege Escalation',
    techniqueId: 'T1059',
    field: 'event',
    pattern: '^sudo_command$',
    threshold: { count: 5, windowSeconds: 900, groupBy: 'user' },
    recommendation: 'Compare commands against the change calendar and the user’s baseline before deciding.'
  }
];

const SEVERITY_RANK: Record<Severity, number> = { low: 0, medium: 1, high: 2, critical: 3 };

interface CompiledRule {
  rule: DetectionRule;
  re: RegExp;
  field: string;
}

function compile(rule: DetectionRule): CompiledRule {
  return {
    rule,
    re: new RegExp(rule.pattern, rule.patternFlags ?? 'i'),
    field: rule.field ?? 'raw'
  };
}

interface Bucket {
  tsMs: number;
  id: string;
  raw: string;
  group: string;
}

function toMs(ts: string): number {
  const t = Date.parse(ts);
  return Number.isNaN(t) ? 0 : t;
}

/**
 * Run detections. Threshold rules slide a window over each group's matches and
 * fire on the densest window; non-threshold rules fire on any match.
 */
export function runDetections(events: LogEvent[], rules: DetectionRule[]): Finding[] {
  const findings: Finding[] = [];

  for (const rule of rules) {
    const { re, field } = compile(rule);
    const matches: Bucket[] = [];

    for (const ev of events) {
      const value = field === 'raw' ? ev.raw : ev.fields[field] ?? '';
      if (!value || !re.test(value)) continue;
      const groupKey = rule.threshold?.groupBy ?? '';
      const group = groupKey ? ev.fields[groupKey] ?? '(unknown)' : '';
      matches.push({ tsMs: toMs(ev.ts), id: ev.id, raw: ev.raw, group });
    }

    if (matches.length === 0) continue;
    matches.sort((a, b) => a.tsMs - b.tsMs);

    let fired: Bucket[] = matches;
    let count = matches.length;

    if (rule.threshold) {
      const { count: need, windowSeconds } = rule.threshold;
      const winMs = windowSeconds * 1000;
      const byGroup = new Map<string, Bucket[]>();
      for (const m of matches) {
        const arr = byGroup.get(m.group) ?? [];
        arr.push(m);
        byGroup.set(m.group, arr);
      }
      fired = [];
      count = 0;
      for (const arr of byGroup.values()) {
        for (let i = 0; i < arr.length; i += 1) {
          const j = i;
          const inWindow = arr.slice(i).filter((b) => b.tsMs - (arr[i]?.tsMs ?? 0) <= winMs);
          if (inWindow.length >= need) {
            if (inWindow.length > count) {
              count = inWindow.length;
              fired = inWindow;
            }
          }
          void j;
        }
      }
      if (count < need) continue; // threshold not met by any group
    }

    findings.push({
      ruleId: rule.id,
      name: rule.name,
      description: rule.description,
      severity: rule.severity,
      tactic: rule.tactic,
      techniqueId: rule.techniqueId,
      mitreUrl: attackUrl(rule.techniqueId),
      count,
      eventIds: fired.slice(0, 25).map((b) => b.id),
      exemplar: fired[0]?.raw ?? '',
      recommendation: rule.recommendation
    });
  }

  findings.sort((a, b) =>
    (SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]) || (b.count - a.count) || a.ruleId.localeCompare(b.ruleId));
  return findings;
}

/**
 * Validate and load a ruleset from JSON text. Throws a descriptive Error on
 * the first invalid rule — fail loud, fail early, fail with the rule id.
 */
export function loadRules(json: string): DetectionRule[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (e) {
    throw new Error(`Rules JSON is not valid JSON: ${(e as Error).message}`);
  }
  if (!Array.isArray(parsed)) throw new Error('Rules JSON must be an array of rules');
  const out: DetectionRule[] = [];
  const validSeverity: Severity[] = ['low', 'medium', 'high', 'critical'];
  for (const raw of parsed) {
    const r = raw as Partial<DetectionRule>;
    const id = r.id ?? '(missing id)';
    for (const key of ['id', 'name', 'description', 'severity', 'tactic', 'techniqueId', 'pattern', 'recommendation'] as const) {
      if (typeof r[key] !== 'string' || !(r[key] as string).length) {
        throw new Error(`Rule ${id}: missing or empty field "${key}"`);
      }
    }
    if (!validSeverity.includes(r.severity as Severity)) {
      throw new Error(`Rule ${id}: severity must be one of ${validSeverity.join('|')}`);
    }
    if (r.threshold) {
      const t = r.threshold;
      if (typeof t.count !== 'number' || t.count < 1 || typeof t.windowSeconds !== 'number' || t.windowSeconds < 1) {
        throw new Error(`Rule ${id}: threshold.count and threshold.windowSeconds must be positive numbers`);
      }
    }
    try {
      new RegExp(r.pattern as string, r.patternFlags ?? 'i');
    } catch (e) {
      throw new Error(`Rule ${id}: pattern does not compile: ${(e as Error).message}`);
    }
    out.push(r as DetectionRule);
  }
  return out;
}
