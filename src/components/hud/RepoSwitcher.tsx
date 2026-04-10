"use client";

import { useCityStore } from "@/lib/store";
import { REPOS } from "@/lib/repo-config";

export function RepoSwitcher() {
  const activeRepoId = useCityStore((s) => s.activeRepoId);
  const isSwitchingRepo = useCityStore((s) => s.isSwitchingRepo);
  const switchRepo = useCityStore((s) => s.switchRepo);

  return (
    <div className="flex items-center gap-1 bg-black/40 rounded-lg p-0.5">
      {REPOS.map((repo) => {
        const isActive = repo.id === activeRepoId;
        return (
          <button
            key={repo.id}
            onClick={() => {
              if (!isActive && !isSwitchingRepo) switchRepo(repo.id);
            }}
            disabled={isSwitchingRepo}
            className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${
              isActive
                ? "bg-amber-500/30 text-amber-300 border border-amber-500/40"
                : "text-white/40 hover:text-white/70 hover:bg-white/5 border border-transparent"
            } ${isSwitchingRepo ? "opacity-50 cursor-wait" : ""}`}
          >
            {repo.label}
          </button>
        );
      })}
      {isSwitchingRepo && (
        <span className="text-[9px] text-amber-400/60 ml-1 animate-pulse">
          Loading...
        </span>
      )}
    </div>
  );
}
