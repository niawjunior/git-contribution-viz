"use client";

import { useRef, useEffect, useMemo, useCallback } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";
import type { ContributorVillage, WorkerType, CharacterType, WorkerAIData } from "@/lib/types";

// Worker type -> character model mapping
const WORKER_MODEL_MAP: Record<WorkerType, string> = {
  farmer: "/assets/characters/character-female-a.glb",
  miner: "/assets/characters/character-male-b.glb",
  builder: "/assets/characters/character-male-c.glb",
  scholar: "/assets/characters/character-male-a.glb",
};

// Hero model mapping
const HERO_MODEL_MAP: Record<CharacterType, string> = {
  architect: "/assets/characters/character-male-c.glb",
  builder: "/assets/characters/character-male-b.glb",
  fixer: "/assets/characters/character-female-a.glb",
  merger: "/assets/characters/character-male-a.glb",
};

// Preload all models
const allPaths = new Set([...Object.values(WORKER_MODEL_MAP), ...Object.values(HERO_MODEL_MAP)]);
allPaths.forEach((path) => {
  useGLTF.preload(path);
});

// Smooth angle interpolation
function lerpAngle(current: number, target: number, t: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(t, 1);
}

// Pick a random waypoint based on worker type and village layout
function pickRandomWaypoint(
  village: ContributorVillage,
  workerType: WorkerType,
): [number, number, number] {
  const cx = village.center[0];
  const cz = village.center[2];
  const r = village.plotRadius;

  switch (workerType) {
    case "farmer": {
      // Farmers wander to outer territory
      const angle = Math.random() * Math.PI * 2;
      const dist = r * (0.5 + Math.random() * 0.4);
      return [cx + Math.cos(angle) * dist, 0, cz + Math.sin(angle) * dist];
    }
    case "miner": {
      // Miners walk between buildings
      if (village.buildings.length > 0) {
        const bldg = village.buildings[Math.floor(Math.random() * village.buildings.length)];
        const off = 0.6 + Math.random() * 0.4;
        const angle = Math.random() * Math.PI * 2;
        return [bldg.position[0] + Math.cos(angle) * off, 0, bldg.position[2] + Math.sin(angle) * off];
      }
      const angle = Math.random() * Math.PI * 2;
      return [cx + Math.cos(angle) * r * 0.4, 0, cz + Math.sin(angle) * r * 0.4];
    }
    case "builder": {
      // Builders go to building sites
      if (village.buildings.length > 0) {
        const bldg = village.buildings[Math.floor(Math.random() * village.buildings.length)];
        return [bldg.position[0] + (Math.random() - 0.5) * 0.8, 0, bldg.position[2] + 0.5 + Math.random() * 0.3];
      }
      return [cx + (Math.random() - 0.5) * r, 0, cz + (Math.random() - 0.5) * r];
    }
    case "scholar": {
      // Scholars visit libraries and monuments, staying closer to center
      const libraries = village.buildings.filter(
        (b) => b.style === "library" || b.style === "monument"
      );
      if (libraries.length > 0) {
        const lib = libraries[Math.floor(Math.random() * libraries.length)];
        return [lib.position[0] + (Math.random() - 0.5) * 0.6, 0, lib.position[2] + 0.4 + Math.random() * 0.3];
      }
      const angle = Math.random() * Math.PI * 2;
      return [cx + Math.cos(angle) * r * 0.25, 0, cz + Math.sin(angle) * r * 0.25];
    }
  }
}

interface VillagerGroupProps {
  village: ContributorVillage;
  isSelected: boolean;
  isConstructing: boolean;
  onSelect: () => void;
}

interface WorkerInstance {
  type: WorkerType;
  index: number;
  modelPath: string;
  speedMultiplier: number;
  stateEntryDelay: number;
}

export function VillagerGroup({
  village,
  isSelected,
  isConstructing,
  onSelect,
}: VillagerGroupProps) {
  const workerInstances = useMemo(() => {
    const instances: WorkerInstance[] = [];
    let idx = 0;
    const types: WorkerType[] = ["farmer", "miner", "builder", "scholar"];

    for (const type of types) {
      const count = village.workers.get(type) || 0;
      for (let i = 0; i < count; i++) {
        instances.push({
          type,
          index: idx,
          modelPath: WORKER_MODEL_MAP[type],
          speedMultiplier: 0.8 + Math.random() * 0.4,
          stateEntryDelay: Math.random() * 3,
        });
        idx++;
      }
    }
    return instances;
  }, [village.workers]);

  return (
    <group>
      <HeroCharacter
        village={village}
        isSelected={isSelected}
        isConstructing={isConstructing}
        onSelect={onSelect}
      />

      {workerInstances.slice(0, 15).map((worker) => (
        <WorkerCharacter
          key={`${village.contributor.name}-worker-${worker.index}`}
          village={village}
          worker={worker}
          isActive={village.isActiveToday}
        />
      ))}
    </group>
  );
}

