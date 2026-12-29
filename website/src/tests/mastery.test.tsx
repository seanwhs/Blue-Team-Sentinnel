/**
 * Mastery tracker unit tests: persistence, quiz scoring, export/import.
 * SPDX-License-Identifier: MIT
 */
import { describe, expect, it } from 'vitest';
import {
  emptyMastery, exportMastery, importMastery, loadMastery, recordLab, recordQuiz, recordVisit,
  resetMastery, saveMastery, summarize
} from '../lib/mastery';

function fakeStorage(): { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void; store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    store
  };
}

describe('mastery persistence', () => {
  it('records visits once with timestamps', () => {
    const s = fakeStorage();
    let state = loadMastery(s);
    state = recordVisit(state, 'doc-a', new Date('2026-03-14T09:00:00Z'), s);
    state = recordVisit(state, 'doc-a', new Date('2026-03-14T10:00:00Z'), s);
    expect(Object.keys(state.visits)).toEqual(['doc-a']);
    expect(state.visits['doc-a']).toBe('2026-03-14T09:00:00.000Z');
    expect(loadMastery(s).visits['doc-a']).toBe('2026-03-14T09:00:00.000Z');
  });

  it('records labs and quiz results with best-attempt summaries', () => {
    const s = fakeStorage();
    let state = loadMastery(s);
    state = recordLab(state, 'lab-1', new Date(), s);
    state = recordQuiz(state, { quizId: 'module-0', score: 3, total: 5, at: '2026-03-14T09:00:00.000Z' }, s);
    state = recordQuiz(state, { quizId: 'module-0', score: 5, total: 5, at: '2026-03-14T10:00:00.000Z' }, s);
    const sum = summarize(state, 10, 7);
    expect(sum.labsCompleted).toBe(1);
    expect(sum.quizzesTaken).toBe(1);
    expect(sum.quizAccuracy).toBe(1);
  });

  it('reset clears everything', () => {
    const s = fakeStorage();
    let state = loadMastery(s);
    state = recordVisit(state, 'doc-a', new Date(), s);
    resetMastery(s);
    expect(loadMastery(s)).toEqual(emptyMastery());
  });
});

describe('mastery export/import', () => {
  it('round-trips through JSON', () => {
    const s = fakeStorage();
    let state = loadMastery(s);
    state = recordVisit(state, 'doc-x', new Date(), s);
    state = recordLab(state, 'lab-0', new Date(), s);
    state = recordQuiz(state, { quizId: 'module-1', score: 4, total: 5, at: '2026-03-14T09:00:00.000Z' }, s);
    const json = exportMastery(state);

    const s2 = fakeStorage();
    const imported = importMastery(json, s2);
    expect(imported.visits['doc-x']).toBeTruthy();
    expect(imported.labs['lab-0']).toBeTruthy();
    expect(imported.quizzes[0]?.score).toBe(4);
    expect(loadMastery(s2).visits['doc-x']).toBeTruthy();
  });

  it('rejects malformed imports with clear errors', () => {
    const s = fakeStorage();
    expect(() => importMastery('not json', s)).toThrow(/valid JSON/);
    expect(() => importMastery('{"version":1}', s)).toThrow(/missing required sections/);
    expect(() => importMastery('{"version":9,"visits":{},"labs":{},"quizzes":[]}', s)).toThrow(/Unsupported mastery file version/);
  });

  it('corrupt storage returns empty state instead of crashing', () => {
    const s = fakeStorage();
    s.setItem('bts.mastery.v1', '{broken');
    expect(loadMastery(s)).toEqual(emptyMastery());
  });
});
