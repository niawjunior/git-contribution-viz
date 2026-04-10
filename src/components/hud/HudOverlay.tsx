"use client";

import { useCityStore } from "@/lib/store";
import { StatsBar } from "./StatsBar";
import { ActivityFeed } from "./ActivityFeed";
import { ContributorPanel } from "./ContributorPanel";
import { ControlPanel } from "./ControlPanel";
import { BuildingInfoCard } from "./BuildingInfoCard";
import { Minimap } from "./Minimap";
import { AchievementToast } from "./AchievementToast";
import { QuestTracker } from "./QuestTracker";
import { CursorModeBar } from "./CursorModeBar";
import { GameManual } from "./GameManual";
import { ReplayTimeline } from "./ReplayTimeline";

export function HudOverlay() {
  const showHud = useCityStore((s) => s.showHud);

  if (!showHud) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-10">
      {/* Top stats bar */}
      <div className="pointer-events-auto">
        <StatsBar />
      </div>

      {/* Replay timeline - center top */}
      <ReplayTimeline />

      {/* Achievement toasts */}
      <AchievementToast />

      {/* Activity feed - left */}
      <ActivityFeed />

      {/* Contributor panel - right */}
      <ContributorPanel />

      {/* Minimap - bottom right */}
      <Minimap />

      {/* Building info card - top center (replaces FileTooltip) */}
      <BuildingInfoCard />

      {/* Quest tracker - above control panel */}
      <QuestTracker />

      {/* Cursor mode bar - above control panel */}
      <CursorModeBar />

      {/* Controls - bottom center */}
      <ControlPanel />

      {/* Game manual modal */}
      <GameManual />
    </div>
  );
}
