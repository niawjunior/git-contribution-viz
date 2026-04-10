"use client";

import { useEffect, useRef } from "react";
import { useCityStore } from "@/lib/store";
import { audioManager } from "@/lib/audio-manager";

export function useGameEvents() {
  const soundEnabled = useCityStore((s) => s.soundEnabled);
  const prevStatsRef = useRef<Map<string, { level: number; achievements: string[] }>>(new Map());

  // Sync audio manager with sound toggle
  useEffect(() => {
    audioManager.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Subscribe to store changes for sound triggers
  useEffect(() => {
    const unsub = useCityStore.subscribe((state, prev) => {
      if (!state.snapshot) return;

      // New commit events
      const newEventCount = state.pendingEvents.length - prev.pendingEvents.length;
      if (newEventCount > 0) {
        const newEvents = state.pendingEvents.slice(-newEventCount);
        for (const event of newEvents) {
          if (event.type === "commit") {
            audioManager.play("commit");
          }
          if (event.type === "merge") {
            audioManager.play("commit", 0.7);
          }
        }
      }

      // Level up and achievement detection
      if (state.gameStats !== prev.gameStats) {
        for (const [name, stats] of state.gameStats) {
          const prevData = prevStatsRef.current.get(name);

          if (prevData) {
            // Level up
            if (stats.level > prevData.level) {
              audioManager.play("levelup");
            }

            // New achievement
            const newAchievements = stats.achievements.filter(
              (a) => !prevData.achievements.includes(a)
            );
            if (newAchievements.length > 0) {
              audioManager.play("achievement");
            }
          }

          prevStatsRef.current.set(name, {
            level: stats.level,
            achievements: [...stats.achievements],
          });
        }
      }
    });

    return unsub;
  }, []);
}
