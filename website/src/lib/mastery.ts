/**
 * Blue Team Sentinel — mastery tracker (localStorage persistence).
 * SPDX-License-Identifier: MIT
 * Tracks visited docs, completed labs, and quiz results with timestamps;
 * supports export/import (JSON) and reset.
 */

import type { Severity } from './quiz-types';

export interface QuizResult {
  quizId: string;
  score: number;
  total: number;
  at: string; // ISO timestamp
}

export interface MasteryState {
  version: 1;
  visits: Record<string, string>;   // docId -> ISO timestamp of first visit
  labs: Record<string, string>;     // labId -> ISO timestamp when marked done
  quizzes: QuizResult[];
}

const KEY = 'bts.mastery.v1';

export function emptyMastery(): MasteryState {
  return { version: 1, visits: {}, labs: {}, quizzes: [] };
}

export function loadMastery(storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): MasteryState {
  const raw = storage.getItem(KEY);
  if (!raw) return emptyMastery();
  try {
    const parsed = JSON.parse(raw) as Partial<MasteryState>;
    if (parsed.version !== 1 || typeof parsed !== 'object') return emptyMastery();
    return {
      version: 1,
      visits: typeof parsed.visits === 'object' && parsed.visits ? parsed.visits : {},
      labs: typeof parsed.labs === 'object' && parsed.labs ? parsed.labs : {},
      quizzes: Array.isArray(parsed.quizzes) ? parsed.quizzes : []
    };
  } catch {
    return emptyMastery();
  }
}

export function saveMastery(state: MasteryState, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): void {
  storage.setItem(KEY, JSON.stringify(state));
}

export function recordVisit(state: MasteryState, docId: string, now = new Date(), storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): MasteryState {
  if (state.visits[docId]) return state;
  const next = { ...state, visits: { ...state.visits, [docId]: now.toISOString() } };
  saveMastery(next, storage);
  return next;
}

export function recordLab(state: MasteryState, labId: string, now = new Date(), storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): MasteryState {
  const next = { ...state, labs: { ...state.labs, [labId]: now.toISOString() } };
  saveMastery(next, storage);
  return next;
}

export function recordQuiz(state: MasteryState, result: QuizResult, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): MasteryState {
  const next = { ...state, quizzes: [...state.quizzes.filter((q) => q.quizId !== result.quizId), result] };
  saveMastery(next, storage);
  return next;
}

export function resetMastery(storage: Pick<Storage, 'setItem'> = localStorage): MasteryState {
  const fresh = emptyMastery();
  storage.setItem(KEY, JSON.stringify(fresh));
  return fresh;
}

export function exportMastery(state: MasteryState): string {
  return JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2);
}

/** Import previously exported JSON; throws a descriptive Error on bad input. */
export function importMastery(json: string, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): MasteryState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('Mastery file is not valid JSON');
  }
  const p = parsed as Partial<MasteryState> & { exportedAt?: string };
  if (!p || typeof p !== 'object' || !p.visits || !p.labs || !Array.isArray(p.quizzes)) {
    throw new Error('Mastery file is missing required sections (visits, labs, quizzes)');
  }
  if (p.version !== undefined && p.version !== 1) {
    throw new Error(`Unsupported mastery file version: ${String(p.version)}`);
  }
  const next: MasteryState = {
    version: 1,
    visits: p.visits,
    labs: p.labs,
    quizzes: p.quizzes.filter((q) => q && typeof q.quizId === 'string' && typeof q.score === 'number' && typeof q.total === 'number')
  };
  saveMastery(next, storage);
  return next;
}

export interface MasterySummary {
  docsVisited: number;
  labsCompleted: number;
  quizzesTaken: number;
  quizAccuracy: number; // 0..1 over best attempt per quiz
}

export function summarize(state: MasteryState, totalDocs: number, totalLabs: number): MasterySummary {
  const best = new Map<string, QuizResult>();
  for (const q of state.quizzes) {
    const prev = best.get(q.quizId);
    if (!prev || q.score / Math.max(q.total, 1) > prev.score / Math.max(prev.total, 1)) best.set(q.quizId, q);
  }
  const correct = [...best.values()].reduce((a, q) => a + q.score, 0);
  const total = [...best.values()].reduce((a, q) => a + q.total, 0);
  return {
    docsVisited: Object.keys(state.visits).length,
    labsCompleted: Object.keys(state.labs).length,
    quizzesTaken: best.size,
    quizAccuracy: total === 0 ? 0 : correct / total
  };
}

// Severity mirrors the quiz-types union for UI badge color mapping.
export const SEVERITY_COLOR: Record<Severity, string> = {
  low: 'text-secondary-foreground',
  medium: 'text-amber-400',
  high: 'text-orange-400',
  critical: 'text-red-400'
};
