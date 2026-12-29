/**
 * Blue Team Sentinel — sentinel-triage-kit
 * SPDX-License-Identifier: MIT
 * Minimal MITRE ATT&CK technique map covering the techniques used by the
 * built-in detection rules and course samples. MITRE ATT&CK is a registered
 * trademark of The MITRE Corporation; technique references are factual
 * identifiers (https://attack.mitre.org/, CC BY 4.0 terms apply to ATT&CK data).
 */

export interface AttackTechnique {
  id: string;
  name: string;
  tactic: string;
}

const TECHNIQUES: Record<string, AttackTechnique> = {
  'T1110.001': { id: 'T1110.001', name: 'Password Guessing', tactic: 'Credential Access' },
  'T1110.003': { id: 'T1110.003', name: 'Password Spraying', tactic: 'Credential Access' },
  'T1078': { id: 'T1078', name: 'Valid Accounts', tactic: 'Defense Evasion, Persistence, Privilege Escalation, Initial Access' },
  'T1133': { id: 'T1133', name: 'External Remote Services', tactic: 'Initial Access, Persistence' },
  'T1190': { id: 'T1190', name: 'Exploit Public-Facing Application', tactic: 'Initial Access' },
  'T1566.001': { id: 'T1566.001', name: 'Spearphishing Attachment', tactic: 'Initial Access' },
  'T1566.002': { id: 'T1566.002', name: 'Spearphishing Link', tactic: 'Initial Access' },
  'T1059': { id: 'T1059', name: 'Command and Scripting Interpreter', tactic: 'Execution' },
  'T1059.001': { id: 'T1059.001', name: 'PowerShell', tactic: 'Execution' },
  'T1505.003': { id: 'T1505.003', name: 'Web Shell', tactic: 'Persistence' },
  'T1071.001': { id: 'T1071.001', name: 'Web Protocols', tactic: 'Command and Control' },
  'T1071.004': { id: 'T1071.004', name: 'DNS', tactic: 'Command and Control' },
  'T1041': { id: 'T1041', name: 'Exfiltration Over C2 Channel', tactic: 'Exfiltration' },
  'T1048': { id: 'T1048', name: 'Exfiltration Over Alternative Protocol', tactic: 'Exfiltration' },
  'T1486': { id: 'T1486', name: 'Data Encrypted for Impact', tactic: 'Impact' },
  'T1490': { id: 'T1490', name: 'Inhibit System Recovery', tactic: 'Impact' },
  'T1003.001': { id: 'T1003.001', name: 'LSASS Memory', tactic: 'Credential Access' },
  'T1053.003': { id: 'T1053.003', name: 'Cron', tactic: 'Execution, Persistence, Privilege Escalation' },
  'T1543.002': { id: 'T1543.002', name: 'Systemd Service', tactic: 'Persistence, Privilege Escalation' },
  'T1547.001': { id: 'T1547.001', name: 'Registry Run Keys / Startup Folder', tactic: 'Persistence, Privilege Escalation' },
  'T1569.002': { id: 'T1569.002', name: 'System Services', tactic: 'Execution' },
  'T1021.001': { id: 'T1021.001', name: 'Remote Desktop Protocol', tactic: 'Lateral Movement' },
  'T1021.004': { id: 'T1021.004', name: 'SSH', tactic: 'Lateral Movement' },
  'T1046': { id: 'T1046', name: 'Network Service Discovery', tactic: 'Discovery' },
  'T1087': { id: 'T1087', name: 'Account Discovery', tactic: 'Discovery' },
  'T1219': { id: 'T1219', name: 'Remote Access Software', tactic: 'Command and Control' }
};

/** Build the canonical ATT&CK URL for a technique (sub-)id. */
export function attackUrl(techniqueId: string): string {
  const parts = techniqueId.replace(/^T/i, '').split('.');
  const base = parts[0] ?? '';
  const sub = parts[1];
  return sub
    ? `https://attack.mitre.org/techniques/T${base}/${sub}/`
    : `https://attack.mitre.org/techniques/T${base}/`;
}

/**
 * Look up a technique. Returns undefined for unknown ids so callers can
 * degrade gracefully instead of crashing on novel technique numbers.
 */
export function attack(techniqueId: string): AttackTechnique & { url: string } | undefined {
  const t = TECHNIQUES[techniqueId.toUpperCase()];
  if (!t) return undefined;
  return { ...t, url: attackUrl(t.id) };
}

export function knownTechniqueIds(): string[] {
  return Object.keys(TECHNIQUES).sort();
}
