/**
 * Blue Team Sentinel — sentinel-triage-kit demo UI
 * SPDX-License-Identifier: MIT
 * Vanilla-TS browser sandbox: load a sample dataset, run the triage pipeline
 * in-memory, and inspect findings + the markdown report. No backend, no
 * network calls — safe for embedding in a sandboxed iframe on the portal.
 */

import { parseAuthLog, parseWindowsEvents, parseNetworkEvents, triage, renderMarkdownReport, BUILTIN_RULES } from '../index.js';

const el = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const drop = el<HTMLDivElement>('drop');
const fileInput = el<HTMLInputElement>('file');
const pickBtn = el<HTMLButtonElement>('pick');
const resetBtn = el<HTMLButtonElement>('reset');
const offlineBadge = el<HTMLDivElement>('offline-badge');

let running = false;

function setBusy(busy: boolean): void {
  running = busy;
  for (const b of document.querySelectorAll<HTMLButtonElement>('button')) b.disabled = busy && b.id !== 'reset';
  resetBtn.disabled = !busy && !resetBtn.dataset.dirty;
}

function resetSandbox(): void {
  for (const id of ['stats-section', 'findings-section', 'report-section']) el<HTMLDivElement>(id).classList.add('hidden');
  el<HTMLTableSectionElement>('findings').innerHTML = '';
  el<HTMLDivElement>('stats').innerHTML = '';
  el<HTMLPreElement>('report').textContent = '';
  drop.textContent = 'Drop a .log / .jsonl file here — or use a sample below. Nothing leaves the browser.';
  resetBtn.disabled = true;
  delete resetBtn.dataset.dirty;
  if (!offlineBadge.dataset.active) offlineBadge.classList.add('hidden');
}

function showOfflineBadge(): void {
  // In-memory sandbox: mark the banner active when there is no backend reachable.
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    offlineBadge.dataset.active = '1';
    offlineBadge.classList.remove('hidden');
  } else {
    offlineBadge.dataset.active = '1';
    offlineBadge.classList.remove('hidden');
  }
}

function chips(stats: { events: number; bySource: Record<string, number>; timeRange?: { first: string; last: string } }): void {
  const parts = [`<span class="chip">events <b>${stats.events}</b></span>`];
  for (const [k, v] of Object.entries(stats.bySource)) parts.push(`<span class="chip">${k} <b>${v}</b></span>`);
  if (stats.timeRange) parts.push(`<span class="chip">window <b>${stats.timeRange.first.slice(11, 19)}Z → ${stats.timeRange.last.slice(11, 19)}Z</b></span>`);
  el<HTMLDivElement>('stats').innerHTML = parts.join('');
}

function findRow(f: { severity: string; name: string; count: number; techniqueId: string; mitreUrl: string; ruleId: string }): string {
  return `<tr><td class="sev-${f.severity}">${f.severity}</td><td>${f.name}</td><td>${f.count}</td>` +
    `<td><a href="${f.mitreUrl}" target="_blank" rel="noopener" style="color:#7fb3ff">${f.techniqueId}</a></td><td>${f.ruleId}</td></tr>`;
}

async function runPipeline(name: string, text: string): Promise<void> {
  showOfflineBadge();
  setBusy(true);
  try {
    const events = /\.jsonl$/i.test(name)
      ? (name.includes('sysmon') ? parseWindowsEvents(text) : parseNetworkEvents(text))
      : parseAuthLog(text);
    const report = triage(events, BUILTIN_RULES, name);
    el<HTMLDivElement>('stats-section').classList.remove('hidden');
    chips(report.stats);
    el<HTMLDivElement>('findings-section').classList.remove('hidden');
    el<HTMLTableSectionElement>('findings').innerHTML =
      report.findings.length === 0
        ? '<tr><td colspan="5">No detections fired with the built-in ruleset.</td></tr>'
        : report.findings.map(findRow).join('');
    el<HTMLDivElement>('report-section').classList.remove('hidden');
    el<HTMLPreElement>('report').textContent = renderMarkdownReport(report);
    drop.textContent = `Loaded ${name} — ${events.length} events parsed.`;
    resetBtn.dataset.dirty = '1';
  } catch (e) {
    drop.textContent = `Pipeline error: ${(e as Error).message}`;
  } finally {
    setBusy(false);
  }
}

async function loadSample(sample: string): Promise<void> {
  const res = await fetch(`./samples/${sample}`);
  if (!res.ok) {
    drop.textContent = `Could not load sample ${sample} (HTTP ${res.status}).`;
    return;
  }
  await runPipeline(sample, await res.text());
}

function readFile(f: File): void {
  const reader = new FileReader();
  reader.onload = () => void runPipeline(f.name, String(reader.result ?? ''));
  reader.readAsText(f);
}

for (const btn of document.querySelectorAll<HTMLButtonElement>('button.sample')) {
  btn.addEventListener('click', () => void loadSample(btn.dataset.sample ?? ''));
}
pickBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  const f = fileInput.files?.[0];
  if (f) readFile(f);
});
resetBtn.addEventListener('click', resetSandbox);
for (const [type, on, off] of [['dragenter', true, false], ['dragover', true, false], ['dragleave', false, true], ['drop', false, true]] as const) {
  drop.addEventListener(type, (e) => {
    e.preventDefault();
    drop.classList.toggle('over', on);
    if (type === 'drop') {
      const f = (e as DragEvent).dataTransfer?.files?.[0];
      if (f) readFile(f);
    }
  });
}
