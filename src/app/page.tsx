"use client";

import dynamic from "next/dynamic";
import { useGitStream } from "@/hooks/useGitStream";
import { useGameEvents } from "@/hooks/useGameEvents";
import { HudOverlay } from "@/components/hud/HudOverlay";
import { useCityStore } from "@/lib/store";

const CyberScene = dynamic(
  () => import("@/components/three/CyberScene"),
  { ssr: false, loading: () => <LoadingScreen /> }
);

function LoadingScreen() {
  return (
    <div className="flex items-center justify-center w-full h-full bg-[#87CEEB]">
      <div className="text-center">
        <div className="text-5xl mb-4">🏘️</div>
        <div className="text-2xl font-bold text-amber-800 mb-2">
          DEV VILLAGE
        </div>
        <div className="text-sm text-amber-700/70">
          Building your village...
        </div>
        <div className="mt-4 flex justify-center gap-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 bg-amber-500 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  useGitStream();
  useGameEvents();
  const isLoading = useCityStore((s) => s.isLoading);
  const error = useCityStore((s) => s.error);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#87CEEB]">
      {error && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-red-900/80 border border-red-500 text-red-200 px-4 py-2 rounded text-sm">
          {error}
        </div>
      )}
      <CyberScene />
      {!isLoading && <HudOverlay />}
    </div>
  );
}
