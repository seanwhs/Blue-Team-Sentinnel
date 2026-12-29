/**
 * Blue Team Sentinel — sentinel-triage-kit test suite
 * SPDX-License-Identifier: MIT
 */
import { describe, expect, it } from 'vitest';
import {
  parseAuthLog, parseWindowsEvents, parseNetworkEvents,
  parseEmail, extractIocs, triage, renderMarkdownReport,
  runDetections, loadRules, BUILTIN_RULES, attack, adviseWithFallback, HeuristicAdvisor
} from '../src/index.js';
import type { Advice, Severity, TriageAdvisor, TriageReport } from '../src/index.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const sample = (name: string): string => readFileSync(join(import.meta.dirname, '..', 'samples', name), 'utf8');

describe('parseAuthLog', () => {
  const auth = parseAuthLog(sample('brutus-auth.log'), 'brutus-auth.log');

  it('parses every non-empty line into a stable id sequence', () => {
    expect(auth.length).toBeGreaterThan(20);
    expect(auth[0]?.id).toBe('auth-001');
    expect(auth[1]?.id).toBe('auth-002');
  });

  it('extracts ISO-8601 UTC timestamps pinned to 2026-03-14', () => {
    expect(auth[0]?.ts).toMatch(/^2026-03-14T09:/);
  });

  it('classifies failed passwords with user, ip, port fields', () => {
    const failed = auth.filter((e) => e.fields['event'] === 'failed_password');
    expect(failed.length).toBeGreaterThanOrEqual(20);
    expect(failed[0]?.fields['ip']).toBe('65.2.161.68');
    expect(failed[0]?.fields['port']).toBe('44210');
    expect(failed[0]?.fields['user']).toBeTruthy();
  });

  it('records the accepted-password compromise event', () => {
    const accepted = auth.find((e) => e.fields['event'] === 'accepted_password');
    expect(accepted).toBeTruthy();
    expect(accepted?.fields['user']).toBe('deploy');
    expect(accepted?.fields['ip']).toBe('65.2.161.68');
  });

  it('keeps sudo and session lines (never drops rows silently)', () => {
    expect(auth.some((e) => e.fields['event'] === 'sudo_command')).toBe(true);
    expect(auth.some((e) => e.fields['event'] === 'session_opened')).toBe(true);
  });
});

describe('parseWindowsEvents / parseNetworkEvents', () => {
  it('flattens Sysmon EventData into snake_case fields', () => {
    const events = parseWindowsEvents(sample('unit42-sysmon.jsonl'));
    expect(events.length).toBe(6);
    expect(events[0]?.fields['event_id']).toBe('1');
    expect(events[0]?.fields['image']).toContain('uvnc_helper.exe');
    expect(events[3]?.fields['target_object']).toContain('Run');
  });

  it('parses conn-style rows and marks malformed JSON instead of dropping it', () => {
    const text = `${sample('webshell-portscan.jsonl')}\n{ broken json\n`;
    const events = parseNetworkEvents(text);
    expect(events.some((e) => e.fields['parse_error'] === 'invalid-json')).toBe(true);
    const ok = events.find((e) => e.fields['dport'] === '445');
    expect(ok?.fields['src']).toBe('10.251.96.4');
  });
});

describe('parseEmail', () => {
  const analysis = parseEmail(sample('phishing-netflix.eml'));

  it('extracts display name vs sending address', () => {
    expect(analysis.displayName).toBe('Netflix Member Services');
    expect(analysis.from).toBe('billing@phishexample.net');
  });

  it('reads SPF/DKIM/DMARC results and the SPF domain', () => {
    expect(analysis.spf).toBe('pass');
    expect(analysis.dkim).toBe('pass');
    expect(analysis.dmarc).toBe('none');
    expect(analysis.spfDomain).toBe('phishexample.net');
  });

  it('flags the diverted Reply-To domain', () => {
    expect(analysis.replyTo).toContain('fastmail-cache.example');
  });

  it('renders a malicious verdict with reasons and the disguised attachment', () => {
    expect(analysis.verdict).toBe('malicious');
    expect(analysis.reasons.length).toBeGreaterThanOrEqual(3);
    expect(analysis.attachments[0]?.filename).toBe('Invoice_2026_03.pdf.bin');
  });
});

