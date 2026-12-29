/**
 * Blue Team Sentinel — sentinel-triage-kit
 * SPDX-License-Identifier: MIT
 * Public API surface (see docs/APP_CONTRACT.md — contract v1, stable).
 */

export type {
  LogEvent, EventSource, Severity, Ioc, DetectionRule, Finding,
  EmailAttachment, EmailHeaderAnalysis, TriageStats, TriageReport,
  Advice, TriageAdvisor
} from './types.js';

export { parseAuthLog, parseWindowsEvents, parseNetworkEvents } from './parse.js';
export { parseEmail, extractIocs } from './email.js';
export { BUILTIN_RULES, runDetections, loadRules } from './detect.js';
export { triage } from './triage.js';
export { renderMarkdownReport } from './report.js';
export { attack, attackUrl, knownTechniqueIds } from './attack.js';
export { HeuristicAdvisor, RemoteAdvisor, adviseWithFallback } from './advisor.js';
export type { RemoteAdvisorConfig } from './advisor.js';
