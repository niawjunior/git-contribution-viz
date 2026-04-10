"use client";

import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useCityStore } from "@/lib/store";
import { HEX_SIZE, hexToWorld } from "@/lib/hex-grid";
import { getAgeDefinition } from "@/lib/game-engine";
import type { HistoricalAge } from "@/lib/types";

const tempObject = new THREE.Object3D();
const tempColor = new THREE.Color();

// Create a flat hexagon geometry (flat-top)
function createHexGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    const x = HEX_SIZE * 0.95 * Math.cos(angle);
    const z = HEX_SIZE * 0.95 * Math.sin(angle);
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  shape.closePath();

  const geom = new THREE.ShapeGeometry(shape);
  // Rotate to lie flat on XZ plane
  geom.rotateX(-Math.PI / 2);
  return geom;
}

// Terrain color based on age
function getTerrainColor(age: HistoricalAge): string {
  return getAgeDefinition(age).terrainColor;
}

// Neutral unclaimed terrain
const NEUTRAL_COLOR = "#3a5a2f";
const CONTESTED_COLORS = ["#8B0000", "#4a0000"];

export function HexGrid() {
  const normalLayout = useCityStore((s) => s.layout);
  const replayActive = useCityStore((s) => s.replayActive);
  const replayLayout = useCityStore((s) => s.replayLayout);
  const layout = replayActive && replayLayout ? replayLayout : normalLayout;
  const selectedContributor = useCityStore((s) => s.selectedContributor);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const hexGeometry = useMemo(() => createHexGeometry(), []);
  const hexMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        roughness: 0.85,
        metalness: 0,
        flatShading: true,
      }),
    []
  );

  // Sorted hex entries for stable indexing
  const hexEntries = useMemo(() => {
    if (!layout?.hexGrid) return [];
    return Array.from(layout.hexGrid.entries());
  }, [layout?.hexGrid]);

  const hexCount = hexEntries.length;

  // Initialize positions
  useEffect(() => {
    if (!meshRef.current || hexCount === 0) return;

    hexEntries.forEach(([, tile], i) => {
      tempObject.position.set(tile.worldX, 0, tile.worldZ);
      tempObject.scale.set(1, 1, 1);
      tempObject.rotation.set(0, 0, 0);
      tempObject.updateMatrix();
      meshRef.current!.setMatrixAt(i, tempObject.matrix);

      // Set initial color
      if (tile.owner) {
        const village = layout?.villages.find(
          (v) => v.contributor.name === tile.owner
        );
        if (village) {
          const ageColor = getTerrainColor(tile.terrainAge);
          const ownerColor = village.contributor.color;
          // Blend age terrain with owner color
          tempColor.set(ageColor).lerp(new THREE.Color(ownerColor), 0.15);
        } else {
          tempColor.set(NEUTRAL_COLOR);
        }
      } else {
        tempColor.set(NEUTRAL_COLOR);
      }
      meshRef.current!.setColorAt(i, tempColor);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  }, [hexEntries, hexCount, layout?.villages]);

  // Animate contested tiles and selection highlighting
  useFrame((state) => {
    if (!meshRef.current || hexCount === 0) return;
    const time = state.clock.elapsedTime;
    let dirty = false;

    hexEntries.forEach(([, tile], i) => {
      if (tile.isContested && tile.owner) {
        // Pulse contested hexes
        const pulse = (Math.sin(time * 2) + 1) / 2;
        tempColor
          .set(CONTESTED_COLORS[0])
          .lerp(new THREE.Color(CONTESTED_COLORS[1]), pulse);
        meshRef.current!.setColorAt(i, tempColor);
        dirty = true;
      }

      // Dim hexes not owned by selected contributor
      if (selectedContributor && tile.owner && tile.owner !== selectedContributor) {
        const village = layout?.villages.find(
          (v) => v.contributor.name === tile.owner
        );
        if (village) {
          const ageColor = getTerrainColor(tile.terrainAge);
          tempColor.set(ageColor).lerp(new THREE.Color("#222222"), 0.5);
          meshRef.current!.setColorAt(i, tempColor);
          dirty = true;
        }
      } else if (selectedContributor && tile.owner === selectedContributor) {
        const village = layout?.villages.find(
          (v) => v.contributor.name === tile.owner
        );
        if (village) {
          const ageColor = getTerrainColor(tile.terrainAge);
          const ownerColor = village.contributor.color;
          tempColor.set(ageColor).lerp(new THREE.Color(ownerColor), 0.25);
          meshRef.current!.setColorAt(i, tempColor);
          dirty = true;
        }
      }
    });

    if (dirty && meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  });

  if (hexCount === 0) return null;

  return (
    <group>
      {/* Base grass plane (larger than hex grid for seamless edges) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <planeGeometry args={[300, 300]} />
        <meshStandardMaterial color="#2a4a1f" roughness={0.95} metalness={0} />
      </mesh>

      {/* Hex tile grid */}
      <instancedMesh
        ref={meshRef}
        args={[hexGeometry, hexMaterial, hexCount]}
        position={[0, 0.01, 0]}
      />
    </group>
  );
}
