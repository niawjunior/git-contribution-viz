"use client";

import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useCityStore } from "@/lib/store";

const tempObject = new THREE.Object3D();

const MAX_LAMPS = 20;
const LAMP_SPACING = 8;

export function StreetLamps() {
  const normalLayout = useCityStore((s) => s.layout);
  const replayActive = useCityStore((s) => s.replayActive);
  const replayLayout = useCityStore((s) => s.replayLayout);
  const layout = replayActive && replayLayout ? replayLayout : normalLayout;
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const bulbRef = useRef<THREE.InstancedMesh>(null);

  const lampPositions = useMemo(() => {
    if (!layout) return [];

    const positions: Array<[number, number, number]> = [];

    for (const road of layout.roads) {
      const from = new THREE.Vector3(...road.from);
      const to = new THREE.Vector3(...road.to);
      const distance = from.distanceTo(to);
      const segments = Math.max(1, Math.floor(distance / LAMP_SPACING));

      for (let i = 1; i < segments; i++) {
        if (positions.length >= MAX_LAMPS) break;
        const t = i / segments;
        const x = from.x + (to.x - from.x) * t;
        const z = from.z + (to.z - from.z) * t;
        // Offset slightly to the side of the road
        const dx = -(to.z - from.z);
        const dz = to.x - from.x;
        const len = Math.sqrt(dx * dx + dz * dz) || 1;
        positions.push([x + (dx / len) * 0.8, 0, z + (dz / len) * 0.8]);
      }
      if (positions.length >= MAX_LAMPS) break;
    }

    return positions.slice(0, MAX_LAMPS);
  }, [layout]);

  useEffect(() => {
    if (!poleRef.current || !bulbRef.current || lampPositions.length === 0) return;

    lampPositions.forEach((pos, i) => {
      // Pole
      tempObject.position.set(pos[0], 1.5, pos[2]);
      tempObject.scale.set(1, 1, 1);
      tempObject.rotation.set(0, 0, 0);
      tempObject.updateMatrix();
      poleRef.current!.setMatrixAt(i, tempObject.matrix);

      // Bulb
      tempObject.position.set(pos[0], 3.1, pos[2]);
      tempObject.scale.set(1, 1, 1);
      tempObject.updateMatrix();
      bulbRef.current!.setMatrixAt(i, tempObject.matrix);
    });

    poleRef.current.instanceMatrix.needsUpdate = true;
    bulbRef.current.instanceMatrix.needsUpdate = true;
  }, [lampPositions]);

  if (lampPositions.length === 0) return null;

  return (
    <group>
      {/* Poles */}
      <instancedMesh ref={poleRef} args={[undefined, undefined, lampPositions.length]}>
        <cylinderGeometry args={[0.03, 0.05, 3, 6]} />
        <meshStandardMaterial color="#444444" roughness={0.5} metalness={0.8} />
      </instancedMesh>

      {/* Bulbs */}
      <instancedMesh ref={bulbRef} args={[undefined, undefined, lampPositions.length]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial
          color="#FFEE88"
          emissive="#FFCC44"
          emissiveIntensity={2}
          roughness={0.1}
        />
      </instancedMesh>

      {/* Point lights (only a few for performance) */}
      {lampPositions.slice(0, 8).map((pos, i) => (
        <pointLight
          key={`lamp-light-${i}`}
          position={[pos[0], 3.2, pos[2]]}
          color="#FFEE88"
          intensity={1.5}
          distance={10}
          decay={2}
        />
      ))}
    </group>
  );
}
