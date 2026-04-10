"use client";

import { useMemo, useRef, useEffect } from "react";
import { formatDistanceToNow, format } from "date-fns";
import { useCityStore } from "@/lib/store";
import { getBitbucketCommitUrl, getBitbucketPrUrl } from "@/lib/village-layout";
import { displayName, getCharacterEmoji } from "@/lib/color-utils";
import type { GitCommit } from "@/lib/types";

export function ActivityFeed() {
  const snapshot = useCityStore((s) => s.snapshot);
  const showActivityFeed = useCityStore((s) => s.showActivityFeed);
  const replayActive = useCityStore((s) => s.replayActive);
  const replayRecentCommits = useCityStore((s) => s.replayRecentCommits);
  const replayCurrentTime = useCityStore((s) => s.replayCurrentTime);
  const replayLayout = useCityStore((s) => s.replayLayout);
  const layout = useCityStore((s) => s.layout);

  const feedRef = useRef<HTMLDivElement>(null);

  const recentCommits = useMemo(() => {
    if (replayActive) {
      return replayRecentCommits.slice(0, 30);
    }
    if (!snapshot) return [];
    return snapshot.commits.slice(0, 30);
  }, [snapshot, replayActive, replayRecentCommits]);

  const contributorColorMap = useMemo(() => {
    if (!snapshot) return new Map<string, string>();
    const map = new Map<string, string>();
    snapshot.contributors.forEach((c) => map.set(c.name, c.color));
    return map;
  }, [snapshot]);

  // Build character type map for replay
  const characterTypeMap = useMemo(() => {
    const map = new Map<string, string>();
    const activeLayout = replayActive ? replayLayout : layout;
    if (activeLayout) {
      for (const v of activeLayout.villages) {
        map.set(v.contributor.name, v.characterType);
      }
    }
    return map;
  }, [replayActive, replayLayout, layout]);

  // Auto-scroll to top when new commits arrive during replay
  useEffect(() => {
    if (replayActive && feedRef.current) {
      feedRef.current.scrollTop = 0;
    }
  }, [replayRecentCommits.length, replayActive]);

  const bbBase = snapshot?.bitbucketBase || "";

  if (!showActivityFeed || !snapshot) return null;

  return (
    <div className="absolute left-3 top-16 bottom-16 w-72 pointer-events-auto">
      <div
        className={`h-full backdrop-blur-md border rounded-lg overflow-hidden flex flex-col ${
          replayActive
            ? "bg-black/70 border-cyan-500/30"
            : "bg-black/60 border-amber-500/20"
        }`}
      >
        {/* Header */}
        <div
          className={`px-3 py-2 border-b flex items-center justify-between ${
            replayActive ? "border-cyan-500/20" : "border-amber-500/20"
          }`}
        >
          <span
            className={`text-xs tracking-wider font-bold ${
              replayActive ? "text-cyan-400" : "text-amber-400"
            }`}
          >
            {replayActive ? "REPLAY LOG" : "ACTIVITY LOG"}
          </span>
          <span className="text-white/30 text-[10px]">
            {recentCommits.length} events
          </span>
        </div>

        {/* Feed */}
        <div ref={feedRef} className="flex-1 overflow-y-auto px-2 py-1">
          {recentCommits.map((commit, index) => (
            <CommitEntry
              key={`${commit.hash}-${index}`}
              commit={commit}
              color={contributorColorMap.get(commit.authorName) || "#D4A574"}
              characterType={characterTypeMap.get(commit.authorName)}
              bbBase={bbBase}
              isReplay={replayActive}
              isNew={replayActive && index < 3}
              replayCurrentTime={replayCurrentTime}
            />
          ))}

          {replayActive && recentCommits.length === 0 && (
            <div className="text-center text-white/20 text-[11px] py-8">
              Waiting for commits...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CommitEntry({
  commit,
  color,
  characterType,
  bbBase,
  isReplay,
  isNew,
  replayCurrentTime,
}: {
  commit: GitCommit;
  color: string;
  characterType?: string;
  bbBase: string;
  isReplay: boolean;
  isNew: boolean;
  replayCurrentTime: number;
}) {
  const timeLabel = isReplay
    ? format(new Date(commit.date), "MMM d HH:mm")
    : formatDistanceToNow(new Date(commit.date), { addSuffix: true });

  const prMatch =
    commit.message.match(/pull request #(\d+)/i) ||
    commit.message.match(/Merged in .+ \(pull request #(\d+)\)/i);
  const prNumber = prMatch ? prMatch[1] : null;

  return (
    <div
      className={`py-1.5 px-2 border-b border-white/5 rounded transition-all group ${
        isNew
          ? "bg-cyan-500/10 border-l-2 border-l-cyan-400"
          : ""
      }`}
      style={{
        animation: isNew ? "replay-slide-in 0.4s ease-out" : "slide-in 0.3s ease-out",
      }}
    >
      <div className="flex items-center gap-2 mb-0.5">
        {/* Character emoji + Author dot */}
        {isReplay && characterType && (
          <span className="text-[10px]">{getCharacterEmoji(characterType)}</span>
        )}
        <div
          className={`w-2 h-2 rounded-full shrink-0 ${isNew ? "animate-pulse" : ""}`}
          style={{ backgroundColor: color }}
        />
        <span className="text-[11px] text-white/70 truncate font-medium">
          {displayName(commit.authorName)}
        </span>
        {commit.isMerge && (
          <span className="text-[9px] bg-amber-500/20 text-amber-400 px-1 rounded">
            MERGE
          </span>
        )}
        {isReplay && isNew && (
          <span className="text-[8px] bg-cyan-500/20 text-cyan-300 px-1 rounded animate-pulse">
            NEW
          </span>
        )}
      </div>

      {/* Commit message */}
      <a
        href={getBitbucketCommitUrl(commit.hash, bbBase)}
        target="_blank"
        rel="noopener noreferrer"
        className="block text-[11px] text-white/50 truncate pl-4 hover:text-amber-300 transition-colors cursor-pointer"
        title={commit.message}
      >
        {commit.message}
      </a>

      {/* Files changed indicator for replay */}
      {isReplay && commit.filesChanged.length > 0 && isNew && (
        <div className="pl-4 mt-0.5 flex flex-wrap gap-1">
          {commit.filesChanged.slice(0, 3).map((fc) => (
            <span
              key={fc.file}
              className={`text-[8px] px-1 rounded ${
                fc.status === "added"
                  ? "bg-green-500/20 text-green-400"
                  : fc.status === "deleted"
                    ? "bg-red-500/20 text-red-400"
                    : "bg-blue-500/20 text-blue-400"
              }`}
            >
              {fc.status === "added" ? "+" : fc.status === "deleted" ? "-" : "~"}{" "}
              {fc.file.split("/").pop()}
            </span>
          ))}
          {commit.filesChanged.length > 3 && (
            <span className="text-[8px] text-white/20">
              +{commit.filesChanged.length - 3} more
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-2 pl-4 mt-0.5">
        <span className="text-[9px] text-white/25">{timeLabel}</span>
        {commit.filesChanged.length > 0 && (
          <span className="text-[9px] text-white/25">
            {commit.filesChanged.length} files
          </span>
        )}
        {prNumber && (
          <a
            href={getBitbucketPrUrl(prNumber, bbBase)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[9px] text-amber-400/50 hover:text-amber-300 transition-colors"
          >
            PR #{prNumber}
          </a>
        )}
        <a
          href={getBitbucketCommitUrl(commit.hash, bbBase)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[9px] text-white/20 hover:text-amber-300 transition-colors font-mono"
        >
          {commit.hash.slice(0, 7)}
        </a>
      </div>
    </div>
  );
}