describe('extractIocs', () => {
  it('deduplicates ips, domains, urls, and hashes', () => {
    const text = [
      'beacon to https://cdn-updates.example/s.sh and 203.0.113.90',
      'repeat 203.0.113.90 and 203.0.113.90',
      'hash sha256 9f2c0a4f1f4b39c5d69ee7d1df8db6b6a10b40fa3b3d5d3511ee4fa0f6c5a2c1',
      'private 10.40.7.15'
    ].join('\n');
    const iocs = extractIocs(text);
    const ips = iocs.filter((i) => i.kind === 'ip').map((i) => i.value);
    expect(ips.filter((v) => v === '203.0.113.90').length).toBe(1);
    expect(iocs.some((i) => i.kind === 'hash')).toBe(true);
    expect(iocs.find((i) => i.value === '10.40.7.15')?.context).toContain('private');
    expect(iocs.some((i) => i.value === 'cdn-updates.example')).toBe(true);
  });
});

describe('runDetections threshold logic', () => {
  const mkEvent = (n: number, ip: string, offsetSec: number) => ({
    id: `auth-${String(n).padStart(3, '0')}`,
    ts: `2026-03-14T09:${String(Math.floor(offsetSec / 60)).padStart(2, '0')}:${String(offsetSec % 60).padStart(2, '0')}.000Z`,
    source: 'auth' as const,
    raw: `Mar 14 09:00:00 h sshd[1]: Failed password for invalid user u from ${ip} port ${n} ssh2`,
    fields: { event: 'failed_password', ip, user: 'u' }
  });

  it('fires when count reached inside the sliding window', () => {
    const events = Array.from({ length: 8 }, (_, i) => mkEvent(i + 1, '203.0.113.9', i * 30));
    const rule = BUILTIN_RULES.find((r) => r.id === 'SSH-BRUTE-001')!;
    const findings = runDetections(events, [rule]);
    expect(findings.length).toBe(1);
    expect(findings[0]?.count).toBe(8);
    expect(findings[0]?.mitreUrl).toBe('https://attack.mitre.org/techniques/T1110/001/');
  });

  it('does not fire when matches fall outside the window', () => {
    const events = Array.from({ length: 8 }, (_, i) => mkEvent(i + 1, '203.0.113.10', i * 300)); // 5 min apart
    const rule = BUILTIN_RULES.find((r) => r.id === 'SSH-BRUTE-001')!;
    const findings = runDetections(events, [rule]);
    expect(findings.length).toBe(0);
  });

  it('groups by the groupBy field — two slow attackers do not stack', () => {
    const events = [
      ...Array.from({ length: 5 }, (_, i) => mkEvent(i + 1, '203.0.113.11', i * 10)),
      ...Array.from({ length: 5 }, (_, i) => mkEvent(i + 6, '203.0.113.12', i * 10))
    ];
    const rule = BUILTIN_RULES.find((r) => r.id === 'SSH-BRUTE-001')!;
    expect(runDetections(events, [rule]).length).toBe(0);
  });
});

describe('loadRules validation', () => {
  it('rejects invalid severity with a named error', () => {
    expect(() => loadRules('[{"id":"X","name":"n","description":"d","severity":"apocalyptic","tactic":"t","techniqueId":"T1046","pattern":"a","recommendation":"r"}]'))
      .toThrow(/severity/);
  });
  it('rejects non-compiling patterns naming the rule', () => {
    expect(() => loadRules('[{"id":"X","name":"n","description":"d","severity":"low","tactic":"t","techniqueId":"T1046","pattern":"[unclosed","recommendation":"r"}]'))
      .toThrow(/Rule X/);
  });
  it('accepts a valid custom ruleset', () => {
    const rules = loadRules(JSON.stringify([{ id: 'T-1', name: 'n', description: 'd', severity: 'low', tactic: 't', techniqueId: 'T1046', pattern: 'svc', recommendation: 'r' }]));
    expect(rules[0]?.id).toBe('T-1');
  });
});