// === Hero Character with patrol pattern ===

function HeroCharacter({
  village,
  isSelected,
  isConstructing,
  onSelect,
}: {
  village: ContributorVillage;
  isSelected: boolean;
  isConstructing: boolean;
  onSelect: () => void;
}) {
  const modelPath = HERO_MODEL_MAP[village.characterType];
  const { scene, animations } = useGLTF(modelPath);
  const groupRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        child.material = (child.material as THREE.Material).clone();
      }
    });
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
  const currentAnimRef = useRef<string | null>(null);

  const crossfadeTo = useCallback((animName: string) => {
    if (currentAnimRef.current === animName) return;
    const oldAction = currentAnimRef.current ? actions[currentAnimRef.current] : null;
    const newAction = actions[animName] || actions["idle"] || Object.values(actions)[0];
    if (!newAction) return;
    if (oldAction) oldAction.fadeOut(0.3);
    newAction.reset().fadeIn(0.3).play();
    currentAnimRef.current = animName;
  }, [actions]);

  // Patrol points: visit buildings in sequence
  const patrolPoints = useMemo(() => {
    const points: [number, number, number][] = [[village.center[0], 0, village.center[2]]];
    const subset = village.buildings.slice(0, 5);
    for (const b of subset) {
      points.push([b.position[0] + 0.6, 0, b.position[2] + 0.6]);
    }
    return points;
  }, [village.buildings, village.center]);

  // Hero patrol state
  const patrolRef = useRef({
    waypointIndex: 0,
    state: "walking" as "walking" | "inspecting",
    timer: 0,
    currentRotation: 0,
    targetRotation: 0,
    bobPhase: Math.random() * Math.PI * 2,
  });

  useEffect(() => {
    if (isConstructing) {
      crossfadeTo("jump");
    } else if (village.isActiveToday) {
      crossfadeTo("walk");
    } else {
      crossfadeTo("sit");
    }
  }, [isConstructing, village.isActiveToday, crossfadeTo]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const cx = village.center[0];
    const cz = village.center[2];
    const patrol = patrolRef.current;

    if (isConstructing) {
      const bounce = Math.abs(Math.sin(state.clock.elapsedTime * 6)) * 0.15;
      groupRef.current.position.set(cx, bounce, cz);
      groupRef.current.rotation.y = state.clock.elapsedTime * 2;
    } else if (village.isActiveToday && patrolPoints.length > 1) {
      // Patrol state machine
      const target = patrolPoints[patrol.waypointIndex];

      if (patrol.state === "walking") {
        const dx = target[0] - groupRef.current.position.x;
        const dz = target[2] - groupRef.current.position.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist < 0.3) {
          // Arrived — inspect
          patrol.state = "inspecting";
          patrol.timer = 2 + Math.random() * 2;
          crossfadeTo("sit");
        } else {
          const speed = 2.0 * delta;
          groupRef.current.position.x += (dx / dist) * Math.min(speed, dist);
          groupRef.current.position.z += (dz / dist) * Math.min(speed, dist);

          // Bobbing
          patrol.bobPhase += delta * 8;
          groupRef.current.position.y = Math.sin(patrol.bobPhase) * 0.025;

          // Smooth rotation
          patrol.targetRotation = Math.atan2(dx, dz);
          patrol.currentRotation = lerpAngle(patrol.currentRotation, patrol.targetRotation, delta * 6);
          groupRef.current.rotation.y = patrol.currentRotation;
        }
      } else {
        // Inspecting — wait then move to next
        patrol.timer -= delta;
        if (patrol.timer <= 0) {
          patrol.waypointIndex = (patrol.waypointIndex + 1) % patrolPoints.length;
          patrol.state = "walking";
          crossfadeTo("walk");
        }
      }
    } else {
      // Inactive
      groupRef.current.position.set(cx, 0, cz);
      groupRef.current.rotation.y = Math.PI * 0.75;
    }

    // Dim if inactive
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
      <primitive object={clonedScene} scale={[1.0, 1.0, 1.0]} />

      {/* Click hitbox (invisible) */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        <cylinderGeometry args={[0.6, 0.6, 2.5, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Selection ring */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <ringGeometry args={[0.7, 1.0, 32]} />
          <meshBasicMaterial
            color="#FFD700"
            transparent
            opacity={0.8}
            side={THREE.DoubleSide}
            depthTest={false}
          />
        </mesh>
      )}

      {/* Streak flame */}
      {village.todayCommits > 0 && (
        <sprite position={[0, 2.5, 0]} scale={[0.5, 0.5, 1]}>
          <spriteMaterial color="#FF6600" transparent opacity={0.8} />
        </sprite>
      )}
    </group>
  );
}

