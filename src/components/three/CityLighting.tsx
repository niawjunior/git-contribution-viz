"use client";

import { useRef, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const DAY_FOG = new THREE.Color("#c8e6c9");
const NIGHT_FOG = new THREE.Color("#1a2a4a");
// Use real local time — no artificial cycle
// t=0 midnight, t=0.25 6AM, t=0.5 noon, t=0.75 6PM

function getRealTimeT(): number {
  const now = new Date();
  return (now.getHours() + now.getMinutes() / 60) / 24;
}

export function CityLighting() {
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const starsRef = useRef<THREE.Points>(null);

  const timeRef = useRef(getRealTimeT());
  const { scene, gl } = useThree();

  // Star positions
  const starPositions = useMemo(() => {
    const count = 1500;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.45;
      const r = 120 + Math.random() * 30;
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.cos(phi);
      arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    return arr;
  }, []);

  const fogRef = useRef(new THREE.Color("#c8e6c9"));

  // Re-sync to real clock every ~10 seconds to stay accurate
  const syncTimerRef = useRef(0);

  useFrame((_, delta) => {
    syncTimerRef.current += delta;
    if (syncTimerRef.current > 10) {
      syncTimerRef.current = 0;
      timeRef.current = getRealTimeT();
    }

    const t = timeRef.current;

    // Sun rises at 6AM (t=0.25), sets at 6PM (t=0.75)
    const sunAngle = (t - 0.25) * Math.PI * 2;
    const sunY = Math.sin(sunAngle) * 60;
    const sunX = Math.cos(sunAngle) * 40;
    const isDay = sunY > -5;
    // dayFactor: 1 = full noon, 0 = deep night
    // Clamped so even at night there's decent visibility
    const rawDayFactor = Math.max(0, Math.min(1, (sunY + 5) / 40));
    const dayFactor = rawDayFactor;

    // Minimum light multiplier — night is moody but never pitch black
    const MIN_SUN = 0.4;
    const MIN_AMBIENT = 0.45;
    const MIN_FILL = 0.25;
    const MIN_HEMI = 0.35;

    if (sunRef.current) {
      sunRef.current.position.set(sunX, Math.max(sunY, 1), 20);
      sunRef.current.intensity = MIN_SUN + dayFactor * (2.5 - MIN_SUN);

      if (dayFactor < 0.4 && dayFactor > 0) {
        // Sunrise/sunset warm orange
        sunRef.current.color.setRGB(1.0, 0.65, 0.4);
      } else if (isDay) {
        sunRef.current.color.setRGB(1.0, 0.95, 0.9);
      } else {
        // Night: cool blue-purple moonlight
        sunRef.current.color.setRGB(0.6, 0.65, 0.85);
      }
    }

    if (fillRef.current) {
      fillRef.current.position.set(-sunX, Math.max(sunY * 0.5, 5), -20);
      fillRef.current.intensity = MIN_FILL + dayFactor * (0.6 - MIN_FILL);
    }

    if (ambientRef.current) {
      ambientRef.current.intensity = MIN_AMBIENT + dayFactor * (0.8 - MIN_AMBIENT);
      if (isDay) {
        ambientRef.current.color.setRGB(1, 0.97, 0.9);
      } else {
        // Night ambient: dark blue-ish but not black
        ambientRef.current.color.setRGB(0.35, 0.4, 0.6);
      }
    }

    if (hemiRef.current) {
      hemiRef.current.intensity = MIN_HEMI + dayFactor * (0.5 - MIN_HEMI);
    }

    fogRef.current.lerpColors(NIGHT_FOG, DAY_FOG, dayFactor);
    if (scene.fog) {
      (scene.fog as THREE.Fog).color.copy(fogRef.current);
    }
    gl.setClearColor(fogRef.current);

    if (starsRef.current) {
      const starMat = starsRef.current.material as THREE.PointsMaterial;
      const nightFactor = Math.max(0, 1 - dayFactor * 2);
      starMat.opacity = nightFactor * 0.8;
      starsRef.current.visible = nightFactor > 0.05;
      starsRef.current.rotation.y += delta * 0.002;
    }
  });

  return (
    <>
      <directionalLight ref={sunRef} position={[20, 40, 20]} intensity={2} color="#FFF8E7" />
      <directionalLight ref={fillRef} position={[-20, 20, -20]} intensity={0.6} color="#FFE4C4" />
      <ambientLight ref={ambientRef} intensity={0.6} color="#FFF5E0" />
      <hemisphereLight ref={hemiRef} args={["#FFF8E7", "#4a7c3f", 0.5]} />
      <fog attach="fog" args={["#c8e6c9", 60, 180]} />

      {/* Star dome */}
      <points ref={starsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[starPositions, 3]}
            count={starPositions.length / 3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.3}
          color="#ffffff"
          transparent
          opacity={0}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </>
  );
}
