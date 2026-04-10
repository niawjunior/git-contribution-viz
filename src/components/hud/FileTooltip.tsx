"use client";

import { useCityStore } from "@/lib/store";

export function FileTooltip() {
  const snapshot = useCityStore((s) => s.snapshot);
  const hoveredFile = useCityStore((s) => s.hoveredFile);

  if (!hoveredFile || !snapshot) return null;

  const file = snapshot.files.find((f) => f.path === hoveredFile);
  if (!file) return null;

  const bitbucketUrl = `${snapshot.bitbucketBase}/src/${snapshot.defaultBranch}/${file.path}`;

  return (
    <div className="absolute top-16 left-1/2 -translate-x-1/2 pointer-events-auto z-50">
      <a
        href={bitbucketUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block bg-black/80 backdrop-blur-md border border-amber-500/30 rounded-lg px-4 py-3 min-w-[250px] hover:border-amber-400/60 transition-colors cursor-pointer"
      >
        <div className="text-amber-400 text-xs font-bold mb-1 truncate">
          📄 {file.path}
        </div>
        <div className="flex gap-4 text-[10px] text-white/50">
          <span>
            <span className="text-white/70">{file.commitCount}</span> commits
          </span>
          <span>
            <span className="text-white/70">~{file.totalLines}</span> lines
          </span>
        </div>
        {file.topContributors.length > 0 && (
          <div className="mt-1 text-[10px] text-white/40">
            Top: {file.topContributors.join(", ")}
          </div>
        )}
        <div className="mt-1.5 text-[9px] text-amber-400/50">
          Click to open in Bitbucket →
        </div>
      </a>
    </div>
  );
}
