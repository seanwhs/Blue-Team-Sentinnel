/**
 * Quiz bank schema + scoring tests. Audit gate: every item must have exactly
 * 4 options, a valid answer index, and a non-empty rationale.
 * SPDX-License-Identifier: MIT
 */
import { describe, expect, it } from 'vitest';
import { QUIZ_ITEMS, itemsForModule, scoreQuiz, rationaleFor } from '../lib/quiz';

describe('quiz bank schema', () => {
  it('covers all seven modules', () => {
    for (const m of [0, 1, 2, 3, 4, 5, 6]) {
      expect(itemsForModule(m).length).toBeGreaterThanOrEqual(5);
    }
  });

  it('every item is well-formed (answer + rationale mandatory)', () => {
    for (const q of QUIZ_ITEMS) {
      expect(q.options.length).toBe(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
      expect(q.rationale.length).toBeGreaterThan(20);
      expect(q.stem.length).toBeGreaterThan(10);
      expect(['easy', 'medium', 'hard']).toContain(q.difficulty);
    }
  });

  it('item ids are unique', () => {
    expect(new Set(QUIZ_ITEMS.map((q) => q.id)).size).toBe(QUIZ_ITEMS.length);
  });
});

describe('quiz scoring', () => {
  const first = QUIZ_ITEMS[0]!;
  const second = QUIZ_ITEMS[1]!;

  it('scores correct answers and marks wrong ones', () => {
    const graded = scoreQuiz([
      { itemId: first.id, chosen: first.answer, correct: false },
      { itemId: second.id, chosen: (second.answer + 1) % 4, correct: false }
    ]);
    expect(graded.score).toBe(1);
    expect(graded.total).toBe(2);
    expect(graded.results[0]?.correct).toBe(true);
    expect(graded.results[1]?.correct).toBe(false);
  });

  it('rationaleFor returns the explanation for grading UI', () => {
    const r = rationaleFor(first.id, first.answer);
    expect(r?.correct).toBe(true);
    expect(r?.item.rationale).toBeTruthy();
    expect(rationaleFor(first.id, (first.answer + 2) % 4)?.correct).toBe(false);
    expect(rationaleFor('missing-id', 0)).toBeNull();
  });
});
