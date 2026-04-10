"use client";

import { useCityStore } from "@/lib/store";

const WEATHER_LABELS: Record<string, string> = {
  pollen: "🌤 POLLEN",
  rain: "🌧 RAIN",
  snow: "❄️ SNOW",
  clear: "☀️ CLEAR",
};

export function ControlPanel() {
  const weatherMode = useCityStore((s) => s.weatherMode);
  const particlesEnabled = useCityStore((s) => s.particlesEnabled);
  const autoRotate = useCityStore((s) => s.autoRotate);
  const showActivityFeed = useCityStore((s) => s.showActivityFeed);
  const soundEnabled = useCityStore((s) => s.soundEnabled);
  const minimapVisible = useCityStore((s) => s.minimapVisible);
  const cycleWeather = useCityStore((s) => s.cycleWeather);
  const toggleParticles = useCityStore((s) => s.toggleParticles);
  const toggleAutoRotate = useCityStore((s) => s.toggleAutoRotate);
  const toggleActivityFeed = useCityStore((s) => s.toggleActivityFeed);
  const toggleSound = useCityStore((s) => s.toggleSound);
  const toggleMinimap = useCityStore((s) => s.toggleMinimap);
  const toggleManual = useCityStore((s) => s.toggleManual);

  return (
    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 pointer-events-auto">
      <div className="flex items-center gap-1 px-3 py-2 bg-black/70 backdrop-blur-md border border-amber-500/20 rounded-full">
        <ToggleButton
          label={WEATHER_LABELS[weatherMode]}
          active={weatherMode !== "clear"}
          onClick={cycleWeather}
        />
        <ToggleButton
          label="✨ EFFECTS"
          active={particlesEnabled}
          onClick={toggleParticles}
        />
        <ToggleButton
          label="🔄 ROTATE"
          active={autoRotate}
          onClick={toggleAutoRotate}
        />
        <ToggleButton
          label="📜 LOG"
          active={showActivityFeed}
          onClick={toggleActivityFeed}
        />
        <ToggleButton
          label="🗺️ MAP"
          active={minimapVisible}
          onClick={toggleMinimap}
        />
        <ToggleButton
          label="🔊 SOUND"
          active={soundEnabled}
          onClick={toggleSound}
        />
        <div className="w-px h-4 bg-white/10 mx-1" />
        <ToggleButton
          label="📖 MANUAL"
          active={false}
          onClick={toggleManual}
        />
      </div>
    </div>
  );
}

function ToggleButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 text-[10px] tracking-wider rounded-full transition-all ${
        active
          ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
          : "text-white/30 border border-white/10 hover:text-white/50"
      }`}
    >
      {label}
    </button>
  );
}
