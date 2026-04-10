import chokidar, { type FSWatcher } from "chokidar";
import path from "path";
import simpleGit from "simple-git";
import { getCommitsSince, getBranches, getLatestCommitHash } from "./git-service";
import type { GitEvent } from "./types";

type Subscriber = (event: GitEvent) => void;

class GitWatcher {
  private subscribers: Set<Subscriber> = new Set();
  private watcher: FSWatcher | null = null;
  private lastCommitHash = "";
  private lastBranchNames: Set<string> = new Set();
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private fetchInterval: ReturnType<typeof setInterval> | null = null;
  private repoPath: string;

  constructor(repoPath: string) {
    this.repoPath = repoPath;
  }

  async start() {
    if (this.watcher) return;

    // Capture initial state — latest commit across ALL branches
    const git = simpleGit({ baseDir: this.repoPath });
    const initHash = await git.raw(["rev-list", "--all", "--max-count=1"]);
    this.lastCommitHash = initHash.trim() || await getLatestCommitHash();
    const branches = await getBranches();
    this.lastBranchNames = new Set(branches.map((b) => b.name));

    const gitDir = path.join(this.repoPath, ".git");

    this.watcher = chokidar.watch(
      [
        path.join(gitDir, "refs", "heads"),
        path.join(gitDir, "refs", "remotes"),
        path.join(gitDir, "HEAD"),
        path.join(gitDir, "FETCH_HEAD"),
        path.join(gitDir, "logs", "HEAD"),
      ],
      {
        ignoreInitial: true,
        persistent: true,
        awaitWriteFinish: { stabilityThreshold: 300 },
      }
    );

    this.watcher.on("all", () => {
      this.debouncedCheck();
    });

    // Periodically fetch from remote to detect pushes by others
    this.fetchInterval = setInterval(() => this.fetchRemote(), 30_000);
    // Also fetch immediately on start
    this.fetchRemote();

    console.log("[GitWatcher] Watching", gitDir, "(fetch every 30s)");
  }

  private async fetchRemote() {
    try {
      const git = simpleGit({ baseDir: this.repoPath });
      await git.fetch(["--all", "--prune"]);
      console.log("[GitWatcher] Fetched remote");
      // chokidar will detect ref changes from fetch and trigger checkForChanges
    } catch (err) {
      console.error("[GitWatcher] Fetch error:", err);
    }
  }

  private debouncedCheck() {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => this.checkForChanges(), 500);
  }

  private async checkForChanges() {
    try {
      // Check for new commits across all branches
      const git = simpleGit({ baseDir: this.repoPath });
      // Get the latest commit hash across ALL branches
      const allLatestRaw = await git.raw(["rev-list", "--all", "--max-count=1"]);
      const currentHash = allLatestRaw.trim();
      if (currentHash && currentHash !== this.lastCommitHash) {
        const newCommits = await getCommitsSince(this.lastCommitHash, true);
        for (const commit of newCommits) {
          if (commit.isMerge) {
            const branchMatch = commit.message.match(
              /Merged in (.+?)(?:\s+\(pull request #\d+\))?$/
            );
            this.emit({
              type: "merge",
              data: {
                hash: commit.hash,
                date: commit.date,
                sourceBranch: branchMatch ? branchMatch[1] : "unknown",
                targetBranch: "develop",
                author: commit.authorName,
                message: commit.message,
              },
            });
          } else {
            this.emit({ type: "commit", data: commit });
          }
        }
        this.lastCommitHash = currentHash;
      }

      // Check for branch changes
      const currentBranches = await getBranches();
      const currentNames = new Set(currentBranches.map((b) => b.name));

      for (const branch of currentBranches) {
        if (!this.lastBranchNames.has(branch.name)) {
          this.emit({ type: "branch_created", data: branch });
        }
      }

      for (const name of this.lastBranchNames) {
        if (!currentNames.has(name)) {
          this.emit({ type: "branch_deleted", data: { name } });
        }
      }

      this.lastBranchNames = currentNames;
    } catch (err) {
      console.error("[GitWatcher] Error checking changes:", err);
    }
  }

  private emit(event: GitEvent) {
    console.log("[GitWatcher] Event:", event.type);
    for (const sub of this.subscribers) {
      try {
        sub(event);
      } catch {
        // subscriber error, ignore
      }
    }
  }

  subscribe(fn: Subscriber) {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }

  stop() {
    this.watcher?.close();
    this.watcher = null;
    this.subscribers.clear();
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    if (this.fetchInterval) clearInterval(this.fetchInterval);
  }
}

// Singleton per repo
let instance: GitWatcher | null = null;
let instanceRepoPath: string | null = null;

export function getWatcher(repoPath: string): GitWatcher {
  if (!instance || instanceRepoPath !== repoPath) {
    // Stop old watcher if switching repos
    if (instance) instance.stop();
    instance = new GitWatcher(repoPath);
    instanceRepoPath = repoPath;
    instance.start();
  }
  return instance;
}
