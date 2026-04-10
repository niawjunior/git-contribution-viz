"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface CraneEffectProps {
  position: [number, number, number];
  buildingHeight: number;
}

export function CraneEffect({ position, buildingHeight }: CraneEffectProps) {
  const groupRef = useRef<THREE.Group>(null);
  const startTimeRef = useRef(Date.now());

  useFrame((state) => {
    if (!groupRef.current) return;

    const elapsed = (Date.now() - startTimeRef.current) / 1000;

    // Auto-remove after 4 seconds
    if (elapsed > 4) {
      groupRef.current.visible = false;
      return;
    }

    // Slow rotation
    groupRef.current.rotation.y = state.clock.elapsedTime * 0.5;

    // Fade out in last second
    const opacity = elapsed > 3 ? 1 - (elapsed - 3) : 1;
    groupRef.current.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const mat = child.material as THREE.MeshStandardMaterial;
        if (mat.transparent !== undefined) {
          mat.opacity = opacity;
        }
      }
    });
  });

  const craneHeight = buildingHeight + 3;

  return (
    <group
      ref={groupRef}
      position={[position[0], 0, position[2]]}
    >
      {/* Vertical pole */}
      <mesh position={[0, craneHeight / 2, 0]}>
        <boxGeometry args={[0.12, craneHeight, 0.12]} />
        <meshStandardMaterial color="#FFD700" transparent opacity={0.9} />
      </mesh>

      {/* Horizontal arm */}
      <mesh position={[1.2, craneHeight, 0]}>
        <boxGeometry args={[2.5, 0.1, 0.1]} />
        <meshStandardMaterial color="#FFD700" transparent opacity={0.9} />
      </mesh>

      {/* Counterweight */}
      <mesh position={[-0.5, craneHeight, 0]}>
        <boxGeometry args={[0.6, 0.3, 0.3]} />
        <meshStandardMaterial color="#888888" transparent opacity={0.9} />
      </mesh>

      {/* Cable (thin line down from arm tip) */}
      <mesh position={[2.2, craneHeight - 0.8, 0]}>
        <boxGeometry args={[0.02, 1.5, 0.02]} />
        <meshStandardMaterial color="#AAAAAA" transparent opacity={0.7} />
      </mesh>

      {/* Hook */}
      <mesh position={[2.2, craneHeight - 1.6, 0]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial color="#FFD700" transparent opacity={0.9} emissive="#AA8800" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}
