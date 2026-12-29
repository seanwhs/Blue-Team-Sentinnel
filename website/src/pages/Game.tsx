import { Suspense, lazy } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Spinner } from '../components/Spinner';
import { PacketDefense3D, GameFallback } from '../game/PacketDefense';

const Scene = lazy(() => import('../game/Scene'));

export default function Game() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold text-white">Packet Defense — a 3D SOC training game</h1>
        <Badge variant="warning">training simulation</Badge>
      </div>
      <p className="mt-2 max-w-3xl text-muted-foreground">
        Flows fly toward your core server. Quarantine the malicious ones before they land: RDP (3389) brute force, SMB
        (445) exploits, reverse shells (4444), and DNS tunnels (53) are hostile; HTTPS (443) backups and monitoring
        pings are your own infrastructure — miss those and availability suffers. Every decision is a Module 0 ports-table
        rep with consequences.
      </p>

      <ErrorBoundary variant="web3d">
        <Suspense fallback={<Spinner label="Loading 3D scene…" />}>
          <Scene />
        </Suspense>
      </ErrorBoundary>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">What this trains</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Protocol triage under time pressure: recognizing the ports and patterns (T1110.001 guessing on RDP/SSH,
            T1046 scanning, T1048 exfil staging) from Module 0&apos;s table and Module 3&apos;s flow heuristics.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Controls</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Click / tap a packet to quarantine it. Keyboard: <kbd className="rounded bg-secondary px-1">Q</kbd>{' '}
            quarantines the nearest hostile packet, <kbd className="rounded bg-secondary px-1">Enter</kbd> starts the
            next wave. Color + label both matter — hover shows the five-tuple.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Scoring</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            +10 per hostile quarantined, −5 per false positive (your SOC burned a legitimate flow), −15 core damage per
            hostile that lands. The debrief maps each miss to the ATT&amp;CK technique you should have recognized.
          </CardContent>
        </Card>
      </div>

      <noscript>
        <Card className="mt-6">
          <CardHeader><CardTitle className="text-sm">3D unavailable</CardTitle></CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <GameFallback />
          </CardContent>
        </Card>
      </noscript>
    </div>
  );
}

// Re-export keeps PacketDefense3D referenced for keyboard-accessible game fallback text.
export { PacketDefense3D };
