"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useCityStore } from "@/lib/store";

interface ParticleBurst {
  position: [number, number, number];
  color: string;
  startTime: number;
  id: string;
}

export function CommitParticles() {
  const particlesEnabled = useCityStore((s) => s.particlesEnabled);
  const pendingEvents = useCityStore((s) => s.pendingEvents);
  const normalLayout = useCityStore((s) => s.layout);
  const replayActive = useCityStore((s) => s.replayActive);
  const replayLayout = useCityStore((s) => s.replayLayout);
  const layout = replayActive && replayLayout ? replayLayout : normalLayout;
  const burstsRef = useRef<ParticleBurst[]>([]);
  const pointsRef = useRef<THREE.Points>(null);

  const PARTICLES_PER_BURST = 30;
  const MAX_BURSTS = 10;
  const BURST_DURATION = 3;

  const { positions, colors, velocities } = useMemo(() => {
    const maxParticles = PARTICLES_PER_BURST * MAX_BURSTS;
    return {
      positions: new Float32Array(maxParticles * 3),
      colors: new Float32Array(maxParticles * 3),
      velocities: new Float32Array(maxParticles * 3),
    };
  }, []);

  useFrame((state) => {
    if (!particlesEnabled || !pointsRef.current) return;

    const time = state.clock.elapsedTime;

    // Check for new commit events to create bursts
    for (const event of pendingEvents) {
      if (event.type === "commit" && burstsRef.current.length < MAX_BURSTS) {
        // Find the author's village center for positioning
        const village = layout?.villages.find(
          (v) => v.contributor.name === event.data.authorName
        );
        const pos: [number, number, number] = village
          ? [village.center[0], 3, village.center[2]]
          : [(Math.random() - 0.5) * 60, 5, (Math.random() - 0.5) * 60];

        // Use contributor color
        const burstColor = village?.contributor.color ?? "#00f0ff";

        burstsRef.current.push({
          position: pos,
          color: burstColor,
          startTime: time,
          id: event.data.hash,
        });
      }
    }

    // Remove expired bursts
    burstsRef.current = burstsRef.current.filter(
      (b) => time - b.startTime < BURST_DURATION
    );

    // Update particle positions
    const posAttr = pointsRef.current.geometry.getAttribute("position");
    const colAttr = pointsRef.current.geometry.getAttribute("color");
    let particleIndex = 0;

    for (const burst of burstsRef.current) {
      const age = time - burst.startTime;
      const progress = age / BURST_DURATION;
      const color = new THREE.Color(burst.color);

      for (let i = 0; i < PARTICLES_PER_BURST; i++) {
        if (particleIndex >= PARTICLES_PER_BURST * MAX_BURSTS) break;

        // Initialize velocity on first frame
        if (age < 0.05) {
          velocities[particleIndex * 3] = (Math.random() - 0.5) * 4;
          velocities[particleIndex * 3 + 1] = Math.random() * 6 + 2;
          velocities[particleIndex * 3 + 2] = (Math.random() - 0.5) * 4;
        }

        const idx = particleIndex * 3;
        positions[idx] = burst.position[0] + velocities[idx] * age;
        positions[idx + 1] = burst.position[1] + velocities[idx + 1] * age - 4.9 * age * age;
        positions[idx + 2] = burst.position[2] + velocities[idx + 2] * age;

        // Fade color with age
        const fade = 1 - progress;
        colors[idx] = color.r * fade;
        colors[idx + 1] = color.g * fade;
        colors[idx + 2] = color.b * fade;

        particleIndex++;
      }
    }

    // Zero out unused particles
    for (let i = particleIndex; i < PARTICLES_PER_BURST * MAX_BURSTS; i++) {
      const idx = i * 3;
      positions[idx] = 0;
      positions[idx + 1] = -100;
      positions[idx + 2] = 0;
    }

    (posAttr as THREE.BufferAttribute).set(positions);
    posAttr.needsUpdate = true;
    (colAttr as THREE.BufferAttribute).set(colors);
    colAttr.needsUpdate = true;
  });

  if (!particlesEnabled) return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={PARTICLES_PER_BURST * MAX_BURSTS}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
          count={PARTICLES_PER_BURST * MAX_BURSTS}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.15}
        vertexColors
        transparent
        opacity={0.8}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}
