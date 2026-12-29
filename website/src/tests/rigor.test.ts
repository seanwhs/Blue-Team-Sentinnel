/**
 * Rigor toggle + markdown rendering + search + reader block-splitting tests.
 * SPDX-License-Identifier: MIT
 */
import { describe, expect, it } from 'vitest';
import { loadRigor, rigorBlocks, saveRigor } from '../lib/rigor';
import { renderMarkdown } from '../lib/markdown';
import { searchDocs } from '../lib/search';
import { splitBlocks } from '../components/DocReader';

function fakeStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => void store.set(k, v)
  };
}

describe('rigor store', () => {
  it('defaults to applied, persists valid modes, ignores junk', () => {
    const s = fakeStorage();
    expect(loadRigor(s)).toBe('applied');
    saveRigor('deep-dive', s);
    expect(loadRigor(s)).toBe('deep-dive');
    saveRigor('turbo' as never, s);
    expect(loadRigor(s)).toBe('deep-dive');
  });

  it('maps modes to visible block kinds', () => {
    expect(rigorBlocks('applied')).toEqual({ deepDive: false, simulation: false });
    expect(rigorBlocks('analytical')).toEqual({ deepDive: false, simulation: true });
    expect(rigorBlocks('deep-dive')).toEqual({ deepDive: true, simulation: true });
  });
});

describe('reader blocks', () => {
  it('splits :::simulation and :::deep-dive fences into typed blocks', () => {
    const md = 'intro\n\n:::simulation\nsim body\n:::\n\nmore\n\n:::deep-dive\nformal body\n:::\n';
    const blocks = splitBlocks(md);
    expect(blocks.map((b) => b.kind)).toEqual(['plain', 'simulation', 'plain', 'deep-dive']);
    expect(blocks[1]?.md).toContain('sim body');
  });
});

describe('markdown rendering', () => {
  it('sanitizes scripts and event handlers', () => {
    const html = renderMarkdown('hello <script>alert(1)</script><img src="x" onerror="alert(1)">');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror');
  });

  it('rewrites relative figure paths against the asset base', () => {
    const html = renderMarkdown('![Fig](figures/fig-0-1-soc-loop.png)', { assetBase: '/content/' });
    expect(html).toContain('/content/figures/fig-0-1-soc-loop.png');
  });

  it('styles callout tags as blockquote classes', () => {
    const html = renderMarkdown('> [!PITFALL] **Pitfall Trap — X.** body');
    expect(html).toContain('callout-pitfall');
    expect(html).toContain('Pitfall Trap');
  });

  it('keeps links but strips javascript: URLs', () => {
    const html = renderMarkdown('[a](https://example.com) [b](javascript:alert(1))');
    expect(html).toContain('https://example.com');
    expect(html).not.toContain('javascript:');
  });
});

describe('search', () => {
  const docs = [
    { id: 'a', title: 'Module 1: Alert Triage', kind: 'book', module: 1, words: 100, content: 'brute force threshold tuning sliding window' },
    { id: 'b', title: 'Lab 3: Network', kind: 'workbook', module: 3, words: 100, content: 'beaconing exfiltration dns tunnel' }
  ];
  it('scores title hits above body hits', () => {
    const results = searchDocs(docs, 'triage');
    expect(results[0]?.id).toBe('a');
  });
  it('finds by body terms with snippets', () => {
    const results = searchDocs(docs, 'beaconing');
    expect(results[0]?.id).toBe('b');
    expect(results[0]?.snippet).toContain('beaconing');
  });
  it('ignores stop words and returns empty for noise', () => {
    expect(searchDocs(docs, 'the a of')).toEqual([]);
    expect(searchDocs(docs, 'zzz')).toEqual([]);
  });
});
