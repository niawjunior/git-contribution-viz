"use client";

import { useEffect } from "react";
import { useCityStore } from "@/lib/store";
import type { CursorMode } from "@/lib/types";

const MODES: { id: CursorMode; label: string; icon: string; shortcut: string; cursor: string }[] = [
  { id: "select", label: "SELECT", icon: "👆", shortcut: "1", cursor: "pointer" },
  { id: "orbit", label: "ORBIT", icon: "🔄", shortcut: "2", cursor: "grab" },
  { id: "pan", label: "PAN", icon: "✋", shortcut: "3", cursor: "move" },
  { id: "inspect", label: "INSPECT", icon: "🔍", shortcut: "4", cursor: "crosshair" },
];

export function CursorModeBar() {
  const cursorMode = useCityStore((s) => s.cursorMode);
  const setCursorMode = useCityStore((s) => s.setCursorMode);
  const showManual = useCityStore((s) => s.showManual);

  // Keyboard shortcuts 1-4
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (showManual) return;
      const map: Record<string, CursorMode> = { "1": "select", "2": "orbit", "3": "pan", "4": "inspect" };
      if (map[e.key]) setCursorMode(map[e.key]);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setCursorMode, showManual]);

  // Apply cursor style to canvas
  useEffect(() => {
    const canvas = document.querySelector("canvas");
    if (!canvas) return;
    const mode = MODES.find((m) => m.id === cursorMode);
    canvas.style.cursor = mode?.cursor || "default";
  }, [cursorMode]);

  return (
    <div className="absolute bottom-14 left-1/2 -translate-x-1/2 pointer-events-auto mb-1">
      <div className="flex items-center gap-0.5 px-2 py-1 bg-black/70 backdrop-blur-md border border-amber-500/20 rounded-full">
        <span className="text-[8px] text-white/30 tracking-wider mr-1">MODE</span>
        {MODES.map((mode) => (
          <button
            key={mode.id}
            onClick={() => setCursorMode(mode.id)}
            title={`${mode.label} (${mode.shortcut})`}
            className={`px-2 py-0.5 text-[9px] tracking-wider rounded-full transition-all ${
              cursorMode === mode.id
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                : "text-white/30 border border-transparent hover:text-white/50"
            }`}
          >
            {mode.icon} {mode.label}
            <span className="ml-0.5 opacity-40 text-[8px]">{mode.shortcut}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
