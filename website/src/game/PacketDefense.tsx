/**
 * Blue Team Sentinel — Packet Defense game logic (React hooks layer).
 * SPDX-License-Identifier: MIT
 * Framework-agnostic state machine so the R3F scene stays thin and the logic
 * stays unit-testable.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildWave, makeRng, type GameStats, type PacketSpec } from './types';

export interface PacketState extends PacketSpec {
  /** 1.0 = spawn ring, 0.0 = core server. */
  progress: number;
  status: 'in-flight' | 'quarantined' | 'landed';
}

export function usePacketDefense(seed = 42) {
  const rng = useMemo(() => makeRng(seed), [seed]);
  const [stats, setStats] = useState<GameStats>({ wave: 0, score: 0, coreHealth: 100, falsePositives: 0, misses: [] });
  const [packets, setPackets] = useState<PacketState[]>([]);
  const [phase, setPhase] = useState<'briefing' | 'running' | 'wave-clear' | 'game-over'>('briefing');
  const raf = useRef<number>(0);
  const lastTick = useRef<number>(0);

  const startWave = useCallback(() => {
    setStats((s) => ({ ...s, wave: s.wave + 1 }));
    const specs = buildWave(stats.wave + 1, rng);
    setPackets(specs.map((s) => ({ ...s, progress: 1, status: 'in-flight' })));
    setPhase('running');
    lastTick.current = performance.now();
  }, [rng, stats.wave]);

  // Tick loop: advance packets toward the core (progress 1 → 0).
  useEffect(() => {
    if (phase !== 'running') return;
    const tick = (now: number) => {
      const dt = Math.min((now - lastTick.current) / 1000, 0.1);
      lastTick.current = now;
      setPackets((prev) => {
        const next = prev.map((p) =>
          p.status === 'in-flight' ? { ...p, progress: Math.max(0, p.progress - p.speed * dt * 0.12) } : p
        );
        const landed = next.filter((p) => p.status === 'in-flight' && p.progress <= 0);
        if (landed.length > 0) {
          const hostileLanded = landed.filter((p) => p.kind === 'hostile');
          for (const p of next) {
            if (p.status === 'in-flight' && p.progress <= 0) p.status = 'landed';
          }
          if (hostileLanded.length > 0) {
            setStats((s) => {
              const dmg = hostileLanded.length * 15;
              const health = Math.max(0, s.coreHealth - dmg);
              if (health === 0) setPhase('game-over');
              return {
                ...s,
                coreHealth: health,
                score: s.score - 15 * hostileLanded.length,
                misses: [...s.misses, ...hostileLanded.map((p) => ({ label: p.label, technique: p.technique }))]
              };
            });
          }
        }
        const alive = next.filter((p) => p.status === 'in-flight');
        if (alive.length === 0) setPhase('wave-clear');
        return next;
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [phase]);

  const quarantine = useCallback((id: number) => {
    setPackets((prev) => {
      const target = prev.find((p) => p.id === id && p.status === 'in-flight');
      if (!target) return prev;
      setStats((s) => ({
        ...s,
        score: s.score + (target.kind === 'hostile' ? 10 : -5),
        falsePositives: s.falsePositives + (target.kind === 'benign' ? 1 : 0)
      }));
      return prev.map((p) => (p.id === id ? { ...p, status: 'quarantined' } : p));
    });
  }, []);

  /** Keyboard path: quarantine nearest in-flight hostile (Q key). */
  const quarantineNearestHostile = useCallback(() => {
    setPackets((prev) => {
      const hostile = prev.filter((p) => p.status === 'in-flight' && p.kind === 'hostile')
        .sort((a, b) => a.progress - b.progress);
      if (hostile.length === 0) return prev;
      const first = hostile[0]!;
      setStats((s) => ({ ...s, score: s.score + 10 }));
      return prev.map((p) => (p.id === first.id ? { ...p, status: 'quarantined' } : p));
    });
  }, []);

  const resetGame = useCallback(() => {
    setStats({ wave: 0, score: 0, coreHealth: 100, falsePositives: 0, misses: [] });
    setPackets([]);
    setPhase('briefing');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'q' || e.key === 'Q') quarantineNearestHostile();
      if ((e.key === 'Enter' || e.key === ' ') && (phase === 'briefing' || phase === 'wave-clear')) {
        startWave();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, quarantineNearestHostile, startWave]);

  return { stats, packets, phase, startWave, quarantine, quarantineNearestHostile, resetGame };
}

export function PacketDefense3D() {
  // Implementation hook consumed by Scene.tsx; exported for documentation/tests.
  return null;
}

export function GameFallback() {
  return (
    <div className="space-y-2">
      <p>
        <strong>Static fallback — the same lesson without WebGL:</strong> hostile flows arrive on RDP 3389 (credential
        guessing, T1110.001), SMB 445 (exploit attempts, T1190), port 4444 (reverse shells, T1059), and DNS 53 tunnels
        (T1071.004). Your approved traffic uses HTTPS 443, Syslog 514, and SNMP 161 — quarantining those costs
        availability, so label before you act.
      </p>
      <p className="text-xs">The interactive game resumes automatically when WebGL is available.</p>
    </div>
  );
}
