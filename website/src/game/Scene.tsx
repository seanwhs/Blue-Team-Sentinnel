/**
 * Blue Team Sentinel — Packet Defense 3D scene (React Three Fiber).
 * SPDX-License-Identifier: MIT
 * The R3F Canvas is only mounted after a WebGL support probe; on failure the
 * static GameFallback renders instead (never an infinite spinner). WebGL
 * context-loss is handled with an explicit recovery banner.
 */
import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { PacketDefense3D, GameFallback, usePacketDefense, type PacketState } from './PacketDefense';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

const CORE = new THREE.Vector3(0, 0.6, 0);

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function PacketMesh({ packet, onClick }: { packet: PacketState; onClick: (id: number) => void }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!ref.current) return;
    const r = packet.progress * 9 + 0.6;
    ref.current.position.set(Math.sin(packet.angle) * r, 0.6, Math.cos(packet.angle) * r);
  });
  const hostile = packet.kind === 'hostile';
  return (
    <group ref={ref}>
      <mesh
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onClick(packet.id);
        }}
        castShadow
      >
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial
          color={packet.color}
          emissive={packet.color}
          emissiveIntensity={hostile ? 0.55 : 0.18}
          transparent={packet.status !== 'in-flight'}
          opacity={packet.status === 'in-flight' ? 1 : 0.25}
        />
      </mesh>
      <Html center distanceFactor={9} position={[0, 0.55, 0]}>
        <div style={{ fontSize: 9, fontFamily: 'ui-monospace, monospace', color: '#dbe7ff', background: 'rgba(11,18,32,.82)', padding: '2px 6px', borderRadius: 6, whiteSpace: 'nowrap' }}>
          {packet.proto}:{packet.port}
        </div>
      </Html>
    </group>
  );
}

function CoreServer({ health }: { health: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.4;
  });
  const color = health > 60 ? '#3b82f6' : health > 30 ? '#fbbf24' : '#f87171';
  return (
    <mesh ref={ref} position={CORE} castShadow>
      <cylinderGeometry args={[0.9, 1.1, 1.2, 6]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} />
    </mesh>
  );
}

function Floor() {
  return (
    <>
      <gridHelper args={[22, 22, '#1d2c4a', '#14203c']} position={[0, 0, 0]} />
      <mesh receiveShadow position={[0, -0.01, 0]}>
        <planeGeometry args={[22, 22]} />
        <meshStandardMaterial color="#0b1220" />
      </mesh>
    </>
  );
}

export default function Scene() {
  const supported = useMemo(hasWebGL, []);
  const game = usePacketDefense(42);
  const [ctxLost, setCtxLost] = useState(false);

  if (!supported) return <GameFallback />;

  const inFlight = game.packets.filter((p) => p.status === 'in-flight');

  return (
    <div className="mt-6" data-testid="game-root">
      <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card px-4 py-3">
        <Badge variant="secondary">Wave {game.stats.wave}</Badge>
        <Badge variant={game.stats.coreHealth > 60 ? 'success' : game.stats.coreHealth > 30 ? 'warning' : 'danger'}>
          Core {game.stats.coreHealth}%
        </Badge>
        <Badge variant="outline">Score {game.stats.score}</Badge>
        <Badge variant="outline">FP {game.stats.falsePositives}</Badge>
        <span className="ml-auto flex gap-2">
          {(game.phase === 'briefing' || game.phase === 'wave-clear') && (
            <Button size="sm" onClick={game.startWave} data-testid="game-start">
              {game.phase === 'briefing' ? 'Start defense (Enter)' : 'Next wave (Enter)'}
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={game.resetGame}>Reset</Button>
        </span>
      </div>

      {ctxLost && (
        <div role="alert" className="mb-3 rounded-lg border border-amber-700/60 bg-amber-950/30 px-4 py-2 text-sm text-amber-300">
          WebGL context lost — click “Reset” to rebuild the scene. Your score is kept.
        </div>
      )}

      {game.phase === 'game-over' && (
        <div className="mb-3 rounded-lg border border-red-800/60 bg-red-950/30 px-4 py-3 text-sm" data-testid="game-debrief">
          <strong className="text-red-300">Core breached — debrief.</strong> {game.stats.misses.length === 0
            ? 'No hostile packets landed, but core health was consumed by false positives: verify labels before quarantining.'
            : game.stats.misses.map((m, i) => (
              <span key={i} className="ml-2 inline-block rounded bg-card px-2 py-1 text-xs text-muted-foreground">
                missed <strong className="text-foreground">{m.label}</strong> ({m.technique})
              </span>
            ))}
        </div>
      )}

      <div className="h-[520px] overflow-hidden rounded-xl border border-border bg-[#0b1220]">
        <Canvas
          shadows
          camera={{ position: [0, 12, 12], fov: 45 }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setCtxLost(true);
            });
          }}
          data-testid="game-canvas"
        >
          <color attach="background" args={['#0b1220']} />
          <ambientLight intensity={0.5} />
          <directionalLight position={[6, 10, 6]} intensity={1.1} castShadow />
          <Floor />
          <CoreServer health={game.stats.coreHealth} />
          {inFlight.map((p) => (
            <PacketMesh key={p.id} packet={p} onClick={game.quarantine} />
          ))}
        </Canvas>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        {PacketDefense3D.name && 'Red packets = hostile; green = your own infrastructure. Click hostile packets (or press Q).'}
      </p>
    </div>
  );
}
