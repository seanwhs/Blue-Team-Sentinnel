/**
 * Blue Team Sentinel — rigor level store (persisted in localStorage).
 * SPDX-License-Identifier: MIT
 * Three learning modes controlling which optional content blocks render:
 * - applied:    the default path; hide deep dives and simulations
 * - analytical: applied + simulation guidance
 * - deep-dive:  everything, including formal/analytical depth
 */

export type RigorMode = 'applied' | 'analytical' | 'deep-dive';

export const RIGOR_LABELS: Record<RigorMode, string> = {
  applied: 'Applied / Simulation',
  analytical: 'Analytical / Standard',
  'deep-dive': 'Deep-Dive / Formal'
};

const KEY = 'bts.rigor.v1';

export function loadRigor(storage: Pick<Storage, 'getItem'> = localStorage): RigorMode {
  const raw = storage.getItem(KEY);
  return raw === 'applied' || raw === 'analytical' || raw === 'deep-dive' ? raw : 'applied';
}

export function saveRigor(mode: RigorMode, storage: Pick<Storage, 'setItem' | 'getItem'> = localStorage): void {
  if (!RIGOR_LABELS[mode]) return;
  storage.setItem(KEY, mode);
}

/** Which optional block kinds a mode should render. */
export function rigorBlocks(mode: RigorMode): { deepDive: boolean; simulation: boolean } {
  switch (mode) {
    case 'applied': return { deepDive: false, simulation: false };
    case 'analytical': return { deepDive: false, simulation: true };
    case 'deep-dive': return { deepDive: true, simulation: true };
  }
}
