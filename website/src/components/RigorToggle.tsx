import { useEffect, useState } from 'react';
import { Layers } from 'lucide-react';
import { cn } from '../lib/utils';
import { loadRigor, saveRigor, RIGOR_LABELS, type RigorMode } from '../lib/rigor';

const ORDER: RigorMode[] = ['applied', 'analytical', 'deep-dive'];

/**
 * Persisted rigor selector (localStorage): Applied/Simulation →
 * Analytical/Standard → Deep-Dive/Formal. Emits a custom event so open
 * readers re-render without a global state library.
 */
export function RigorToggle() {
  const [mode, setMode] = useState<RigorMode>('applied');

  useEffect(() => {
    setMode(loadRigor());
    const sync = (e: Event) => {
      const detail = (e as CustomEvent<RigorMode>).detail;
      if (detail) setMode(detail);
    };
    window.addEventListener('bts:rigor-changed', sync);
    return () => window.removeEventListener('bts:rigor-changed', sync);
  }, []);

  const apply = (next: RigorMode) => {
    saveRigor(next);
    setMode(next);
    window.dispatchEvent(new CustomEvent<RigorMode>('bts:rigor-changed', { detail: next }));
  };

  const idx = ORDER.indexOf(mode);

  return (
    <div className="flex items-center gap-2" role="group" aria-label="Rigor level">
      <Layers className="hidden h-4 w-4 text-muted-foreground sm:block" aria-hidden />
      <div className="flex rounded-lg border border-border bg-secondary p-0.5">
        {ORDER.map((m, i) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => apply(m)}
            title={RIGOR_LABELS[m]}
            className={cn(
              'rounded-md px-2 py-1 text-xs font-medium transition-colors',
              i === 0 ? 'pr-2.5' : i === ORDER.length - 1 ? 'pl-2.5' : 'px-2.5',
              mode === m ? 'bg-card text-foreground shadow' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <span className="sr-only">Rigor level:</span>
            {['Applied', 'Analytical', 'Deep-Dive'][i]}
          </button>
        ))}
      </div>
      <span className="sr-only" aria-live="polite">Current rigor: {RIGOR_LABELS[mode]}</span>
      <span className="hidden text-xs text-muted-foreground lg:block">{idx + 1}/{ORDER.length}</span>
    </div>
  );
}
