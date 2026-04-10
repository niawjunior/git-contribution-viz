"use client";

import { useRef, useEffect } from "react";
import { useCityStore } from "@/lib/store";
import { hexToWorld, HEX_SIZE } from "@/lib/hex-grid";
import { getAgeDefinition } from "@/lib/game-engine";

export function Minimap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const normalLayout = useCityStore((s) => s.layout);
  const replayActive = useCityStore((s) => s.replayActive);
  const replayLayout = useCityStore((s) => s.replayLayout);
  const layout = replayActive && replayLayout ? replayLayout : normalLayout;
  const selectedContributor = useCityStore((s) => s.selectedContributor);
  const minimapVisible = useCityStore((s) => s.minimapVisible);

  useEffect(() => {
    if (!canvasRef.current || !layout) return;
    const ctx = canvasRef.current.getContext("2d")!;
    const SIZE = 180;

    ctx.fillStyle = "#0a1a0a";
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Compute world bounds from hex grid
    const gridRadius = layout.gridRadius;
    const worldSpan = gridRadius * HEX_SIZE * 2.5;
    const toCanvas = (w: number) => ((w + worldSpan) / (worldSpan * 2)) * SIZE;

    // Draw hex tiles
    if (layout.hexGrid) {
      for (const [, tile] of layout.hexGrid) {
        const cx = toCanvas(tile.worldX);
        const cy = toCanvas(tile.worldZ);
        const r = (HEX_SIZE / (worldSpan * 2)) * SIZE * 0.9;

        if (tile.owner) {
          const village = layout.villages.find(
            (v) => v.contributor.name === tile.owner
          );
          if (village) {
            const ageDef = getAgeDefinition(tile.terrainAge);
            ctx.fillStyle = ageDef.terrainColor + "88";
            // Draw small hex
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
              const angle = (Math.PI / 3) * i;
              const hx = cx + r * Math.cos(angle);
              const hz = cy + r * Math.sin(angle);
              if (i === 0) ctx.moveTo(hx, hz);
              else ctx.lineTo(hx, hz);
            }
            ctx.closePath();
            ctx.fill();

            // Owner tint overlay
            ctx.fillStyle = village.contributor.color + "44";
            ctx.fill();
          }
        }
      }
    }

    // Draw roads
    ctx.strokeStyle = "#5a4a2a";
    ctx.lineWidth = 0.5;
    layout.roads.forEach((road) => {
      ctx.beginPath();
      ctx.moveTo(toCanvas(road.from[0]), toCanvas(road.from[2]));
      ctx.lineTo(toCanvas(road.to[0]), toCanvas(road.to[2]));
      ctx.stroke();
    });

    // Draw village centers
    layout.villages.forEach((v) => {
      const x = toCanvas(v.center[0]);
      const y = toCanvas(v.center[2]);

      // Building dots
      v.buildings.slice(0, 20).forEach((b) => {
        const bx = toCanvas(b.position[0]);
        const by = toCanvas(b.position[2]);
        ctx.fillStyle = b.color + "44";
        ctx.fillRect(bx - 0.3, by - 0.3, 0.6, 0.6);
      });

      // Selected village highlight
      if (selectedContributor === v.contributor.name) {
        ctx.strokeStyle = "#FFD700";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Village center dot
      ctx.fillStyle = v.isActiveToday ? v.contributor.color : v.contributor.color + "88";
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Village name
      ctx.fillStyle = "#ffffff88";
      ctx.font = "5px monospace";
      ctx.textAlign = "center";
      ctx.fillText(v.contributor.name.split(" ")[0]?.slice(0, 4) || "", x, y + 7);
    });
  }, [layout, selectedContributor]);

  if (!minimapVisible) return null;

  return (
    <div className="absolute bottom-16 left-[310px] pointer-events-auto">
      <div className="bg-black/70 border border-amber-500/20 rounded-lg overflow-hidden">
        <div className="text-[8px] text-amber-400/60 text-center py-0.5 border-b border-amber-500/10 tracking-wider">
          TERRITORY MAP
        </div>
        <canvas ref={canvasRef} width={180} height={180} className="block" />
      </div>
    </div>
  );
}
