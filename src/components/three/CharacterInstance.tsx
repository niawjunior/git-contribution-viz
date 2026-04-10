"use client";

import { useRef, useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";
import type { ContributorVillage, CharacterType } from "@/lib/types";

const MODEL_PATHS: Record<CharacterType, string> = {
  architect: "/assets/characters/character-male-c.glb",
  builder: "/assets/characters/character-male-b.glb",
  fixer: "/assets/characters/character-female-a.glb",
  merger: "/assets/characters/character-male-a.glb",
};

// Preload all models
Object.values(MODEL_PATHS).forEach((path) => {
  useGLTF.preload(path);
});

interface CharacterInstanceProps {
  village: ContributorVillage;
  isSelected: boolean;
  isConstructing: boolean;
  onSelect: () => void;
}

export function CharacterInstance({
  village,
  isSelected,
  isConstructing,
  onSelect,
}: CharacterInstanceProps) {
  const modelPath = MODEL_PATHS[village.characterType];
  const { scene, animations } = useGLTF(modelPath);
  const groupRef = useRef<THREE.Group>(null);

  // Clone the scene for independent skeleton
  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        child.material = (child.material as THREE.Material).clone();
      }
    });
    // Tint character with contributor color
    const contributorColor = new THREE.Color(village.contributor.color);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const mat = child.material as THREE.MeshStandardMaterial;
        if (mat.color) {
          mat.color.lerp(contributorColor, 0.3);
        }
      }
    });
    return clone;
  }, [scene, village.contributor.color]);

  const { actions, mixer } = useAnimations(animations, clonedScene);

  const currentActionRef = useRef<string | null>(null);

  // Play appropriate animation
  useEffect(() => {
    const targetAnim = isConstructing
      ? "jump"
      : village.isActiveToday
        ? "walk"
        : "sit";

    if (currentActionRef.current === targetAnim) return;

    // Crossfade to new animation
    const newAction = actions[targetAnim] || actions["idle"] || Object.values(actions)[0];
    if (!newAction) return;

    if (currentActionRef.current && actions[currentActionRef.current]) {
      actions[currentActionRef.current]!.fadeOut(0.3);
    }

    newAction.reset().fadeIn(0.3).play();
    currentActionRef.current = targetAnim;
  }, [isConstructing, village.isActiveToday, actions]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const time = state.clock.elapsedTime;
    const cx = village.center[0];
    const cz = village.center[2];

    if (isConstructing) {
      // Move toward a construction site (stay near center with bouncing)
      const bounce = Math.abs(Math.sin(time * 6)) * 0.15;
      groupRef.current.position.set(cx, bounce, cz);
      groupRef.current.rotation.y = time * 2;
    } else if (village.isActiveToday) {
      // Walk in circle around village
      const walkRadius = village.plotRadius * 0.35;
      const walkSpeed = 0.3 + (village.rank * 0.03);
      const x = cx + Math.cos(time * walkSpeed) * walkRadius;
      const z = cz + Math.sin(time * walkSpeed) * walkRadius;
      groupRef.current.position.set(x, 0, z);
      // Face direction of travel
      groupRef.current.rotation.y = -time * walkSpeed + Math.PI;
    } else {
      // Sitting idle at edge
      groupRef.current.position.set(
        cx + village.plotRadius * 0.2,
        0,
        cz + village.plotRadius * 0.2
      );
      groupRef.current.rotation.y = Math.PI * 0.75;
    }

    // Dim inactive characters
    if (!village.isActiveToday && !isConstructing) {
      clonedScene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const mat = child.material as THREE.MeshStandardMaterial;
          if (mat.opacity !== undefined) {
            mat.transparent = true;
            mat.opacity = 0.5;
          }
        }
      });
    }

    mixer.update(delta);
  });

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} scale={[0.8, 0.8, 0.8]} />

      {/* Invisible hitbox for click detection */}
      <mesh
        visible={false}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        <cylinderGeometry args={[0.5, 0.5, 2, 8]} />
        <meshBasicMaterial />
      </mesh>

      {/* Selection ring */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <ringGeometry args={[0.6, 0.8, 32]} />
          <meshBasicMaterial
            color="#FFD700"
            transparent
            opacity={0.8}
            side={THREE.DoubleSide}
            depthTest={false}
          />
        </mesh>
      )}

      {/* Streak flame indicator */}
      {village.todayCommits > 0 && (
        <sprite position={[0, 2.2, 0]} scale={[0.4, 0.4, 1]}>
          <spriteMaterial color="#FF6600" transparent opacity={0.8} />
        </sprite>
      )}
    </group>
  );
}
