"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useCityStore } from "@/lib/store";
import { computeBorderEdges } from "@/lib/hex-grid";

export function TerritoryBorders() {
  const normalLayout = useCityStore((s) => s.layout);
  const replayActive = useCityStore((s) => s.replayActive);
  const replayLayout = useCityStore((s) => s.replayLayout);
  const layout = replayActive && replayLayout ? replayLayout : normalLayout;

  const borderLines = useMemo(() => {
    if (!layout?.hexGrid || !layout.villages) return null;

    // Build color map from villages
    const colorMap = new Map<string, string>();
    for (const village of layout.villages) {
      colorMap.set(village.contributor.name, village.contributor.color);
    }

    const edges = computeBorderEdges(layout.hexGrid, colorMap);
    if (edges.length === 0) return null;

    // Group edges by color for efficient rendering
    const edgesByColor = new Map<string, Array<{ x1: number; z1: number; x2: number; z2: number }>>();
    for (const edge of edges) {
      const color = edge.ownerColor;
      if (!edgesByColor.has(color)) edgesByColor.set(color, []);
      edgesByColor.get(color)!.push(edge);
    }

    const groups: Array<{ positions: Float32Array; color: string; count: number }> = [];

    for (const [color, colorEdges] of edgesByColor) {
      const positions = new Float32Array(colorEdges.length * 6); // 2 points * 3 coords
      colorEdges.forEach((edge, i) => {
        positions[i * 6 + 0] = edge.x1;
        positions[i * 6 + 1] = 0.15; // slightly above ground
        positions[i * 6 + 2] = edge.z1;
        positions[i * 6 + 3] = edge.x2;
        positions[i * 6 + 4] = 0.15;
        positions[i * 6 + 5] = edge.z2;
      });
      groups.push({ positions, color, count: colorEdges.length * 2 });
    }

    return groups;
  }, [layout?.hexGrid, layout?.villages]);

  if (!borderLines) return null;

  return (
    <group>
      {borderLines.map((group, idx) => {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
          "position",
          new THREE.Float32BufferAttribute(group.positions, 3)
        );
        return (
          <lineSegments key={`border-${idx}`} geometry={geometry}>
            <lineBasicMaterial
              color={group.color}
              linewidth={2}
              transparent
              opacity={0.7}
            />
          </lineSegments>
        );
      })}
    </group>
  );
}
