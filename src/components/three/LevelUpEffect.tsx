"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useCityStore } from "@/lib/store";

const PARTICLES_PER_EFFECT = 80;
const EFFECT_DURATION = 3;

export function LevelUpEffect() {
  const levelUpEffects = useCityStore((s) => s.levelUpEffects);
  const clearExpiredLevelUpEffects = useCityStore((s) => s.clearExpiredLevelUpEffects);
  const pointsRef = useRef<THREE.Points>(null);

  const maxParticles = PARTICLES_PER_EFFECT * 5; // max 5 concurrent effects

  const { positions, colors, velocities } = useMemo(() => ({
    positions: new Float32Array(maxParticles * 3),
    colors: new Float32Array(maxParticles * 3),
    velocities: new Float32Array(maxParticles * 3),
  }), [maxParticles]);

  const initRef = useRef(new Set<string>());

  useFrame((state) => {
    if (!pointsRef.current) return;

    // Clean expired effects
    clearExpiredLevelUpEffects();

    const posAttr = pointsRef.current.geometry.getAttribute("position");
    const colAttr = pointsRef.current.geometry.getAttribute("color");
    let particleIndex = 0;

    for (const effect of levelUpEffects) {
      const age = (Date.now() - effect.timestamp) / 1000;
      if (age > EFFECT_DURATION) continue;

      const progress = age / EFFECT_DURATION;
      const effectKey = `${effect.contributor}-${effect.timestamp}`;

      for (let i = 0; i < PARTICLES_PER_EFFECT; i++) {
        if (particleIndex >= maxParticles) break;

        // Initialize velocity once
        if (!initRef.current.has(effectKey)) {
          const angle = (i / PARTICLES_PER_EFFECT) * Math.PI * 2;
          const speed = 2 + Math.random() * 4;
          velocities[particleIndex * 3] = Math.cos(angle) * speed * (0.5 + Math.random());
          velocities[particleIndex * 3 + 1] = 3 + Math.random() * 6;
          velocities[particleIndex * 3 + 2] = Math.sin(angle) * speed * (0.5 + Math.random());
        }

        const idx = particleIndex * 3;
        positions[idx] = effect.position[0] + velocities[idx] * age;
        positions[idx + 1] = effect.position[1] + velocities[idx + 1] * age - 3 * age * age;
        positions[idx + 2] = effect.position[2] + velocities[idx + 2] * age;

        // Golden color with fade
        const fade = 1 - progress;
        const hue = 0.12 + Math.sin(i + age * 2) * 0.05; // gold shimmer
        const color = new THREE.Color().setHSL(hue, 0.9, 0.6);
        colors[idx] = color.r * fade;
        colors[idx + 1] = color.g * fade;
        colors[idx + 2] = color.b * fade;

        particleIndex++;
      }

      initRef.current.add(effectKey);
    }

    // Hide unused particles
    for (let i = particleIndex; i < maxParticles; i++) {
      positions[i * 3 + 1] = -100;
    }

    (posAttr as THREE.BufferAttribute).set(positions);
    posAttr.needsUpdate = true;
    (colAttr as THREE.BufferAttribute).set(colors);
    colAttr.needsUpdate = true;
  });

  if (levelUpEffects.length === 0) return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={maxParticles}
        />
        <bufferAttribute
          attach="attributes-color"
          args={[colors, 3]}
          count={maxParticles}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.2}
        vertexColors
        transparent
        opacity={0.9}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}