describe('attack map', () => {
  it('resolves known techniques and builds canonical urls', () => {
    expect(attack('T1110.001')?.name).toBe('Password Guessing');
    expect(attack('T1110.001')?.url).toBe('https://attack.mitre.org/techniques/T1110/001/');
    expect(attack('T1505.003')?.tactic).toBe('Persistence');
  });
  it('returns undefined for unknown ids', () => {
    expect(attack('T9999.999')).toBeUndefined();
  });
});

describe('triage + report end-to-end over samples', () => {
  const authEvents = parseAuthLog(sample('brutus-auth.log'));
  const report = triage(authEvents, BUILTIN_RULES, 'brutus-auth.log');

  it('surfaces the SSH brute-force finding at critical severity', () => {
    const brute = report.findings.find((f) => f.ruleId === 'SSH-BRUTE-001');
    expect(brute?.severity).toBe('critical');
    expect(brute!.count).toBeGreaterThanOrEqual(8);
  });

  it('produces a narrative naming the source and top finding', () => {
    expect(report.narrative).toContain('brutus-auth.log');
    expect(report.narrative).toContain('SSH credential brute force');
  });

  it('renders a markdown report with required sections', () => {
    const md = renderMarkdownReport(report);
    for (const section of ['# Triage Report', '## Executive Summary', '## Scope', '## Findings', '## Indicators', '## Case Notes']) {
      expect(md).toContain(section);
    }
    expect(md).toContain('T1110.001');
  });

  it('flags exfil repetition in telly sample', () => {
    const net = triage(parseNetworkEvents(sample('telly-exfil.jsonl')), BUILTIN_RULES, 'telly-exfil.jsonl');
    expect(net.findings.some((f) => f.ruleId === 'NET-EXFIL-BIG-OUT-001')).toBe(true);
  });

  it('flags connection burst in portscan sample', () => {
    const net = triage(parseNetworkEvents(sample('webshell-portscan.jsonl')), BUILTIN_RULES, 'webshell-portscan.jsonl');
    expect(net.findings.some((f) => f.ruleId === 'NET-CONN-BURST-001')).toBe(true);
  });

  it('flags the suspicious remote-access process in sysmon sample', () => {
    const win = triage(parseWindowsEvents(sample('unit42-sysmon.jsonl')), BUILTIN_RULES, 'unit42-sysmon.jsonl');
    expect(win.findings.some((f) => f.ruleId === 'WIN-SUSPECT-RAS-001')).toBe(true);
    expect(win.findings.some((f) => f.ruleId === 'WIN-NEW-SERVICE-001')).toBe(true);
  });
});

describe('advisor chain', () => {
  const report = triage(parseAuthLog(sample('brutus-auth.log')), BUILTIN_RULES, 'brutus-auth.log');

  it('heuristic advisor derives priority and steps from the report', async () => {
    const advice = await new HeuristicAdvisor().advise(report);
    expect(advice.priority).toBe('critical');
    expect(advice.steps.length).toBeGreaterThanOrEqual(4);
    expect(advice.caveats.some((c) => /analyst/i.test(c))).toBe(true);
  });

  it('falls back to heuristic when the remote advisor fails', async () => {
    const failing: TriageAdvisor = {
      name: 'remote',
      advise: (): Promise<Advice> => Promise.reject(new Error('HTTP 503'))
    };
    const { advice, advisor } = await adviseWithFallback(report, failing);
    expect(advisor).toBe('heuristic');
    expect(advice.summary).toContain('brutus-auth.log');
  });

  it('uses the remote advisor when it succeeds', async () => {
    const ok: TriageAdvisor = {
      name: 'remote',
      advise: (): Promise<Advice> => Promise.resolve({ summary: 'Drafted by remote model', priority: 'high' as Severity, steps: ['review'], caveats: [] })
    };
    const { advice, advisor } = await adviseWithFallback(report, ok);
    expect(advisor).toBe('remote');
    expect(advice.summary).toBe('Drafted by remote model');
  });

  it('advice references the source label in the report', async () => {
    const r: TriageReport = report;
    const advice = await new HeuristicAdvisor().advise(r);
    expect(advice.summary).toContain(r.sourceLabel);
  });
});
