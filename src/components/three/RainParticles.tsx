"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useCityStore } from "@/lib/store";

const AREA = 80;
const HEIGHT = 20;
const MAX_PARTICLES = 800;

const WEATHER_CONFIG = {
  pollen: { count: 400, color: "#FFE4B5", size: 0.08, opacity: 0.5 },
  rain: { count: 800, color: "#88BBDD", size: 0.04, opacity: 0.6 },
  snow: { count: 500, color: "#FFFFFF", size: 0.12, opacity: 0.7 },
  clear: { count: 0, color: "#000000", size: 0, opacity: 0 },
} as const;

export function RainParticles() {
  const weatherMode = useCityStore((s) => s.weatherMode);
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(MAX_PARTICLES * 3);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      arr[i * 3] = (Math.random() - 0.5) * AREA;
      arr[i * 3 + 1] = Math.random() * HEIGHT + 1;
      arr[i * 3 + 2] = (Math.random() - 0.5) * AREA;
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    if (!pointsRef.current || weatherMode === "clear") return;

    const config = WEATHER_CONFIG[weatherMode];
    const posAttr = pointsRef.current.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const time = state.clock.elapsedTime;

    const mat = pointsRef.current.material as THREE.PointsMaterial;
    mat.color.set(config.color);
    mat.size = config.size;
    mat.opacity = config.opacity;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const idx = i * 3;

      if (i >= config.count) {
        arr[idx + 1] = -100;
        continue;
      }

      switch (weatherMode) {
        case "pollen":
          arr[idx] += Math.sin(time * 0.3 + i) * delta * 0.5;
          arr[idx + 1] += delta * 0.3;
          arr[idx + 2] += Math.cos(time * 0.2 + i * 0.5) * delta * 0.4;
          if (arr[idx + 1] > HEIGHT) {
            arr[idx] = (Math.random() - 0.5) * AREA;
            arr[idx + 1] = 1;
            arr[idx + 2] = (Math.random() - 0.5) * AREA;
          }
          break;

        case "rain":
          arr[idx] += delta * 0.5;
          arr[idx + 1] -= delta * 15;
          arr[idx + 2] += delta * 0.2;
          if (arr[idx + 1] < 0) {
            arr[idx] = (Math.random() - 0.5) * AREA;
            arr[idx + 1] = HEIGHT + Math.random() * 5;
            arr[idx + 2] = (Math.random() - 0.5) * AREA;
          }
          break;

        case "snow":
          arr[idx] += Math.sin(time * 0.5 + i * 0.3) * delta * 0.8;
          arr[idx + 1] -= delta * 1.2;
          arr[idx + 2] += Math.cos(time * 0.3 + i * 0.7) * delta * 0.6;
          if (arr[idx + 1] < 0) {
            arr[idx] = (Math.random() - 0.5) * AREA;
            arr[idx + 1] = HEIGHT + Math.random() * 5;
            arr[idx + 2] = (Math.random() - 0.5) * AREA;
          }
          break;
      }
    }

    posAttr.needsUpdate = true;
  });

  if (weatherMode === "clear") return null;

  const config = WEATHER_CONFIG[weatherMode];

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={MAX_PARTICLES}
        />
      </bufferGeometry>
      <pointsMaterial
        size={config.size}
        color={config.color}
        transparent
        opacity={config.opacity}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}