// === Worker Character with AI state machine ===

function WorkerCharacter({
  village,
  worker,
  isActive,
}: {
  village: ContributorVillage;
  worker: WorkerInstance;
  isActive: boolean;
}) {
  const { scene, animations } = useGLTF(worker.modelPath);
  const groupRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        child.material = (child.material as THREE.Material).clone();
      }
    });
    const contributorColor = new THREE.Color(village.contributor.color);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const mat = child.material as THREE.MeshStandardMaterial;
        if (mat.color) {
          mat.color.lerp(contributorColor, 0.2);
        }
        if (!isActive) {
          mat.transparent = true;
          mat.opacity = 0.4;
        }
      }
    });
    return clone;
  }, [scene, village.contributor.color, isActive]);

  const { actions, mixer } = useAnimations(animations, clonedScene);
  const currentAnimRef = useRef<string>("sit");

  const crossfadeTo = useCallback((animName: string) => {
    if (currentAnimRef.current === animName) return;
    const oldAction = actions[currentAnimRef.current];
    const newAction = actions[animName] || actions["idle"] || Object.values(actions)[0];
    if (!newAction) return;
    if (oldAction) oldAction.fadeOut(0.3);
    newAction.reset().fadeIn(0.3).play();
    currentAnimRef.current = animName;
  }, [actions]);

  // AI state machine ref (mutable, no re-renders)
  const aiRef = useRef<WorkerAIData>({
    state: "idle",
    stateTimer: worker.stateEntryDelay,
    currentWaypoint: [village.center[0], 0, village.center[2]],
    targetRotation: Math.random() * Math.PI * 2,
    currentRotation: Math.random() * Math.PI * 2,
    walkSpeed: (0.8 + Math.random() * 0.4) * worker.speedMultiplier,
    idleDuration: 1 + Math.random() * 2,
    workDuration: 2 + Math.random() * 3,
    bobPhase: Math.random() * Math.PI * 2,
  });

  // Start initial animation
  useEffect(() => {
    const action = actions[isActive ? "sit" : "sit"] || actions["idle"] || Object.values(actions)[0];
    if (action) {
      action.reset().play();
      action.time = worker.index * 0.5; // stagger
    }
    currentAnimRef.current = "sit";
  }, [actions, isActive, worker.index]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const ai = aiRef.current;
    const cx = village.center[0];
    const cz = village.center[2];

    if (!isActive) {
      // Inactive: sit at fixed position
      const angle = (worker.index * 1.3) + 0.5;
      const x = cx + Math.cos(angle) * village.plotRadius * 0.3;
      const z = cz + Math.sin(angle) * village.plotRadius * 0.3;
      groupRef.current.position.set(x, 0, z);
      groupRef.current.rotation.y = angle + Math.PI;
      mixer.update(delta);
      return;
    }

    ai.stateTimer -= delta;

    switch (ai.state) {
      case "idle": {
        if (ai.stateTimer <= 0) {
          // Transition to WALKING
          ai.state = "walking";
          ai.currentWaypoint = pickRandomWaypoint(village, worker.type);
          ai.stateTimer = 15; // safety timeout
          crossfadeTo("walk");
        }
        break;
      }
      case "walking": {
        const dx = ai.currentWaypoint[0] - groupRef.current.position.x;
        const dz = ai.currentWaypoint[2] - groupRef.current.position.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist < 0.3 || ai.stateTimer <= 0) {
          // Arrived — start working
          ai.state = "working";
          ai.workDuration = 2 + Math.random() * 3;
          ai.stateTimer = ai.workDuration;
          crossfadeTo("jump"); // "jump" as work animation
          break;
        }

        // Move toward waypoint
        const speed = 1.5 * ai.walkSpeed * delta;
        const moveX = (dx / dist) * Math.min(speed, dist);
        const moveZ = (dz / dist) * Math.min(speed, dist);
        groupRef.current.position.x += moveX;
        groupRef.current.position.z += moveZ;

        // Y bobbing during walk
        ai.bobPhase += delta * 8;
        groupRef.current.position.y = Math.sin(ai.bobPhase) * 0.03;

        // Smooth rotation toward movement direction
        ai.targetRotation = Math.atan2(dx, dz);
        ai.currentRotation = lerpAngle(ai.currentRotation, ai.targetRotation, delta * 5);
        groupRef.current.rotation.y = ai.currentRotation;
        break;
      }
      case "working": {
        if (ai.stateTimer <= 0) {
          // Transition to IDLE
          ai.state = "idle";
          ai.idleDuration = 1 + Math.random() * 2;
          ai.stateTimer = ai.idleDuration;
          crossfadeTo("sit");
        }
        break;
      }
    }

    mixer.update(delta);
  });

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} scale={[0.6, 0.6, 0.6]} />
    </group>
  );
}
