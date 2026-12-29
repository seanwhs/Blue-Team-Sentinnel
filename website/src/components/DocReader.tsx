import { useEffect, useMemo, useState } from 'react';
import { renderMarkdown } from '../lib/markdown';
import { loadRigor, rigorBlocks, RIGOR_LABELS, type RigorMode } from '../lib/rigor';

/**
 * Reader block model: the markdown source is pre-split into a sequence of
 * plain / simulation / deep-dive segments so rigor toggles can hide optional
 * blocks without re-parsing the whole document.
 */
export interface ReaderBlock {
  kind: 'plain' | 'simulation' | 'deep-dive';
  md: string;
}

/** Split raw markdown into rigor-aware blocks at `:::deep-dive` / `:::simulation` fences. */
export function splitBlocks(md: string): ReaderBlock[] {
  const blocks: ReaderBlock[] = [];
  let current: ReaderBlock = { kind: 'plain', md: '' };
  let fence: ReaderBlock['kind'] | null = null;

  for (const line of md.split('\n')) {
    const open = /^\s*:::(deep-dive|simulation)\s*$/.exec(line);
    if (open && !fence) {
      if (current.md.trim().length > 0) blocks.push(current);
      fence = open[1] as ReaderBlock['kind'];
      current = { kind: fence, md: '' };
      continue;
    }
    if (/^\s*:::\s*$/.test(line) && fence) {
      blocks.push(current);
      fence = null;
      current = { kind: 'plain', md: '' };
      continue;
    }
    current.md += `${line}\n`;
  }
  if (current.md.trim().length > 0) blocks.push(current);
  return blocks;
}

export interface DocReaderProps {
  markdown: string;
  /** Called once on mount — used by DocPage to record a mastery visit. */
  onOpen?: () => void;
}

export function DocReader({ markdown, onOpen }: DocReaderProps) {
  const [mode, setMode] = useState<RigorMode>('applied');
  useEffect(() => {
    setMode(loadRigor());
    const sync = (e: Event) => setMode((e as CustomEvent<RigorMode>).detail ?? 'applied');
    window.addEventListener('bts:rigor-changed', sync);
    onOpen?.();
    return () => window.removeEventListener('bts:rigor-changed', sync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markdown]);

  const blocks = useMemo(() => splitBlocks(markdown), [markdown]);
  const { deepDive, simulation } = rigorBlocks(mode);
  const visible = blocks.filter((b) => b.kind === 'plain' || (b.kind === 'simulation' && simulation) || (b.kind === 'deep-dive' && deepDive));
  const hiddenCount = blocks.length - visible.length;

  const html = useMemo(
    () => visible.map((b) => renderMarkdown(b.md, { assetBase: `${import.meta.env.BASE_URL}content/` })).join(''),
    [visible]
  );

  return (
    <div className="space-y-4">
      {hiddenCount > 0 && (
        <div role="status" className="rounded-lg border border-border bg-secondary px-4 py-2 text-xs text-muted-foreground no-print">
          Rigor level <strong className="text-foreground">{RIGOR_LABELS[mode]}</strong> — {hiddenCount} optional{' '}
          {hiddenCount === 1 ? 'block' : 'blocks'} hidden. Switch the rigor control in the header to reveal
          {simulation ? ' deep dives' : ' simulation guidance and deep dives'}.
        </div>
      )}
      <article className="reader-body" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
