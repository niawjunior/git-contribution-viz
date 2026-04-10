"use client";

import { useMemo, useCallback, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";
import type { VillageBuilding, HistoricalAge } from "@/lib/types";
import { getBuildingModelPath, GLB_AGE_SCALE, getAllBuildingModelPaths } from "@/lib/building-models";
import { useCityStore } from "@/lib/store";

// Preload all building models
getAllBuildingModelPaths().forEach((path) => {
  useGLTF.preload(path);
});

// GLB scale range per age — controls final uniform scale of the model
const GLB_MIN_SCALE: Record<HistoricalAge, number> = {
  stone: 0.3, bronze: 0.4, iron: 0.5, medieval: 0.6, imperial: 0.7, modern: 0.8,
};
const GLB_MAX_SCALE: Record<HistoricalAge, number> = {
  stone: 0.5, bronze: 0.7, iron: 0.9, medieval: 1.1, imperial: 1.3, modern: 1.5,
};

function computeGLBScale(rawHeight: number, age: HistoricalAge): number {
  const minS = GLB_MIN_SCALE[age];
  const maxS = GLB_MAX_SCALE[age];
  const normalized = Math.log2(rawHeight + 1) / Math.log2(13);
  return (minS + normalized * (maxS - minS)) * GLB_AGE_SCALE[age];
}

interface GLBBuildingGroupProps {
  buildings: VillageBuilding[];
  age: HistoricalAge;
  onBuildingClick: (building: VillageBuilding) => void;
  onBuildingHover: (building: VillageBuilding | null) => void;
}

export function GLBBuildingGroup({
  buildings,
  age,
  onBuildingClick,
  onBuildingHover,
}: GLBBuildingGroupProps) {
  if (buildings.length === 0) return null;

  return (
    <group>
      {buildings.map((building, i) => (
        <GLBBuildingInstance
          key={`${building.fileNode.path}-${i}`}
          building={building}
          age={age}
          index={i}
          onBuildingClick={onBuildingClick}
          onBuildingHover={onBuildingHover}
        />
      ))}
    </group>
  );
}

function GLBBuildingInstance({
  building,
  age,
  index,
  onBuildingClick,
  onBuildingHover,
}: {
  building: VillageBuilding;
  age: HistoricalAge;
  index: number;
  onBuildingClick: (building: VillageBuilding) => void;
  onBuildingHover: (building: VillageBuilding | null) => void;
}) {
  const modelPath = getBuildingModelPath(building.style, index);
  const { scene } = useGLTF(modelPath);
  const groupRef = useRef<THREE.Group>(null);
  const selectedContributor = useCityStore((s) => s.selectedContributor);
  const constructionSites = useCityStore((s) => s.constructionSites);

  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);
    // Tint materials with building color
    const buildingColor = new THREE.Color(building.color);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        child.material = (child.material as THREE.Material).clone();
        const mat = child.material as THREE.MeshStandardMaterial;
        if (mat.color) {
          // Light tint with building/contributor color
          mat.color.lerp(buildingColor, 0.15);
        }
      }
    });
    return clone;
  }, [scene, building.color]);

  const scale = useMemo(() => computeGLBScale(building.height, age), [building.height, age]);

  // Growth animation
  const growthRef = useRef(0);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Growth
    if (growthRef.current < 1) {
      growthRef.current = Math.min(growthRef.current + delta * 1.5, 1);
    }
    const growth = growthRef.current;
    const s = scale * growth;

    // Construction bounce
    const constructionTime = constructionSites.get(building.fileNode.path);
    const isUnderConstruction = constructionTime !== undefined && Date.now() - constructionTime < 4000;
    const yOffset = isUnderConstruction ? Math.sin(state.clock.elapsedTime * 8) * 0.05 : 0;

    groupRef.current.scale.set(s, s, s);
    groupRef.current.position.set(building.position[0], yOffset, building.position[2]);

    // Dim if filtered out
    const isDimmed = selectedContributor !== null &&
      !building.fileNode.topContributors.includes(selectedContributor);

    clonedScene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const mat = child.material as THREE.MeshStandardMaterial;
        if (mat.opacity !== undefined) {
          mat.transparent = isDimmed;
          mat.opacity = isDimmed ? 0.3 : 1.0;
        }
      }
    });
  });

  const handleClick = useCallback(
    (e: THREE.Event & { stopPropagation: () => void }) => {
      e.stopPropagation();
      onBuildingClick(building);
    },
    [building, onBuildingClick]
  );

  const handlePointerOver = useCallback(
    (e: THREE.Event & { stopPropagation: () => void }) => {
      e.stopPropagation();
      onBuildingHover(building);
      document.body.style.cursor = "pointer";
    },
    [building, onBuildingHover]
  );

  const handlePointerOut = useCallback(() => {
    onBuildingHover(null);
    document.body.style.cursor = "auto";
  }, [onBuildingHover]);

  // Random rotation for variety
  const rotationY = useMemo(() => (index * 1.7) % (Math.PI * 2), [index]);

  return (
    <group
      ref={groupRef}
      rotation={[0, rotationY, 0]}
    >
      <primitive
        object={clonedScene}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      />
    </group>
  );
}
