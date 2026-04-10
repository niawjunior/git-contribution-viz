"use client";

import { useState, useRef, useCallback } from "react";
import { useCityStore } from "@/lib/store";
import { useReplay } from "@/hooks/useReplay";
import { REPLAY_SPEEDS } from "@/lib/replay-engine";
import type { ReplayTimeRange, ReplaySpeed } from "@/lib/replay-engine";

const TIME_RANGES: { label: string; value: ReplayTimeRange }[] = [
  { label: "DAY", value: "day" },
  { label: "WEEK", value: "week" },
  { label: "MONTH", value: "month" },
  { label: "ALL", value: "all" },
];

function formatReplayTime(timestamp: number): string {
  if (!timestamp) return "--:--";
  const d = new Date(timestamp);
  const month = d.toLocaleString("en", { month: "short" });
  const day = d.getDate();
  const hours = d.getHours().toString().padStart(2, "0");
  const mins = d.getMinutes().toString().padStart(2, "0");
  return `${month} ${day} ${hours}:${mins}`;
}

function formatDuration(startTime: number, endTime: number): string {
  const diffMs = endTime - startTime;
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h`;
  const mins = Math.floor(diffMs / (1000 * 60));
  return `${mins}m`;
}

export function ReplayTimeline() {
  const snapshot = useCityStore((s) => s.snapshot);
  const replayActive = useCityStore((s) => s.replayActive);
  const replayPlaying = useCityStore((s) => s.replayPlaying);
  const replaySpeed = useCityStore((s) => s.replaySpeed);
  const replayTimeRange = useCityStore((s) => s.replayTimeRange);
  const replayProgress = useCityStore((s) => s.replayProgress);
  const replayCurrentTime = useCityStore((s) => s.replayCurrentTime);
  const replayStartTime = useCityStore((s) => s.replayStartTime);
  const replayEndTime = useCityStore((s) => s.replayEndTime);
  const replayCommitCount = useCityStore((s) => s.replayCommitCount);
  const replayTotalCommits = useCityStore((s) => s.replayTotalCommits);

  const startReplay = useCityStore((s) => s.startReplay);
  const stopReplay = useCityStore((s) => s.stopReplay);
  const setReplayPlaying = useCityStore((s) => s.setReplayPlaying);
  const setReplaySpeed = useCityStore((s) => s.setReplaySpeed);
  const setReplayTimeRange = useCityStore((s) => s.setReplayTimeRange);

  const { seekTo } = useReplay();

  const progressBarRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleProgressClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!progressBarRef.current || !replayActive) return;
      const rect = progressBarRef.current.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      seekTo(progress);
    },
    [replayActive, seekTo]
  );

  const handleProgressDrag = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isDragging || !progressBarRef.current || !replayActive) return;
      const rect = progressBarRef.current.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      seekTo(progress);
    },
    [isDragging, replayActive, seekTo]
  );

  const cycleSpeed = useCallback(() => {
    const idx = REPLAY_SPEEDS.indexOf(replaySpeed);
    const next = REPLAY_SPEEDS[(idx + 1) % REPLAY_SPEEDS.length];
    setReplaySpeed(next);
  }, [replaySpeed, setReplaySpeed]);

  if (!snapshot) return null;

  // Collapsed state - just show a small replay button
  if (isCollapsed && !replayActive) {
    return (
      <div className="absolute top-12 left-1/2 -translate-x-1/2 pointer-events-auto z-20">
        <button
          onClick={() => setIsCollapsed(false)}
          className="bg-black/70 backdrop-blur-md border border-amber-500/30 rounded-lg px-3 py-1.5 text-amber-400 text-xs font-bold hover:bg-black/80 hover:border-amber-500/50 transition-all"
          title="Open Replay Timeline"
        >
          REPLAY
        </button>
      </div>
    );
  }

  return (
    <div className="absolute top-12 left-1/2 -translate-x-1/2 pointer-events-auto z-20">
      <div
        className={`bg-black/80 backdrop-blur-md border rounded-xl transition-all duration-300 ${
          replayActive
            ? "border-cyan-500/50 shadow-[0_0_20px_rgba(0,200,255,0.15)]"
            : "border-amber-500/30"
        }`}
        style={{ minWidth: replayActive ? 560 : 380 }}
      >
        {/* Header row */}
        <div className="flex items-center gap-2 px-3 py-1.5 border-b border-white/10">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold tracking-widest text-amber-500">
              REPLAY
            </span>
            {replayActive && (
              <span className="text-[9px] text-cyan-400 animate-pulse font-bold">
                LIVE
              </span>
            )}
          </div>

          {/* Time range selector */}
          <div className="flex gap-0.5 ml-2">
            {TIME_RANGES.map((tr) => (
              <button
                key={tr.value}
                onClick={() =>
                  replayActive
                    ? setReplayTimeRange(tr.value)
                    : startReplay(tr.value)
                }
                className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all ${
                  replayTimeRange === tr.value && replayActive
                    ? "bg-cyan-500/30 text-cyan-300 border border-cyan-500/50"
                    : "text-white/50 hover:text-white/80 hover:bg-white/10 border border-transparent"
                }`}
              >
                {tr.label}
              </button>
            ))}
          </div>

          <div className="flex-1" />

          {/* Speed control */}
          {replayActive && (
            <button
              onClick={cycleSpeed}
              className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 transition-all tabular-nums min-w-[42px] text-center"
            >
              {replaySpeed}x
            </button>
          )}

          {/* Play/Pause/Stop controls */}
          {replayActive ? (
            <div className="flex gap-1">
              <button
                onClick={() => {
                  if (replayProgress >= 1) {
                    // Restart
                    seekTo(0);
                    setReplayPlaying(true);
                  } else {
                    setReplayPlaying(!replayPlaying);
                  }
                }}
                className="w-6 h-6 flex items-center justify-center rounded bg-white/10 hover:bg-white/20 transition-all text-white"
                title={replayPlaying ? "Pause" : "Play"}
              >
                {replayProgress >= 1 ? (
                  <ReplayIcon />
                ) : replayPlaying ? (
                  <PauseIcon />
                ) : (
                  <PlayIcon />
                )}
              </button>
              <button
                onClick={stopReplay}
                className="w-6 h-6 flex items-center justify-center rounded bg-red-500/20 hover:bg-red-500/30 transition-all text-red-400"
                title="Stop Replay"
              >
                <StopIcon />
              </button>
            </div>
          ) : (
            <div className="flex gap-1">
              <button
                onClick={() => startReplay(replayTimeRange)}
                className="px-3 py-1 text-[10px] font-bold rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30 transition-all flex items-center gap-1"
              >
                <PlayIcon /> START
              </button>
              <button
                onClick={() => setIsCollapsed(true)}
                className="w-6 h-6 flex items-center justify-center rounded bg-white/5 hover:bg-white/10 transition-all text-white/40"
                title="Minimize"
              >
                <MinimizeIcon />
              </button>
            </div>
          )}
        </div>

        {/* Progress bar and timeline (only when active) */}
        {replayActive && (
          <div className="px-3 py-2">
            {/* Time labels */}
            <div className="flex justify-between items-center mb-1">
              <span className="text-[9px] text-white/40 tabular-nums">
                {formatReplayTime(replayStartTime)}
              </span>
              <span className="text-[10px] text-cyan-300 font-bold tabular-nums">
                {formatReplayTime(replayCurrentTime)}
              </span>
              <span className="text-[9px] text-white/40 tabular-nums">
                {formatReplayTime(replayEndTime)}
              </span>
            </div>

            {/* Progress bar */}
            <div
              ref={progressBarRef}
              className="relative h-3 bg-white/5 rounded-full cursor-pointer overflow-hidden group"
              onClick={handleProgressClick}
              onMouseDown={() => setIsDragging(true)}
              onMouseMove={handleProgressDrag}
              onMouseUp={() => setIsDragging(false)}
              onMouseLeave={() => setIsDragging(false)}
            >
              {/* Background glow track */}
              <div
                className="absolute inset-y-0 left-0 rounded-full transition-all duration-75"
                style={{
                  width: `${replayProgress * 100}%`,
                  background:
                    "linear-gradient(90deg, rgba(0,200,255,0.3), rgba(0,255,200,0.4))",
                }}
              />

              {/* Solid progress fill */}
              <div
                className="absolute inset-y-0 left-0 rounded-full transition-all duration-75"
                style={{
                  width: `${replayProgress * 100}%`,
                  background:
                    "linear-gradient(90deg, #00c8ff, #00ffc8)",
                  boxShadow: "0 0 8px rgba(0,200,255,0.5)",
                }}
              />

              {/* Playhead */}
              <div
                className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-cyan-400 shadow-[0_0_6px_rgba(0,200,255,0.8)] transition-all duration-75 group-hover:scale-125"
                style={{
                  left: `calc(${replayProgress * 100}% - 7px)`,
                }}
              />

              {/* Commit tick marks */}
              <CommitTicks />
            </div>

            {/* Stats row */}
            <div className="flex justify-between items-center mt-1.5">
              <div className="flex items-center gap-3">
                <span className="text-[9px] text-white/40">
                  <span className="text-cyan-400 font-bold">
                    {replayCommitCount}
                  </span>
                  /{replayTotalCommits} commits
                </span>
                <span className="text-[9px] text-white/30">
                  {formatDuration(replayStartTime, replayEndTime)} span
                </span>
              </div>
              <div className="flex items-center gap-1">
                {replayProgress >= 1 && (
                  <span className="text-[9px] text-green-400 font-bold animate-pulse">
                    COMPLETE
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Renders small tick marks on the progress bar for each commit time.
 */
function CommitTicks() {
  const snapshot = useCityStore((s) => s.snapshot);
  const replayStartTime = useCityStore((s) => s.replayStartTime);
  const replayEndTime = useCityStore((s) => s.replayEndTime);
  const replayCurrentTime = useCityStore((s) => s.replayCurrentTime);

  if (!snapshot || replayEndTime <= replayStartTime) return null;

  const totalDuration = replayEndTime - replayStartTime;
  const commits = snapshot.commits.filter((c) => {
    const t = new Date(c.date).getTime();
    return t >= replayStartTime && t <= replayEndTime;
  });

  // Limit tick density
  const maxTicks = 80;
  const step = Math.max(1, Math.floor(commits.length / maxTicks));

  return (
    <>
      {commits
        .filter((_, i) => i % step === 0)
        .map((c) => {
          const t = new Date(c.date).getTime();
          const pos = ((t - replayStartTime) / totalDuration) * 100;
          const isPast = t <= replayCurrentTime;
          return (
            <div
              key={c.hash}
              className="absolute top-0 w-px h-full transition-colors duration-150"
              style={{
                left: `${pos}%`,
                backgroundColor: isPast
                  ? "rgba(0, 255, 200, 0.4)"
                  : "rgba(255, 255, 255, 0.15)",
              }}
            />
          );
        })}
    </>
  );
}

// --- Icon components ---

function PlayIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
      <polygon points="2,1 9,5 2,9" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
      <rect x="1.5" y="1" width="2.5" height="8" rx="0.5" />
      <rect x="6" y="1" width="2.5" height="8" rx="0.5" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
      <rect x="2" y="2" width="6" height="6" rx="1" />
    </svg>
  );
}

function ReplayIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M1.5 5a3.5 3.5 0 1 1 1 2.5" />
      <polygon points="1,4 3,5.5 1,7" fill="currentColor" stroke="none" />
    </svg>
  );
}

function MinimizeIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
      <rect x="2" y="4.5" width="6" height="1.5" rx="0.5" />
    </svg>
  );
}
