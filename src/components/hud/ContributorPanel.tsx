"use client";

import { useMemo } from "react";
import { formatDistanceToNow } from "date-fns";
import { useCityStore } from "@/lib/store";
import { getLevelColor, getLevelEmoji, getCharacterEmoji, displayName, getAgeEmoji, getAgeName, getAgeColor } from "@/lib/color-utils";
import { getXpForNextLevel, getXpForCurrentLevel } from "@/lib/game-engine";

export function ContributorPanel() {
  const normalLayout = useCityStore((s) => s.layout);
  const normalGameStats = useCityStore((s) => s.gameStats);
  const normalSnapshot = useCityStore((s) => s.snapshot);
  const replayActive = useCityStore((s) => s.replayActive);
  const replayLayout = useCityStore((s) => s.replayLayout);
  const replayGameStats = useCityStore((s) => s.replayGameStats);
  const replaySnapshot = useCityStore((s) => s.replaySnapshot);
  const replayCommitCount = useCityStore((s) => s.replayCommitCount);
  const selectedContributor = useCityStore((s) => s.selectedContributor);
  const setSelectedContributor = useCityStore((s) => s.setSelectedContributor);

  const layout = replayActive && replayLayout ? replayLayout : normalLayout;
  const gameStats = replayActive ? replayGameStats : normalGameStats;
  const snapshot = replayActive && replaySnapshot ? replaySnapshot : normalSnapshot;

  const villages = layout?.villages ?? [];

  // Build map: contributor name → last commit message + time
  // Uses exact match first, then first-name fallback for name variants
  const lastCommitMap = useMemo(() => {
    const map = new Map<string, { message: string; date: string }>();
    if (!snapshot) return map;

    // Exact name match (commits are newest-first)
    for (const commit of snapshot.commits) {
      if (!map.has(commit.authorName)) {
        map.set(commit.authorName, { message: commit.message, date: commit.date });
      }
    }

    // Fallback: for contributors without a match, try first-name or partial match
    const contributorNames = villages.map((v) => v.contributor.name);
    for (const name of contributorNames) {
      if (map.has(name)) continue;
      const nameLower = name.toLowerCase();
      for (const commit of snapshot.commits) {
        const authorLower = commit.authorName.toLowerCase();
        if (authorLower === nameLower || authorLower.startsWith(nameLower) || nameLower.startsWith(authorLower)) {
          map.set(name, { message: commit.message, date: commit.date });
          break;
        }
      }
    }

    return map;
  }, [snapshot, villages]);

  if (villages.length === 0) return null;

  const maxCommits = villages[0]?.totalCommits || 1;

  return (
    <div className="absolute right-3 top-16 bottom-16 w-60 pointer-events-auto">
      <div
        className={`h-full backdrop-blur-md border rounded-lg overflow-hidden flex flex-col ${
          replayActive
            ? "bg-black/70 border-cyan-500/30"
            : "bg-black/60 border-amber-500/20"
        }`}
      >
        {/* Header */}
        <div
          className={`px-3 py-2 border-b flex items-center gap-2 ${
            replayActive ? "border-cyan-500/20" : "border-amber-500/20"
          }`}
        >
          <span
            className={`text-xs tracking-wider font-bold ${
              replayActive ? "text-cyan-400" : "text-amber-400"
            }`}
          >
            {replayActive ? "RANKINGS" : "LEADERBOARD"}
          </span>
          {replayActive && (
            <span className="text-[9px] text-cyan-300/60 tabular-nums">
              {replayCommitCount} commits
            </span>
          )}
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto px-1 py-1">
          {villages.map((village) => {
            const isSelected = selectedContributor === village.contributor.name;
            const barWidth = (village.totalCommits / maxCommits) * 100;
            const stats = gameStats.get(village.contributor.name);

            // XP progress bar
            const xpCurrent = stats?.xp ?? 0;
            const level = stats?.level ?? 0;
            const xpFloor = getXpForCurrentLevel(level);
            const xpCeiling = getXpForNextLevel(level);
            const xpProgress =
              xpCeiling > xpFloor
                ? ((xpCurrent - xpFloor) / (xpCeiling - xpFloor)) * 100
                : 100;

            return (
              <button
                key={`${village.contributor.name}-${village.rank}`}
                onClick={() =>
                  setSelectedContributor(
                    isSelected ? null : village.contributor.name
                  )
                }
                className={`w-full text-left py-1.5 px-2 rounded transition-all ${
                  isSelected
                    ? "bg-white/10 border border-amber-500/30"
                    : "hover:bg-white/5 border border-transparent"
                }`}
              >
                <div className="flex items-center gap-2">
                  {/* Rank */}
                  <span
                    className="text-sm font-bold w-5 text-center"
                    style={{ color: getLevelColor(village.level) }}
                  >
                    {village.rank}
                  </span>

                  {/* Character type */}
                  <span className="text-xs">
                    {getCharacterEmoji(village.characterType)}
                  </span>

                  {/* Name + level + streak */}
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] text-white/80 truncate">
                      {displayName(village.contributor.name)}
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      <span
                        className="text-[8px] px-1 rounded"
                        style={{
                          backgroundColor: getAgeColor(village.age) + "33",
                          color: getAgeColor(village.age),
                        }}
                      >
                        {getAgeEmoji(village.age)} {getAgeName(village.age)}
                      </span>
                      <span
                        className="text-[8px] px-1 rounded"
                        style={{
                          backgroundColor: getLevelColor(village.level) + "33",
                          color: getLevelColor(village.level),
                        }}
                      >
                        Lv.{level}
                      </span>
                      {village.isActiveToday && (
                        <span className="text-[8px] text-green-400">
                          🟢
                        </span>
                      )}
                      {stats && stats.streak >= 3 && (
                        <span className="text-[8px] text-orange-400">
                          🔥{stats.streak}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Score */}
                  <div className="text-right">
                    <div className="text-[11px] font-bold tabular-nums text-white/90">
                      {village.totalCommits}
                    </div>
                    {village.todayCommits > 0 && (
                      <div className="text-[9px] text-green-400">
                        +{village.todayCommits}
                      </div>
                    )}
                  </div>
                </div>

                {/* Commit bar */}
                <div className="h-1 bg-white/5 rounded-full mt-1 ml-7">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: village.contributor.color,
                      opacity: isSelected ? 1 : 0.6,
                    }}
                  />
                </div>

                {/* XP progress bar */}
                {stats && (
                  <div className="h-0.5 bg-amber-500/10 rounded-full mt-0.5 ml-7">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.min(100, xpProgress)}%`,
                        backgroundColor: "#FFD700",
                        opacity: 0.6,
                      }}
                    />
                  </div>
                )}

                {/* XP + territory info */}
                {stats && (
                  <div className="text-[8px] text-amber-400/40 ml-7 mt-0.5 tabular-nums">
                    {xpCurrent} XP
                    <span className="ml-1 text-white/25">
                      · {village.territoryHexes} hexes · {village.population} pop
                    </span>
                    {stats.achievements.length > 0 && (
                      <span className="ml-1">
                        · {stats.achievements.length} 🏅
                      </span>
                    )}
                  </div>
                )}

                {/* Last commit */}
                {lastCommitMap.has(village.contributor.name) && (() => {
                  const lc = lastCommitMap.get(village.contributor.name)!;
                  const timeAgo = formatDistanceToNow(new Date(lc.date), { addSuffix: true });
                  return (
                    <div className="ml-7 mt-1 text-[8px] text-white/30 truncate" title={lc.message}>
                      💬 {lc.message.length > 30 ? lc.message.slice(0, 30) + "…" : lc.message}
                      <span className="text-white/20 ml-1">{timeAgo}</span>
                    </div>
                  );
                })()}
              </button>
            );
          })}
        </div>

        {selectedContributor && (
          <div className="px-3 py-2 border-t border-amber-500/20">
            <button
              onClick={() => setSelectedContributor(null)}
              className="w-full text-[10px] text-amber-400/60 hover:text-amber-400 transition-colors"
            >
              CLEAR FILTER
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
