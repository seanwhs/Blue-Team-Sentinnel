/**
 * Blue Team Sentinel — home hero 3D backdrop (React Three Fiber).
 * SPDX-License-Identifier: MIT
 * Deliberately cheap: a rotating wireframe shield-core with orbiting alert
 * cubes. Sits behind the hero copy (pointer-events-none, aria-hidden).
 */
import { useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { makeRng } from '../game/types';

function AlertField({ seed = 7 }: { seed?: number }) {
  const group = useMemo(() => {
    const rng = makeRng(seed);
    const items: { pos: [number, number, number]; color: string; speed: number }[] = [];
    const colors = ['#3b82f6', '#22d3ee', '#fbbf24', '#f87171'];
    for (let i = 0; i < 26; i += 1) {
      const angle = rng() * Math.PI * 2;
      const radius = 3.2 + rng() * 5;
      items.push({
        pos: [Math.sin(angle) * radius, (rng() - 0.5) * 4, Math.cos(angle) * radius],
        color: colors[Math.floor(rng() * colors.length) % colors.length],
        speed: 0.2 + rng() * 0.5
      });
    }
    return items;
  }, [seed]);

  const ref = useMemo(() => THREE.Object3D.prototype, []);
  void ref;
  return (
    <group>
      {group.map((g, i) => (
        <OrbitCube key={i} {...g} />
      ))}
    </group>
  );
}

function OrbitCube({ pos, color, speed }: { pos: [number, number, number]; color: string; speed: number }) {
  const mesh = useMemo(() => ({ current: null as THREE.Mesh | null }), []);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = clock.elapsedTime * speed;
    mesh.current.rotation.x = t;
    mesh.current.rotation.y = t * 0.7;
  });
  return (
    <mesh position={pos} ref={(m) => { mesh.current = m; }}>
      <boxGeometry args={[0.22, 0.22, 0.22]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} transparent opacity={0.85} />
    </mesh>
  );
}

function ShieldCore() {
  const ring = useMemo(() => ({ current: null as THREE.Mesh | null }), []);
  useFrame(({ clock }) => {
    if (ring.current) ring.current.rotation.z = clock.elapsedTime * 0.25;
  });
  return (
    <group>
      <mesh ref={(m) => { ring.current = m; }}>
        <torusGeometry args={[2.2, 0.08, 12, 64]} />
        <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0.6} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[1.1, 1]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.35} wireframe />
      </mesh>
    </group>
  );
}

export default function HeroScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 9], fov: 50 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      style={{ pointerEvents: 'none' }}
      aria-hidden
      data-testid="hero-canvas"
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 6, 8]} intensity={0.9} />
      <ShieldCore />
      <AlertField />
    </Canvas>
  );
}
