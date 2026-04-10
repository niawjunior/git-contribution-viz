"use client";

import { useMemo, useCallback } from "react";
import { Html } from "@react-three/drei";
import { useCityStore } from "@/lib/store";
import { getLevelColor, getLevelEmoji, getCharacterEmoji, displayName, getAgeEmoji, getAgeName, getAgeColor } from "@/lib/color-utils";
import { BranchRoads } from "./BranchRoads";
import { StyleInstancedMesh } from "./StyleInstancedMesh";
import { GLBBuildingGroup } from "./GLBBuildingGroup";
import { CraneEffect } from "./CraneEffect";
import { shouldUseGLB } from "@/lib/building-models";
import type { BuildingStyle, VillageBuilding, HistoricalAge } from "@/lib/types";

const ALL_STYLES: BuildingStyle[] = [
  "officeTower", "dataCenter", "artGallery", "factory", "warehouse",
  "library", "monument", "controlTower", "bunker", "house",
];

const ALL_AGES: HistoricalAge[] = ["stone", "bronze", "iron", "medieval", "imperial", "modern"];

export function BuildingDistricts() {
  const normalLayout = useCityStore((s) => s.layout);
  const replayActive = useCityStore((s) => s.replayActive);
  const replayLayout = useCityStore((s) => s.replayLayout);
  const normalGameStats = useCityStore((s) => s.gameStats);
  const replayGameStats = useCityStore((s) => s.replayGameStats);
  const setHoveredFile = useCityStore((s) => s.setHoveredFile);
  const constructionSites = useCityStore((s) => s.constructionSites);

  // Use replay data when replay is active, otherwise normal
  const layout = replayActive && replayLayout ? replayLayout : normalLayout;
  const gameStats = replayActive ? replayGameStats : normalGameStats;

  const allBuildings = useMemo(() => {
    if (!layout) return [];
    return layout.villages.flatMap((v) => v.buildings);
  }, [layout]);

  // Build a map from villageIndex -> age
  const villageAgeMap = useMemo(() => {
    const map = new Map<number, HistoricalAge>();
    if (!layout) return map;
    layout.villages.forEach((v, idx) => {
      map.set(idx, v.age);
    });
    return map;
  }, [layout]);

  // Group buildings by (style, age) tuple for procedural rendering
  const buildingsByStyleAge = useMemo(() => {
    const map = new Map<string, VillageBuilding[]>();
    allBuildings.forEach((b) => {
      const age = villageAgeMap.get(b.villageIndex) || "stone";
      if (shouldUseGLB(age)) return; // skip GLB ages
      const key = `${b.style}:${age}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(b);
    });
    return map;
  }, [allBuildings, villageAgeMap]);

  // Group buildings by age for GLB rendering
  const buildingsByAge = useMemo(() => {
    const map = new Map<HistoricalAge, VillageBuilding[]>();
    allBuildings.forEach((b) => {
      const age = villageAgeMap.get(b.villageIndex) || "stone";
      if (!shouldUseGLB(age)) return; // skip procedural ages
      if (!map.has(age)) map.set(age, []);
      map.get(age)!.push(b);
    });
    return map;
  }, [allBuildings, villageAgeMap]);

  // Active construction sites with positions
  const activeCranes = useMemo(() => {
    const cranes: Array<{ position: [number, number, number]; height: number; key: string }> = [];
    constructionSites.forEach((timestamp, filePath) => {
      if (Date.now() - timestamp < 4000) {
        const building = allBuildings.find((b) => b.fileNode.path === filePath);
        if (building) {
          cranes.push({
            position: [building.position[0], 0, building.position[2]],
            height: building.height,
            key: `crane-${filePath}`,
          });
        }
      }
    });
    return cranes;
  }, [constructionSites, allBuildings]);

  const handleBuildingClick = useCallback((building: VillageBuilding) => {
    window.open(building.bitbucketFileUrl, "_blank");
  }, []);

  const handleBuildingHover = useCallback(
    (building: VillageBuilding | null) => {
      setHoveredFile(building?.fileNode.path ?? null);
    },
    [setHoveredFile]
  );

  if (!layout || allBuildings.length === 0) return null;

  return (
    <group>
      {/* Procedural buildings (stone, bronze, modern) */}
      {ALL_STYLES.flatMap((style) =>
        ALL_AGES.map((age) => {
          if (shouldUseGLB(age)) return null;
          const key = `${style}:${age}`;
          const buildings = buildingsByStyleAge.get(key);
          if (!buildings || buildings.length === 0) return null;
          return (
            <StyleInstancedMesh
              key={key}
              style={style}
              age={age}
              buildings={buildings}
              onBuildingClick={handleBuildingClick}
              onBuildingHover={handleBuildingHover}
            />
          );
        })
      )}

      {/* GLB buildings (iron, medieval, imperial) */}
      {ALL_AGES.map((age) => {
        if (!shouldUseGLB(age)) return null;
        const buildings = buildingsByAge.get(age);
        if (!buildings || buildings.length === 0) return null;
        return (
          <GLBBuildingGroup
            key={`glb-${age}`}
            age={age}
            buildings={buildings}
            onBuildingClick={handleBuildingClick}
            onBuildingHover={handleBuildingHover}
          />
        );
      })}

      {/* Construction cranes */}
      {activeCranes.map((crane) => (
        <CraneEffect
          key={crane.key}
          position={crane.position}
          buildingHeight={crane.height}
        />
      ))}

      {/* Village name labels with age info */}
      {layout.villages.map((village) => {
        const stats = gameStats.get(village.contributor.name);
        return (
          <Html
            key={`label-${village.contributor.name}-${village.rank}`}
            position={[village.center[0], 10, village.center[2]]}
            center
            distanceFactor={20}
            zIndexRange={[0, 0]}
            style={{ pointerEvents: "none", zIndex: 0 }}
          >
            <div className="text-center whitespace-nowrap select-none">
              <div className="text-white text-sm font-bold bg-black/60 px-3 py-1 rounded-lg backdrop-blur-sm">
                {getCharacterEmoji(village.characterType)}{" "}
                {displayName(village.contributor.name)}
                <span
                  className="ml-1.5 text-[10px] font-normal"
                  style={{ color: getLevelColor(village.level) }}
                >
                  {getLevelEmoji(village.level)} #{village.rank}
                </span>
              </div>
              {/* Age badge */}
              <div className="text-[9px] mt-0.5" style={{ color: getAgeColor(village.age) }}>
                {getAgeEmoji(village.age)} {getAgeName(village.age)} Age
                <span className="text-white/30 ml-1">
                  · {village.territoryHexes} hexes · {village.population} pop
                </span>
              </div>
              {stats && stats.streak >= 3 && (
                <div className="text-[10px] text-orange-400 mt-0.5">
                  🔥 {stats.streak} day streak
                </div>
              )}
              {village.todayCommits > 0 && (
                <div className="text-[10px] text-green-400 mt-0.5">
                  +{village.todayCommits} today
                </div>
              )}
              {stats && (
                <div className="text-[9px] text-amber-300/60 mt-0.5">
                  Lv.{stats.level} · {stats.xp} XP
                </div>
              )}
            </div>
          </Html>
        );
      })}

      {/* Roads */}
      <BranchRoads roads={layout.roads} />
    </group>
  );
}
