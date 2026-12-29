/**
 * Packet Defense game logic tests (deterministic rng + wave building).
 * SPDX-License-Identifier: MIT
 */
import { describe, expect, it } from 'vitest';
import { buildWave, makeRng } from '../game/types';
import { usePacketDefense } from '../game/PacketDefense';
import { renderHook, act } from '@testing-library/react';

describe('deterministic wave builder', () => {
  it('same seed → identical wave', () => {
    const a = buildWave(3, makeRng(42));
    const b = buildWave(3, makeRng(42));
    expect(a).toEqual(b);
  });

  it('wave size grows and respects the cap', () => {
    expect(buildWave(1, makeRng(1)).length).toBe(8);
    expect(buildWave(10, makeRng(1)).length).toBe(18);
  });

  it('hostiles carry ATT&CK technique ids', () => {
    const wave = buildWave(5, makeRng(7));
    for (const p of wave) {
      if (p.kind === 'hostile') expect(p.technique).toMatch(/^T\d{4}/);
      else expect(p.technique).toBe('');
    }
  });
});

describe('usePacketDefense hook', () => {
  it('quarantining a hostile scores +10, a benign costs -5', () => {
    const { result } = renderHook(() => usePacketDefense(42));
    act(() => {
      result.current.startWave();
    });
    const hostile = result.current.packets.find((p) => p.kind === 'hostile');
    const benign = result.current.packets.find((p) => p.kind === 'benign');
    expect(hostile).toBeTruthy();
    if (hostile) act(() => result.current.quarantine(hostile.id));
    const afterHostile = result.current.stats.score;
    if (benign) act(() => result.current.quarantine(benign.id));
    expect(afterHostile).toBe(10);
    expect(result.current.stats.score).toBe(5);
    expect(result.current.stats.falsePositives).toBe(1);
  });

  it('quarantining the same packet twice does not double-score', () => {
    const { result } = renderHook(() => usePacketDefense(42));
    act(() => result.current.startWave());
    const hostile = result.current.packets.find((p) => p.kind === 'hostile')!;
    act(() => result.current.quarantine(hostile.id));
    act(() => result.current.quarantine(hostile.id));
    expect(result.current.stats.score).toBe(10);
  });

  it('reset restores briefing state', () => {
    const { result } = renderHook(() => usePacketDefense(42));
    act(() => result.current.startWave());
    act(() => result.current.quarantineNearestHostile());
    act(() => result.current.resetGame());
    expect(result.current.phase).toBe('briefing');
    expect(result.current.stats.score).toBe(0);
  });
});
