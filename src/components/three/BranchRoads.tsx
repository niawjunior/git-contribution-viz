"use client";

import { Line } from "@react-three/drei";
import * as THREE from "three";
import type { VillageRoad } from "@/lib/types";

interface BranchRoadsProps {
  roads: VillageRoad[];
}

function Road({ road }: { road: VillageRoad }) {
  const from = new THREE.Vector3(...road.from).setY(0.05);
  const to = new THREE.Vector3(...road.to).setY(0.05);

  return (
    <Line
      points={[from, to]}
      color="#8B7355"
      lineWidth={2}
      transparent
      opacity={0.5}
    />
  );
}

export function BranchRoads({ roads }: BranchRoadsProps) {
  return (
    <group>
      {roads.map((road, i) => (
        <Road key={`${road.fromContributor}-${road.toContributor}-${i}`} road={road} />
      ))}
    </group>
  );
}
