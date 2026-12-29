import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FileUp, Trash2, UploadCloud } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { LibraryStore, UploadValidationError, type LibraryEntryMeta } from '../lib/library';

const KIND_COLOR: Record<string, 'default' | 'secondary' | 'success' | 'warning' | 'outline'> = {
  book: 'default', doc: 'secondary', comic: 'warning', video: 'success', slides: 'default', guide: 'secondary', story: 'outline', other: 'outline'
};

export function Uploads() {
  const [store] = useState(() => {
    try {
      return new LibraryStore();
    } catch {
      return null;
    }
  });
  const [items, setItems] = useState<LibraryEntryMeta[]>([]);
  const [status, setStatus] = useState<string>('IndexedDB persistence — files never leave this browser.');
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    if (!store) return;
    setItems(await store.list());
  }, [store]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    if (!store) return;
    for (const f of Array.from(files)) {
      try {
        const meta = await store.add(f);
        setStatus(`Added "${meta.name}" (${(meta.size / 1024).toFixed(1)} KB) as ${meta.kind}.`);
      } catch (e) {
        if (e instanceof UploadValidationError) setStatus(`Rejected: ${e.message}`);
        else setStatus(`Failed to add "${f.name}": ${(e as Error).message}`);
      }
    }
    await refresh();
  }, [store, refresh]);

  const remove = async (id: string) => {
    if (!store) return;
    await store.remove(id);
    setStatus('Removed.');
    await refresh();
  };

  const exportManifest = async () => {
    if (!store) return;
    const json = await store.exportManifest();
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'blue-team-sentinel-library-manifest.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importManifest = async (file: File) => {
    if (!store) return;
    try {
      const merged = await store.importManifest(await file.text());
      setStatus(`Manifest imported — ${merged} metadata entr${merged === 1 ? 'y' : 'ies'} merged.`);
      await refresh();
    } catch (e) {
      setStatus(`Import failed: ${(e as Error).message}`);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold text-white">Dynamic content library</h1>
      <p className="mt-2 text-muted-foreground">
        Bring your own material — books, docs, comics, videos, slides, guides, stories. Validated by type and size
        (≤ 50 MB), persisted in IndexedDB, exportable as a JSON manifest.
      </p>

      <div
        role="button"
        tabIndex={0}
        aria-label="Upload files: drag and drop or press Enter to browse"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFiles(e.dataTransfer.files);
        }}
        data-testid="upload-dropzone"
        className={`mt-8 cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
          dragOver ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
        }`}
      >
        <UploadCloud className="mx-auto h-10 w-10 text-primary" aria-hidden />
        <p className="mt-3 font-medium text-white">Drop files here or click to browse</p>
        <p className="mt-1 text-sm text-muted-foreground">Documents, PDF, text, images, audio, video · 50 MB max each</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      <p role="status" aria-live="polite" className="mt-3 text-sm text-muted-foreground">{status}</p>

      <div className="mt-6 flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => void exportManifest()}>
          <Download className="h-4 w-4" aria-hidden /> Export manifest
        </Button>
        <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} className="hidden">
          <FileUp className="h-4 w-4" aria-hidden /> Add files
        </Button>
        <label className="inline-flex">
          <input
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importManifest(f);
              e.target.value = '';
            }}
          />
          <span className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-xs font-medium hover:bg-secondary">
            <FileUp className="h-4 w-4" aria-hidden /> Import manifest
          </span>
        </label>
      </div>

      <div className="mt-8 space-y-3" data-testid="library-list">
        {items.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">Nothing uploaded yet — the library starts empty.</CardContent>
          </Card>
        ) : (
          items.map((it) => (
            <Card key={it.id}>
              <CardHeader className="py-4">
                <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                  <Badge variant={KIND_COLOR[it.kind] ?? 'outline'}>{it.kind}</Badge>
                  <span className="text-white">{it.name}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{(it.size / 1024).toFixed(1)} KB · {new Date(it.addedAt).toLocaleString()}</span>
                  <Button variant="ghost" size="icon" aria-label={`Remove ${it.name}`} onClick={() => void remove(it.id)}>
                    <Trash2 className="h-4 w-4 text-red-400" aria-hidden />
                  </Button>
                </CardTitle>
                <CardDescription>{it.mime}</CardDescription>
              </CardHeader>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
