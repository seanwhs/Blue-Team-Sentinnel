/**
 * Blue Team Sentinel — lightweight client-side search over docs.
 * SPDX-License-Identifier: MIT
 * Term-frequency scoring with title boosts and snippet extraction; no
 * external search dependency so the portal stays fully static.
 */

export interface SearchDoc {
  id: string;
  title: string;
  kind: string;
  module: number;
  words: number;
  content: string;
}

export interface SearchResult {
  id: string;
  title: string;
  score: number;
  snippet: string;
}

const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'is', 'are', 'for', 'on', 'with', 'as', 'by', 'this', 'that', 'it', 'be']);

export function searchDocs(docs: SearchDoc[], query: string, limit = 12): SearchResult[] {
  const terms = query.toLowerCase().split(/\s+/).map((t) => t.replace(/[^\w-]/g, '')).filter((t) => t.length >= 2 && !STOP.has(t));
  if (terms.length === 0) return [];
  const results: SearchResult[] = [];
  for (const doc of docs) {
    const titleLower = doc.title.toLowerCase();
    const bodyLower = doc.content.toLowerCase();
    let score = 0;
    for (const term of terms) {
      const inTitle = titleLower.split(term).length - 1;
      const inBody = bodyLower.split(term).length - 1;
      score += inTitle * 8 + Math.min(inBody, 60) * 1;
    }
    if (score > 0) {
      const firstIdx = bodyLower.indexOf(terms[0] ?? '');
      const start = Math.max(0, firstIdx - 60);
      const snippet = doc.content.slice(start, start + 180).replace(/\s+/g, ' ').trim();
      results.push({ id: doc.id, title: doc.title, score, snippet: (start > 0 ? '…' : '') + snippet + '…' });
    }
  }
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}
