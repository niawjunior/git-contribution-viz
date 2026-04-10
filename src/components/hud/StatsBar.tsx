"use client";

import { useState, useEffect } from "react";
import { useCityStore } from "@/lib/store";
import { RepoSwitcher } from "./RepoSwitcher";

function useRealtimeClock() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

export function StatsBar() {
  const normalSnapshot = useCityStore((s) => s.snapshot);
  const replayActive = useCityStore((s) => s.replayActive);
  const replaySnapshot = useCityStore((s) => s.replaySnapshot);
  const normalGameStats = useCityStore((s) => s.gameStats);
  const replayGameStats = useCityStore((s) => s.replayGameStats);
  const normalLayout = useCityStore((s) => s.layout);
  const replayLayout = useCityStore((s) => s.replayLayout);

  const snapshot = replayActive && replaySnapshot ? replaySnapshot : normalSnapshot;
  const gameStats = replayActive ? replayGameStats : normalGameStats;
  const layout = replayActive && replayLayout ? replayLayout : normalLayout;

  const isConnected = useCityStore((s) => s.isConnected);
  const clock = useRealtimeClock();

  if (!snapshot) return null;

  const activeBranches = snapshot.branches.filter((b) => !b.isMerged).length;
  const recentContributors = snapshot.contributors.filter(
    (c) => c.commitCount > 5
  ).length;

  // Count total achievements unlocked across all players
  let totalAchievements = 0;
  let totalPopulation = 0;
  gameStats.forEach((stats) => {
    totalAchievements += stats.achievements.length;
    totalPopulation += stats.population;
  });

  // Count active players today
  const activeTodayCount = layout?.villages.filter((v) => v.isActiveToday).length ?? 0;

  // Count total territory hexes claimed
  let totalTerritory = 0;
  if (layout?.hexGrid) {
    for (const [, tile] of layout.hexGrid) {
      if (tile.owner) totalTerritory++;
    }
  }

  const hours = clock.getHours().toString().padStart(2, "0");
  const minutes = clock.getMinutes().toString().padStart(2, "0");
  const seconds = clock.getSeconds().toString().padStart(2, "0");

  return (
    <div className="flex items-center gap-6 px-4 py-2 bg-black/70 backdrop-blur-md border-b border-amber-500/20">
      {/* Logo */}
      <div className="text-amber-400 font-bold text-lg tracking-wider">
        🏘️ DEV VILLAGE
      </div>

      <RepoSwitcher />

      <div className="h-4 w-px bg-amber-500/30" />

      {/* Stats */}
      <Stat label="COMMITS" value={snapshot.totalCommits} />
      <Stat label="BRANCHES" value={activeBranches} />
      <Stat label="KINGDOMS" value={recentContributors} />
      <Stat label="ACTIVE" value={activeTodayCount} highlight />
      <Stat label="POP" value={totalPopulation} />
      <Stat label="HEXES" value={totalTerritory} />
      <Stat label="MERGES" value={snapshot.totalMerges} />
      <Stat label="🏅" value={totalAchievements} />

      {/* Clock + Connection status */}
      <div className="ml-auto flex items-center gap-4">
        <div className="text-amber-300/80 font-bold text-sm tabular-nums tracking-widest">
          {hours}
          <span className="animate-pulse">:</span>
          {minutes}
          <span className="text-amber-300/40">:{seconds}</span>
        </div>
        <div className="h-4 w-px bg-amber-500/20" />
        <div className="flex items-center gap-2">
          {replayActive ? (
            <>
              <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-xs text-cyan-400 font-bold">
                REPLAY
              </span>
            </>
          ) : (
            <>
              <div
                className={`w-2 h-2 rounded-full ${
                  isConnected
                    ? "bg-green-400 animate-pulse"
                    : "bg-red-500"
                }`}
              />
              <span className="text-xs text-white/50">
                {isConnected ? "LIVE" : "OFFLINE"}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <span className={`text-sm font-bold tabular-nums ${highlight ? "text-green-400" : "text-amber-300"}`}>
        {value.toLocaleString()}
      </span>
      <span className="text-white/40 text-[10px] tracking-wider">{label}</span>
    </div>
  );
}
