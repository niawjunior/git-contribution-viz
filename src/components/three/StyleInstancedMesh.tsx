"use client";

import { useRef, useEffect, useCallback } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { BuildingStyle, VillageBuilding, HistoricalAge } from "@/lib/types";
import { getAgeBuildingGeometry } from "@/lib/age-building-styles";
import { useCityStore } from "@/lib/store";

const tempObject = new THREE.Object3D();
const tempColor = new THREE.Color();

// Max building height per age — keeps buildings looking like real structures, not skyscrapers
const AGE_MAX_HEIGHT: Record<HistoricalAge, number> = {
  stone: 0.8,     // small huts
  bronze: 1.2,    // low mud-brick buildings
  iron: 1.8,      // medium stone buildings
  medieval: 2.5,  // taller timber/stone
  imperial: 3.2,  // grand buildings
  modern: 5.0,    // modern towers (tallest)
};
// Minimum base height so buildings are always visible
const AGE_MIN_HEIGHT: Record<HistoricalAge, number> = {
  stone: 0.4,
  bronze: 0.5,
  iron: 0.6,
  medieval: 0.8,
  imperial: 1.0,
  modern: 1.2,
};
// Width multiplier — earlier ages have wider, squatter buildings
const AGE_WIDTH_SCALE: Record<HistoricalAge, number> = {
  stone: 1.8,
  bronze: 1.5,
  iron: 1.3,
  medieval: 1.2,
  imperial: 1.1,
  modern: 1.0,
};

// Convert raw height (1.5-12) to a clamped, logarithmic height appropriate for the age
function computeBuildingHeight(rawHeight: number, age: HistoricalAge): number {
  const minH = AGE_MIN_HEIGHT[age];
  const maxH = AGE_MAX_HEIGHT[age];
  // Use log curve so differences between small and large files are visible but not extreme
  const normalized = Math.log2(rawHeight + 1) / Math.log2(13); // 0..1 range for rawHeight 0..12
  return minH + normalized * (maxH - minH);
}

interface StyleInstancedMeshProps {
  style: BuildingStyle;
  age: HistoricalAge;
  buildings: VillageBuilding[];
  onBuildingClick: (building: VillageBuilding) => void;
  onBuildingHover: (building: VillageBuilding | null) => void;
}

