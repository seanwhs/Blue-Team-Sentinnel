/**
 * Blue Team Sentinel — quiz engine (scoring + explanations).
 * SPDX-License-Identifier: MIT
 */
import rawBank from '../content/quiz-bank.json';
import type { QuizBank, QuizItem } from './quiz-types';

const bank = rawBank as unknown as QuizBank;

export const QUIZ_ITEMS: QuizItem[] = bank.items;

export function itemsForModule(moduleId: number): QuizItem[] {
  return QUIZ_ITEMS.filter((q) => q.moduleId === moduleId);
}

export interface QuizAnswer {
  itemId: string;
  chosen: number;
  correct: boolean;
}

/** Score an ordered list of answers; returns correct count and per-item detail. */
export function scoreQuiz(answers: QuizAnswer[]): { score: number; total: number; results: QuizAnswer[] } {
  const results = answers.map((a) => {
    const item = QUIZ_ITEMS.find((q) => q.id === a.itemId);
    return { ...a, correct: item ? a.chosen === item.answer : false };
  });
  return { score: results.filter((r) => r.correct).length, total: results.length, results };
}

export function rationaleFor(itemId: string, chosen: number): { item: QuizItem; correct: boolean } | null {
  const item = QUIZ_ITEMS.find((q) => q.id === itemId);
  if (!item) return null;
  return { item, correct: chosen === item.answer };
}
