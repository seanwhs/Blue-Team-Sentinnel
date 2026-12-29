import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { DOCS, KIND_LABEL, KIND_ORDER, type Doc, type DocKind } from '../lib/docs';
import { searchDocs } from '../lib/search';
import { cn } from '../lib/utils';

const MODULES = [0, 1, 2, 3, 4, 5, 6, 7];
const MODULE_LABEL = (m: number): string => (m === 0 ? 'Foundations' : m === 7 ? 'Reference' : `Module ${m}`);

export function Reader() {
  const [query, setQuery] = useState('');
  const [kinds, setKinds] = useState<DocKind[]>([]);
  const [mods, setMods] = useState<number[]>([]);

  const results = useMemo(() => {
    // Filters combine with search: type/module narrow the result set either way.
    const filtered = (docs: Doc[]) =>
      docs.filter((d) => (kinds.length === 0 || kinds.includes(d.kind)) && (mods.length === 0 || mods.includes(d.module)));
    if (query.trim().length > 1) {
      const hits = searchDocs(DOCS, query).map((r) => ({ doc: DOCS.find((d) => d.id === r.id)!, snippet: r.snippet }));
      return filtered(hits.map((h) => h.doc)).map((doc) => {
        const hit = hits.find((h) => h.doc.id === doc.id)!;
        return { doc, snippet: hit.snippet };
      });
    }
    return filtered(DOCS).map((doc) => ({ doc, snippet: doc.content.replace(/[#>*`]/g, '').replace(/\s+/g, ' ').slice(0, 170) + '…' }));
  }, [query, kinds, mods]);

  const toggle = <T,>(arr: T[], v: T, set: (x: T[]) => void): void => {
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold text-white">Reader</h1>
      <p className="mt-2 text-muted-foreground">
        The full Draft Edition library — main book, workbook labs, build tutorials, and training guides.
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search all documents… (e.g., brute force, SPF, beaconing)"
            className="pl-9"
            aria-label="Search documents"
          />
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Type</span>
          {KIND_ORDER.map((k) => (
            <button
              key={k}
              onClick={() => toggle(kinds, k, setKinds)}
              aria-pressed={kinds.includes(k)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs transition-colors',
                kinds.includes(k)
                  ? 'border-primary bg-primary/15 text-primary'
                  : 'border-border text-muted-foreground hover:text-foreground'
              )}
            >
              {KIND_LABEL[k]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Module</span>
          {MODULES.map((m) => (
            <button
              key={m}
              onClick={() => toggle(mods, m, setMods)}
              aria-pressed={mods.includes(m)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs transition-colors',
                mods.includes(m)
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border text-muted-foreground hover:text-foreground'
              )}
            >
              {MODULE_LABEL(m)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3" data-testid="reader-results">
        {results.length === 0 && (
          <p className="text-muted-foreground">No documents match. Try a shorter search or clear a filter.</p>
        )}
        {results.map(({ doc, snippet }) => (
          <Link key={doc.id} to={`/reader/${doc.id}`} className="group">
            <Card className="h-full transition-colors group-hover:border-primary/50">
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{KIND_LABEL[doc.kind]}</Badge>
                  <Badge variant="outline">{MODULE_LABEL(doc.module)}</Badge>
                  <Badge variant="success">{doc.words.toLocaleString()} words</Badge>
                </div>
                <CardTitle className="mt-2 leading-snug">{doc.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="line-clamp-3 text-sm text-muted-foreground">{snippet}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