export function StyleInstancedMesh({
  style,
  age,
  buildings,
  onBuildingClick,
  onBuildingHover,
}: StyleInstancedMeshProps) {
  const selectedContributor = useCityStore((s) => s.selectedContributor);
  const constructionSites = useCityStore((s) => s.constructionSites);
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const detailRef = useRef<THREE.InstancedMesh>(null);
  const growthRef = useRef<Float32Array | null>(null);

  const { bodyGeom, detailGeom, bodyMaterial, detailMaterial } = getAgeBuildingGeometry(style, age);

  useEffect(() => {
    growthRef.current = new Float32Array(buildings.length).fill(0);
  }, [buildings.length]);

  // Initialize colors
  useEffect(() => {
    if (!bodyRef.current || buildings.length === 0) return;
    buildings.forEach((b, i) => {
      tempColor.set(b.color).lerp(new THREE.Color("#ffffff"), 0.2);
      bodyRef.current!.setColorAt(i, tempColor);
    });
    bodyRef.current.instanceColor!.needsUpdate = true;

    if (detailRef.current && detailGeom) {
      buildings.forEach((b, i) => {
        tempColor.set(b.color).lerp(new THREE.Color("#D2691E"), 0.3);
        detailRef.current!.setColorAt(i, tempColor);
      });
      detailRef.current.instanceColor!.needsUpdate = true;
    }
  }, [buildings, detailGeom]);

  useFrame((state, delta) => {
    if (!bodyRef.current || !growthRef.current || buildings.length === 0) return;

    const time = state.clock.elapsedTime;
    let bodyDirty = false;
    let detailDirty = false;

    buildings.forEach((b, i) => {
      // Growth animation
      if (growthRef.current![i] < 1) {
        growthRef.current![i] = Math.min(growthRef.current![i] + delta * 1.5, 1);
        bodyDirty = true;
        detailDirty = true;
      }
      const growth = growthRef.current![i];
      const h = computeBuildingHeight(b.height, age) * growth;
      const w = b.width * AGE_WIDTH_SCALE[age];

      const isDimmed =
        selectedContributor !== null &&
        !b.fileNode.topContributors.includes(selectedContributor);

      // Check if under construction
      const constructionTime = constructionSites.get(b.fileNode.path);
      const isUnderConstruction =
        constructionTime !== undefined && Date.now() - constructionTime < 4000;

      // Building body
      let yOffset = 0;
      if (isUnderConstruction) {
        // Subtle bounce during construction
        yOffset = Math.sin(time * 8) * 0.05;
      }

      tempObject.position.set(b.position[0], h / 2 + yOffset, b.position[2]);
      tempObject.scale.set(w, h || 0.01, w);
      tempObject.rotation.set(0, 0, 0);

      // Style-specific idle animations
      if (style === "controlTower" && growth >= 1) {
        tempObject.rotation.y = time * 0.3;
      }

      tempObject.updateMatrix();
      bodyRef.current!.setMatrixAt(i, tempObject.matrix);

      // Colors
      if (isDimmed) {
        tempColor.set("#888888");
      } else if (isUnderConstruction) {
        // Flash bright during construction
        const flash = Math.sin(time * 6) * 0.5 + 0.5;
        tempColor.set(b.color).lerp(new THREE.Color("#ffffff"), 0.2 + flash * 0.3);
      } else {
        tempColor.set(b.color).lerp(new THREE.Color("#ffffff"), 0.2);
      }
      bodyRef.current!.setColorAt(i, tempColor);
      bodyDirty = true;

      // Detail mesh (roof/topper)
      if (detailRef.current && detailGeom) {
        let detailY = h;
        let detailScale = w * 0.9;

        switch (style) {
          case "officeTower":
            detailY = h + 0.1;
            break;
          case "dataCenter":
            // LED strip at 60% height
            detailY = h * 0.6;
            detailScale = w * 0.95;
            break;
          case "artGallery":
            detailY = h * 0.4 + 0.1;
            detailScale = w * 1.1;
            break;
          case "factory":
            // Chimney at corner
            detailY = h * 0.5 + 0.6;
            detailScale = 1;
            tempObject.position.set(
              b.position[0] + w * 0.3,
              detailY,
              b.position[2] + w * 0.3
            );
            tempObject.scale.set(detailScale, h * 0.8, detailScale);
            tempObject.rotation.set(0, 0, 0);
            tempObject.updateMatrix();
            detailRef.current.setMatrixAt(i, tempObject.matrix);

            if (isDimmed) {
              tempColor.set("#777777");
            } else {
              tempColor.set("#555544");
            }
            detailRef.current.setColorAt(i, tempColor);
            detailDirty = true;
            return; // skip default detail placement
          case "monument":
            detailY = h + 0.3;
            detailScale = w * 0.6;
            break;
          case "controlTower":
            detailY = h + 0.1;
            detailScale = 1;
            break;
          case "warehouse":
            detailY = h * 0.5 + 0.15;
            detailScale = 1;
            break;
          default:
            detailY = h + 0.25;
            break;
        }

        tempObject.position.set(b.position[0], detailY, b.position[2]);
        tempObject.scale.set(detailScale, 1, detailScale);
        tempObject.rotation.set(0, 0, 0);

        if (style === "controlTower" && growth >= 1) {
          tempObject.rotation.y = time * 0.5;
        }

        tempObject.updateMatrix();
        detailRef.current.setMatrixAt(i, tempObject.matrix);

        if (isDimmed) {
          tempColor.set("#777777");
        } else {
          tempColor.set(b.color).lerp(new THREE.Color("#D2691E"), 0.3);
        }
        detailRef.current.setColorAt(i, tempColor);
        detailDirty = true;
      }
    });

    if (bodyDirty) {
      bodyRef.current.instanceMatrix.needsUpdate = true;
      bodyRef.current.instanceColor!.needsUpdate = true;
    }
    if (detailDirty && detailRef.current) {
      detailRef.current.instanceMatrix.needsUpdate = true;
      detailRef.current.instanceColor!.needsUpdate = true;
    }
  });

  if (buildings.length === 0) return null;

  const handleClick = useCallback(
    (e: THREE.Event & { instanceId?: number; stopPropagation: () => void }) => {
      e.stopPropagation();
      if (e.instanceId !== undefined && e.instanceId < buildings.length) {
        onBuildingClick(buildings[e.instanceId]);
      }
    },
    [buildings, onBuildingClick]
  );

  const handlePointerMove = useCallback(
    (e: THREE.Event & { instanceId?: number; stopPropagation: () => void }) => {
      e.stopPropagation();
      if (e.instanceId !== undefined && e.instanceId < buildings.length) {
        onBuildingHover(buildings[e.instanceId]);
        document.body.style.cursor = "pointer";
      }
    },
    [buildings, onBuildingHover]
  );

  const handlePointerOut = useCallback(() => {
    onBuildingHover(null);
    document.body.style.cursor = "auto";
  }, [onBuildingHover]);

  return (
    <group>
      <instancedMesh
        ref={bodyRef}
        args={[bodyGeom, bodyMaterial as THREE.MeshStandardMaterial, buildings.length]}
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
      />
      {detailGeom && detailMaterial && (
        <instancedMesh
          ref={detailRef}
          args={[detailGeom, detailMaterial as THREE.MeshStandardMaterial, buildings.length]}
        />
      )}
    </group>
  );
}
