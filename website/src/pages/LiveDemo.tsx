import { useCallback, useEffect, useRef, useState } from 'react';
import { Code2, ExternalLink, Maximize2, Minimize2, RotateCcw, Terminal } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent } from '../components/ui/card';

/** Tutorial steps map 1:1 to the app's pipeline (tutorials/part-01 … part-07). */
const STEPS = [
  { key: 'part-00-introduction', label: 'Part 0 — Architecture & setup', anchor: '' },
  { key: 'part-01-log-parsers', label: 'Part 1 — Log parsers (auth.log / JSONL)', anchor: '' },
  { key: 'part-02-iocs-and-email', label: 'Part 2 — IOC extraction & email forensics', anchor: '' },
  { key: 'part-03-detection-rules', label: 'Part 3 — Detection rules & ATT&CK', anchor: '' },
  { key: 'part-04-triage-pipeline', label: 'Part 4 — Triage pipeline & report', anchor: '' },
  { key: 'part-05-cli-investigation', label: 'Part 5 — CLI investigation walkthrough', anchor: '' },
  { key: 'part-06-ai-advisor', label: 'Part 6 — AI advisor adapters', anchor: '' },
  { key: 'part-07-browser-embedding', label: 'Part 7 — Browser bundle & portal embedding', anchor: '' }
];

export default function LiveDemo() {
  const [iframeKey, setIframeKey] = useState(0);
  const [ready, setReady] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const appUrl = `${import.meta.env.BASE_URL}app/index.html`;

  const resetSandbox = useCallback(() => {
    setReady(false);
    setIframeKey((k) => k + 1);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen?.().then(() => setFullscreen(true)).catch(() => setFullscreen(false));
    } else {
      void document.exitFullscreen?.().then(() => setFullscreen(false));
    }
  }, []);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold text-white">Live demo — sentinel-triage-kit</h1>
        <Badge variant="warning">client-side sandbox mode</Badge>
      </div>
      <p className="mt-2 max-w-3xl text-muted-foreground">
        The reference application runs fully in your browser: no backend, no network calls, no telemetry. Every button
        below the surface is the same pipeline the tutorials build — parse → detect → triage → report.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2" data-testid="sandbox-controls">
        <Button variant="secondary" size="sm" onClick={resetSandbox}>
          <RotateCcw className="h-4 w-4" aria-hidden /> Reset / sandbox state
        </Button>
        <Button variant="outline" size="sm">
          <a href={appUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
            <ExternalLink className="h-4 w-4" aria-hidden /> Open standalone
          </a>
        </Button>
        <Button variant="outline" size="sm">
          <a href="/reader/part-07-browser-embedding" className="flex items-center gap-2">
            <Code2 className="h-4 w-4" aria-hidden /> View source / open tutorial
          </a>
        </Button>
        <label className="inline-flex items-center gap-2">
          <Terminal className="h-4 w-4 text-muted-foreground" aria-hidden />
          <select
            aria-label="Open tutorial step"
            className="h-8 rounded-md border border-border bg-card px-2 text-xs"
            onChange={(e) => {
              if (e.target.value) window.location.href = `/reader/${e.target.value}`;
            }}
            defaultValue=""
          >
            <option value="">Open tutorial step…</option>
            {STEPS.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
        </label>
        <Button variant="outline" size="sm" onClick={toggleFullscreen}>
          {fullscreen ? <Minimize2 className="h-4 w-4" aria-hidden /> : <Maximize2 className="h-4 w-4" aria-hidden />}
          {fullscreen ? 'Exit full screen' : 'Full screen'}
        </Button>
      </div>

      <Card className="mt-6 overflow-hidden">
        <CardContent className="p-0">
          <div className="flex items-center gap-2 border-b border-border bg-secondary px-4 py-2 text-xs text-muted-foreground">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" aria-hidden />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" aria-hidden />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" aria-hidden />
            <span className="ml-2">sandboxed container · iframe sandbox=&quot;allow-scripts&quot; · in-memory state</span>
            {ready && <Badge variant="success" className="ml-auto">app ready</Badge>}
          </div>
          <div ref={wrapRef} className="bg-[#0b1220]" style={fullscreen ? { height: '100vh' } : { height: 'min(640px, 72vh)' }}>
            <iframe
              key={iframeKey}
              src={appUrl}
              title="sentinel-triage-kit live sandbox"
              onLoad={() => setReady(true)}
              sandbox="allow-scripts allow-same-origin"
              className="h-full w-full border-0"
              data-testid="sandbox-iframe"
            />
          </div>
        </CardContent>
      </Card>

      <p className="mt-3 text-xs text-muted-foreground">
        Reset re-mounts the iframe — the app keeps all state in memory, so this is a true sandbox reset. Offline? The
        bundle is cached by the browser and keeps working; the banner inside shows “client-side sandbox mode”.
      </p>
    </div>
  );
}
