"use client";

import { useCityStore } from "@/lib/store";
import { getBuildingStyleLabel, getBuildingStyleEmoji } from "@/lib/building-styles";
import type { VillageBuilding } from "@/lib/types";
import { useMemo } from "react";
import { displayName } from "@/lib/color-utils";

export function BuildingInfoCard() {
  const normalSnapshot = useCityStore((s) => s.snapshot);
  const replayActive = useCityStore((s) => s.replayActive);
  const replaySnapshot = useCityStore((s) => s.replaySnapshot);
  const normalLayout = useCityStore((s) => s.layout);
  const replayLayout = useCityStore((s) => s.replayLayout);
  const hoveredFile = useCityStore((s) => s.hoveredFile);

  const snapshot = replayActive && replaySnapshot ? replaySnapshot : normalSnapshot;
  const layout = replayActive && replayLayout ? replayLayout : normalLayout;

  const building: VillageBuilding | null = useMemo(() => {
    if (!hoveredFile || !layout) return null;
    for (const village of layout.villages) {
      const found = village.buildings.find((b) => b.fileNode.path === hoveredFile);
      if (found) return found;
    }
    return null;
  }, [hoveredFile, layout]);

  if (!building || !snapshot) return null;

  const file = building.fileNode;
  const bbBase = snapshot.bitbucketBase;
  const branch = snapshot.defaultBranch;
  const fileUrl = `${bbBase}/src/${branch}/${file.path}`;
  const historyUrl = `${bbBase}/history/${branch}/${file.path}`;
  const styleName = getBuildingStyleLabel(building.style);
  const styleEmoji = getBuildingStyleEmoji(building.style);

  return (
    <div className="absolute top-14 left-1/2 -translate-x-1/2 pointer-events-auto z-50">
      <div className="bg-black/85 backdrop-blur-md border border-amber-500/30 rounded-lg px-4 py-3 min-w-[300px] max-w-[400px] shadow-lg shadow-black/50">
        {/* File path */}
        <div className="text-amber-400 text-xs font-bold mb-1 truncate">
          {styleEmoji} {file.path}
        </div>

        {/* Style badge */}
        <div className="flex items-center gap-2 mb-2">
          <span
            className="text-[9px] px-1.5 py-0.5 rounded"
            style={{
              backgroundColor: building.color + "33",
              color: building.color,
            }}
          >
            {styleName}
          </span>
          <span className="text-[9px] text-white/40">
            Height: {building.height.toFixed(1)}
          </span>
        </div>

        {/* Stats */}
        <div className="flex gap-4 text-[10px] text-white/50 mb-2">
          <span>
            <span className="text-white/80 font-bold">{file.commitCount}</span> commits
          </span>
          <span>
            <span className="text-white/80">~{file.totalLines}</span> lines
          </span>
        </div>

        {/* Top contributors */}
        {file.topContributors.length > 0 && (
          <div className="text-[10px] text-white/40 mb-2">
            <span className="text-white/60">Top contributors: </span>
            {file.topContributors.map((name, i) => (
              <span key={name}>
                {i > 0 && ", "}
                <span className="text-white/70">{displayName(name)}</span>
              </span>
            ))}
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2 mt-2">
          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[9px] px-2 py-1 bg-amber-500/20 text-amber-300 rounded hover:bg-amber-500/30 transition-colors"
          >
            View File →
          </a>
          <a
            href={historyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[9px] px-2 py-1 bg-white/5 text-white/50 rounded hover:bg-white/10 hover:text-white/70 transition-colors"
          >
            History
          </a>
        </div>
      </div>
    </div>
  );
}
