"use client";

import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { useCityStore } from "@/lib/store";

const tempObject = new THREE.Object3D();
const tempColor = new THREE.Color();

const TREES_PER_VILLAGE = 8;
const BUSHES_PER_VILLAGE = 6;

// Deterministic pseudo-random
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function VegetationLayer() {
  const normalLayout = useCityStore((s) => s.layout);
  const replayActive = useCityStore((s) => s.replayActive);
  const replayLayout = useCityStore((s) => s.replayLayout);
  const layout = replayActive && replayLayout ? replayLayout : normalLayout;
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const foliage1Ref = useRef<THREE.InstancedMesh>(null);
  const foliage2Ref = useRef<THREE.InstancedMesh>(null);
  const bushRef = useRef<THREE.InstancedMesh>(null);

  const { treePositions, bushPositions } = useMemo(() => {
    if (!layout) return { treePositions: [], bushPositions: [] };

    const trees: Array<{ x: number; z: number; scale: number; seed: number }> = [];
    const bushes: Array<{ x: number; z: number; scale: number }> = [];

    layout.villages.forEach((v, vi) => {
      // Trees around village perimeter
      for (let i = 0; i < TREES_PER_VILLAGE; i++) {
        const seed = vi * 100 + i;
        const angle = (i / TREES_PER_VILLAGE) * Math.PI * 2 + vi * 0.7;
        const r = v.plotRadius + 1.5 + seededRandom(seed) * 2;
        trees.push({
          x: v.center[0] + Math.cos(angle) * r,
          z: v.center[2] + Math.sin(angle) * r,
          scale: 0.6 + seededRandom(seed + 50) * 0.6,
          seed,
        });
      }

      // Bushes scattered between trees
      for (let i = 0; i < BUSHES_PER_VILLAGE; i++) {
        const seed = vi * 200 + i;
        const angle = (i / BUSHES_PER_VILLAGE) * Math.PI * 2 + vi * 1.3;
        const r = v.plotRadius + 0.5 + seededRandom(seed) * 1.5;
        bushes.push({
          x: v.center[0] + Math.cos(angle) * r,
          z: v.center[2] + Math.sin(angle) * r,
          scale: 0.3 + seededRandom(seed + 30) * 0.3,
        });
      }
    });

    return { treePositions: trees, bushPositions: bushes };
  }, [layout]);

  // Set up tree instances
  useEffect(() => {
    if (!trunkRef.current || !foliage1Ref.current || !foliage2Ref.current) return;
    if (treePositions.length === 0) return;

    treePositions.forEach((tree, i) => {
      const rotation = seededRandom(tree.seed + 99) * Math.PI * 2;

      // Trunk
      tempObject.position.set(tree.x, 0.6 * tree.scale, tree.z);
      tempObject.scale.set(tree.scale * 0.8, tree.scale, tree.scale * 0.8);
      tempObject.rotation.set(0, rotation, 0);
      tempObject.updateMatrix();
      trunkRef.current!.setMatrixAt(i, tempObject.matrix);
      tempColor.set("#5D4037");
      trunkRef.current!.setColorAt(i, tempColor);

      // Lower foliage
      tempObject.position.set(tree.x, 1.3 * tree.scale, tree.z);
      tempObject.scale.set(tree.scale * 1.2, tree.scale, tree.scale * 1.2);
      tempObject.rotation.set(0, rotation, 0);
      tempObject.updateMatrix();
      foliage1Ref.current!.setMatrixAt(i, tempObject.matrix);
      const greenVariation = 0.15 + seededRandom(tree.seed + 77) * 0.15;
      tempColor.setHSL(0.28 + seededRandom(tree.seed + 11) * 0.06, 0.6, greenVariation + 0.2);
      foliage1Ref.current!.setColorAt(i, tempColor);

      // Upper foliage
      tempObject.position.set(tree.x, 1.9 * tree.scale, tree.z);
      tempObject.scale.set(tree.scale * 0.85, tree.scale * 0.8, tree.scale * 0.85);
      tempObject.updateMatrix();
      foliage2Ref.current!.setMatrixAt(i, tempObject.matrix);
      tempColor.setHSL(0.3 + seededRandom(tree.seed + 22) * 0.05, 0.65, greenVariation + 0.25);
      foliage2Ref.current!.setColorAt(i, tempColor);
    });

    trunkRef.current.instanceMatrix.needsUpdate = true;
    trunkRef.current.instanceColor!.needsUpdate = true;
    foliage1Ref.current.instanceMatrix.needsUpdate = true;
    foliage1Ref.current.instanceColor!.needsUpdate = true;
    foliage2Ref.current.instanceMatrix.needsUpdate = true;
    foliage2Ref.current.instanceColor!.needsUpdate = true;
  }, [treePositions]);

  // Set up bush instances
  useEffect(() => {
    if (!bushRef.current || bushPositions.length === 0) return;

    bushPositions.forEach((bush, i) => {
      tempObject.position.set(bush.x, bush.scale * 0.3, bush.z);
      tempObject.scale.set(bush.scale, bush.scale * 0.7, bush.scale);
      tempObject.rotation.set(0, 0, 0);
      tempObject.updateMatrix();
      bushRef.current!.setMatrixAt(i, tempObject.matrix);
      tempColor.setHSL(0.28, 0.55, 0.25 + Math.random() * 0.1);
      bushRef.current!.setColorAt(i, tempColor);
    });

    bushRef.current.instanceMatrix.needsUpdate = true;
    bushRef.current.instanceColor!.needsUpdate = true;
  }, [bushPositions]);

  if (treePositions.length === 0) return null;

  return (
    <group>
      {/* Tree trunks */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, treePositions.length]}>
        <cylinderGeometry args={[0.08, 0.12, 1.2, 6]} />
        <meshStandardMaterial color="#5D4037" roughness={0.9} />
      </instancedMesh>

      {/* Lower foliage */}
      <instancedMesh ref={foliage1Ref} args={[undefined, undefined, treePositions.length]}>
        <sphereGeometry args={[0.5, 8, 6]} />
        <meshStandardMaterial color="#2E7D32" roughness={0.8} />
      </instancedMesh>

      {/* Upper foliage */}
      <instancedMesh ref={foliage2Ref} args={[undefined, undefined, treePositions.length]}>
        <sphereGeometry args={[0.35, 8, 6]} />
        <meshStandardMaterial color="#388E3C" roughness={0.8} />
      </instancedMesh>

      {/* Bushes */}
      <instancedMesh ref={bushRef} args={[undefined, undefined, bushPositions.length]}>
        <sphereGeometry args={[0.5, 6, 4]} />
        <meshStandardMaterial color="#33691E" roughness={0.9} />
      </instancedMesh>
    </group>
  );
}
