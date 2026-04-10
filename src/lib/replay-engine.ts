import type { GitSnapshot, GitCommit, GitContributor, FileNode } from "./types";

export type ReplayTimeRange = "day" | "week" | "month" | "all";
export type ReplaySpeed = 1 | 2 | 5 | 10 | 20;

export const REPLAY_SPEEDS: ReplaySpeed[] = [1, 2, 5, 10, 20];

/**
 * Given a full snapshot, compute the time boundaries for a replay range.
 */
export function getReplayBounds(
  commits: GitCommit[],
  range: ReplayTimeRange
): { startTime: number; endTime: number } {
  if (commits.length === 0) {
    const now = Date.now();
    return { startTime: now, endTime: now };
  }

  const endTime = Date.now();

  if (range === "all") {
    // Earliest commit
    const sorted = [...commits].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    return { startTime: new Date(sorted[0].date).getTime(), endTime };
  }

  const msMap: Record<string, number> = {
    day: 24 * 60 * 60 * 1000,
    week: 7 * 24 * 60 * 60 * 1000,
    month: 30 * 24 * 60 * 60 * 1000,
  };

  return { startTime: endTime - msMap[range], endTime };
}

/**
 * Get commits sorted chronologically within a time range.
 */
export function getCommitsInRange(
  commits: GitCommit[],
  startTime: number,
  endTime: number
): GitCommit[] {
  return commits
    .filter((c) => {
      const t = new Date(c.date).getTime();
      return t >= startTime && t <= endTime;
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

/**
 * Build a partial snapshot representing state at a given point in time.
 * Only includes commits up to `currentTime`, recomputing contributors and files.
 */
export function buildSnapshotAtTime(
  fullSnapshot: GitSnapshot,
  allCommitsInRange: GitCommit[],
  currentTime: number,
  commitsBeforeRange: GitCommit[]
): GitSnapshot {
  // Commits that have happened so far in the replay
  const activeCommits = allCommitsInRange.filter(
    (c) => new Date(c.date).getTime() <= currentTime
  );

  // Combine with pre-existing commits (before the replay window)
  const totalCommits = [...commitsBeforeRange, ...activeCommits];

  // Build contributor stats from total commits
  const contributorMap = new Map<
    string,
    { name: string; email: string; commitCount: number; lastActive: string; color: string }
  >();

  // Seed with full snapshot contributor colors
  for (const c of fullSnapshot.contributors) {
    contributorMap.set(c.name, { ...c, commitCount: 0, lastActive: "" });
  }

  for (const commit of totalCommits) {
    const existing = contributorMap.get(commit.authorName);
    if (existing) {
      existing.commitCount++;
      if (!existing.lastActive || commit.date > existing.lastActive) {
        existing.lastActive = commit.date;
      }
    } else {
      contributorMap.set(commit.authorName, {
        name: commit.authorName,
        email: commit.authorEmail,
        commitCount: 1,
        lastActive: commit.date,
        color: "#888888",
      });
    }
  }

  const contributors: GitContributor[] = [...contributorMap.values()]
    .filter((c) => c.commitCount > 0)
    .sort((a, b) => b.commitCount - a.commitCount);

  // Build file nodes from total commits
  const fileMap = new Map<
    string,
    { path: string; commitCount: number; totalLines: number; lastModified: string; topContributors: Map<string, number> }
  >();

  for (const commit of totalCommits) {
    for (const fc of commit.filesChanged) {
      let entry = fileMap.get(fc.file);
      if (!entry) {
        entry = {
          path: fc.file,
          commitCount: 0,
          totalLines: 0,
          lastModified: commit.date,
          topContributors: new Map(),
        };
        fileMap.set(fc.file, entry);
      }
      entry.commitCount++;
      entry.totalLines += fc.additions;
      if (commit.date > entry.lastModified) {
        entry.lastModified = commit.date;
      }
      entry.topContributors.set(
        commit.authorName,
        (entry.topContributors.get(commit.authorName) || 0) + 1
      );
    }
  }

  // Convert to FileNode[] - take top 120 files like the snapshot API
  const files: FileNode[] = [...fileMap.entries()]
    .sort((a, b) => b[1].commitCount - a[1].commitCount)
    .slice(0, 120)
    .map(([path, data]) => ({
      path,
      name: path.split("/").pop() || path,
      directory: path.split("/").slice(0, -1).join("/"),
      commitCount: data.commitCount,
      totalLines: data.totalLines,
      lastModified: data.lastModified,
      topContributors: [...data.topContributors.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([name]) => name),
    }));

  // Filter merges in range
  const merges = fullSnapshot.merges.filter(
    (m) => new Date(m.date).getTime() <= currentTime
  );

  return {
    ...fullSnapshot,
    commits: totalCommits,
    contributors,
    files,
    merges,
    totalCommits: totalCommits.length,
    totalMerges: merges.length,
    totalFiles: files.length,
  };
}

/**
 * Get the set of file paths that are "newly appearing" at currentTime
 * (their first commit in the replay range is at or before currentTime).
 */
export function getNewlyVisibleFiles(
  allCommitsInRange: GitCommit[],
  currentTime: number,
  prevTime: number
): Set<string> {
  const newFiles = new Set<string>();
  for (const commit of allCommitsInRange) {
    const t = new Date(commit.date).getTime();
    if (t > prevTime && t <= currentTime) {
      for (const fc of commit.filesChanged) {
        newFiles.add(fc.file);
      }
    }
  }
  return newFiles;
}

/**
 * Compute replay keyframes - discrete time points where commits happen.
 * This lets us skip empty periods during replay.
 */
export function getReplayKeyframes(
  commitsInRange: GitCommit[]
): number[] {
  const times = commitsInRange.map((c) => new Date(c.date).getTime());
  // Deduplicate and sort
  return [...new Set(times)].sort((a, b) => a - b);
}
