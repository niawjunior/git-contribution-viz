"use client";

import { useMemo } from "react";
import { useCityStore } from "@/lib/store";
import { generateDailyQuests } from "@/lib/game-engine";

export function QuestTracker() {
  const gameStats = useCityStore((s) => s.gameStats);

  // Use the first contributor's stats for quests (the viewer)
  // In a real multiplayer scenario, this would be the logged-in user
  const quests = useMemo(() => {
    if (gameStats.size === 0) return [];
    const firstStats = gameStats.values().next().value;
    if (!firstStats) return [];
    return generateDailyQuests(firstStats);
  }, [gameStats]);

  if (quests.length === 0) return null;

  return (
    <div className="absolute bottom-14 left-1/2 -translate-x-1/2 translate-y-[-100%] mb-2 pointer-events-auto">
      <div className="bg-black/60 backdrop-blur-md border border-amber-500/20 rounded-lg px-3 py-2 min-w-[240px]">
        <div className="text-[8px] text-amber-400/60 tracking-wider mb-1.5 font-bold">
          DAILY QUESTS
        </div>
        {quests.map((quest) => (
          <div key={quest.id} className="flex items-center gap-2 py-0.5">
            <span className="text-[10px]">
              {quest.completed ? "✅" : "⬜"}
            </span>
            <div className="flex-1 min-w-0">
              <div
                className={`text-[10px] ${
                  quest.completed ? "text-green-400 line-through" : "text-white/70"
                }`}
              >
                {quest.label}
              </div>
              <div className="h-0.5 bg-white/10 rounded-full mt-0.5">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${(quest.progress / quest.target) * 100}%`,
                    backgroundColor: quest.completed ? "#4ade80" : "#f59e0b",
                  }}
                />
              </div>
            </div>
            <span className="text-[9px] text-white/40 tabular-nums">
              {quest.progress}/{quest.target}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
