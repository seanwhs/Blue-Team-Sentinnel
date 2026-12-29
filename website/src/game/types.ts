/**
 * Blue Team Sentinel — Packet Defense game types & deterministic RNG.
 * SPDX-License-Identifier: MIT
 */

export type PacketKind = 'hostile' | 'benign';

export interface PacketSpec {
  id: number;
  kind: PacketKind;
  port: number;
  proto: string;
  label: string;       // shown in the packet tooltip/HUD
  technique: string;   // ATT&CK id for the debrief (hostile only)
  color: string;
  speed: number;
  angle: number;       // radians on the spawn ring
}

export const HOSTILE_PROFILES = [
  { port: 3389, proto: 'RDP', label: 'RDP brute force', technique: 'T1110.001' },
  { port: 445, proto: 'SMB', label: 'SMB exploit attempt', technique: 'T1190' },
  { port: 4444, proto: 'TCP', label: 'Reverse shell', technique: 'T1059' },
  { port: 53, proto: 'DNS', label: 'DNS tunnel (TXT flood)', technique: 'T1071.004' },
  { port: 22, proto: 'SSH', label: 'SSH credential guessing', technique: 'T1110.001' }
];

export const BENIGN_PROFILES = [
  { port: 443, proto: 'HTTPS', label: 'Backup sync (approved)' },
  { port: 514, proto: 'Syslog', label: 'Log forwarding' },
  { port: 161, proto: 'SNMP', label: 'Monitoring poll' },
  { port: 443, proto: 'HTTPS', label: 'Patch download (approved)' }
];

/** Small deterministic PRNG (mulberry32) so waves are reproducible in tests. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build the wave's spawn list: hostileRatio rises with the wave number. */
export function buildWave(wave: number, rng: () => number): PacketSpec[] {
  const count = Math.min(6 + wave * 2, 18);
  const hostileRatio = Math.min(0.45 + wave * 0.05, 0.8);
  const out: PacketSpec[] = [];
  for (let i = 0; i < count; i += 1) {
    const hostile = rng() < hostileRatio;
    if (hostile) {
      const p = HOSTILE_PROFILES[Math.floor(rng() * HOSTILE_PROFILES.length) % HOSTILE_PROFILES.length];
      out.push({
        id: wave * 1000 + i,
        kind: 'hostile',
        port: p.port,
        proto: p.proto,
        label: p.label,
        technique: p.technique,
        color: '#f87171',
        speed: 0.55 + wave * 0.05 + rng() * 0.15,
        angle: rng() * Math.PI * 2
      });
    } else {
      const p = BENIGN_PROFILES[Math.floor(rng() * BENIGN_PROFILES.length) % BENIGN_PROFILES.length];
      out.push({
        id: wave * 1000 + i,
        kind: 'benign',
        port: p.port,
        proto: p.proto,
        label: p.label,
        technique: '',
        color: '#34d399',
        speed: 0.5 + wave * 0.04 + rng() * 0.15,
        angle: rng() * Math.PI * 2
      });
    }
  }
  return out;
}

export interface GameStats {
  wave: number;
  score: number;
  coreHealth: number;
  falsePositives: number;
  misses: { label: string; technique: string }[];
}
