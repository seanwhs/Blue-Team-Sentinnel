/**
 * Blue Team Sentinel — quiz bank types.
 * SPDX-License-Identifier: MIT
 */

export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface QuizItem {
  id: string;
  moduleId: number;
  stem: string;
  options: string[];      // exactly 4
  answer: number;         // index into options
  rationale: string;      // shown after answering
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface QuizBank {
  version: 1;
  items: QuizItem[];
}
