import simpleGit, { type SimpleGit } from "simple-git";
import {
  type GitCommit,
  type GitBranch,
  type GitContributor,
  type MergeEvent,
  type FileNode,
  type FileChange,
  type GitSnapshot,
} from "./types";
import { getContributorColor } from "./color-utils";
import { getRepoById, REPOS } from "./repo-config";

let currentRepoId = REPOS[0].id;

// Per-repo git instances (cached by repoId)
const gitInstances = new Map<string, SimpleGit>();

export function setActiveRepo(repoId: string) {
  currentRepoId = repoId;
  // Restore per-repo caches (or null if not yet loaded)
  cachedNameMap = nameMapCache.get(repoId) || null;
  cachedShortlogRaw = shortlogCache.get(repoId) || null;
}

export function getActiveRepoId(): string {
  return currentRepoId;
}

function getGit(): SimpleGit {
  let instance = gitInstances.get(currentRepoId);
  if (!instance) {
    const repo = getRepoById(currentRepoId);
    instance = simpleGit({
      baseDir: repo.path,
      binary: "git",
      maxConcurrentProcesses: 10,
    });
    gitInstances.set(currentRepoId, instance);
  }
  return instance;
}

export function getRepoPath(): string {
  return getRepoById(currentRepoId).path;
}

// Parse git log with numstat into structured commits
export async function getCommits(limit = 2000): Promise<GitCommit[]> {
  const git = getGit();
  const SEPARATOR = "---GIT_VIZ_SEP---";

  // Fetch all commits (lightweight, no numstat) for full history
  const raw = await git.raw([
    "log",
    "--all",
    `-${limit}`,
    `--format=${SEPARATOR}%H${SEPARATOR}%an${SEPARATOR}%ae${SEPARATOR}%aI${SEPARATOR}%P${SEPARATOR}%s`,
  ]);

  const commits: GitCommit[] = [];
  const seenHashes = new Set<string>();
  const lines = raw.split("\n").filter((l) => l.includes(SEPARATOR));

  for (const line of lines) {
    const parts = line.split(SEPARATOR).filter(Boolean);
    if (parts.length < 6) continue;
    const [hash, authorName, authorEmail, date, parents, ...messageParts] = parts;
    if (seenHashes.has(hash)) continue;
    seenHashes.add(hash);
    const message = messageParts.join(SEPARATOR);
    const parentList = parents.trim().split(/\s+/).filter(Boolean);
    const isMerge = parentList.length > 1;

    commits.push({
      hash,
      authorName: normalizeAuthorName(authorName),
      authorEmail,
      date,
      message,
      filesChanged: [],
      isMerge,
    });
  }

  // Fetch numstat only for recent 200 commits (for activity feed file details)
  const COMMIT_END = "---GIT_VIZ_END---";
  const numstatRaw = await git.raw([
    "log",
    "--all",
    "-200",
    "--numstat",
    `--format=${SEPARATOR}%H${COMMIT_END}`,
  ]);

  const numstatMap = new Map<string, FileChange[]>();
  const numBlocks = numstatRaw.split(COMMIT_END).filter((b) => b.includes(SEPARATOR));
  for (const block of numBlocks) {
    const hashMatch = block.match(new RegExp(`${SEPARATOR}(.+)`));
    if (!hashMatch) continue;
    const hash = hashMatch[1].trim();
    const filesChanged: FileChange[] = [];
    const numstatLines = block
      .split("\n")
      .filter((l) => l.match(/^\d+\t\d+\t/) || l.match(/^-\t-\t/));
    for (const nl of numstatLines) {
      const p = nl.split("\t");
      if (p.length >= 3) {
        const additions = p[0] === "-" ? 0 : parseInt(p[0], 10);
        const deletions = p[1] === "-" ? 0 : parseInt(p[1], 10);
        const file = p.slice(2).join("\t");
        filesChanged.push({
          file, additions, deletions,
          status: additions > 0 && deletions === 0 ? "added"
            : deletions > 0 && additions === 0 ? "deleted" : "modified",
        });
      }
    }
    numstatMap.set(hash, filesChanged);
  }

  // Merge numstat into commits
  for (const commit of commits) {
    const files = numstatMap.get(commit.hash);
    if (files) commit.filesChanged = files;
  }

  return commits;
}

export async function getCommitsSince(
  sinceHash: string,
  allBranches = false
): Promise<GitCommit[]> {
  const git = getGit();
  const SEPARATOR = "---GIT_VIZ_SEP---";
  const COMMIT_END = "---GIT_VIZ_END---";

  try {
    // When allBranches, use --all so we catch commits on any remote branch
    // --not <sinceHash> excludes commits reachable from sinceHash
    const rangeArgs = allBranches
      ? ["--all", "--not", sinceHash]
      : [`${sinceHash}..HEAD`];

    const raw = await git.raw([
      "log",
      ...rangeArgs,
      "--numstat",
      `--format=${SEPARATOR}%H${SEPARATOR}%an${SEPARATOR}%ae${SEPARATOR}%aI${SEPARATOR}%P${SEPARATOR}%s${COMMIT_END}`,
    ]);

    if (!raw.trim()) return [];

    const commits: GitCommit[] = [];
    const blocks = raw.split(COMMIT_END).filter((b) => b.includes(SEPARATOR));

    for (const block of blocks) {
      const headerMatch = block.match(
        new RegExp(
          `${SEPARATOR}(.+?)${SEPARATOR}(.+?)${SEPARATOR}(.+?)${SEPARATOR}(.+?)${SEPARATOR}(.*)${SEPARATOR}(.+)`
        )
      );
      if (!headerMatch) continue;

      const [, hash, authorName, authorEmail, date, parents, message] =
        headerMatch;
      const isMerge = parents.trim().split(/\s+/).filter(Boolean).length > 1;

      const filesChanged: FileChange[] = [];
      const headerEnd = block.indexOf(message) + message.length;
      const numstatSection = block.slice(headerEnd);
      const numstatLines = numstatSection
        .split("\n")
        .filter((l) => l.match(/^\d+\t\d+\t/) || l.match(/^-\t-\t/));

      for (const line of numstatLines) {
        const parts = line.split("\t");
        if (parts.length >= 3) {
          const additions = parts[0] === "-" ? 0 : parseInt(parts[0], 10);
          const deletions = parts[1] === "-" ? 0 : parseInt(parts[1], 10);
          const file = parts.slice(2).join("\t");
          filesChanged.push({
            file,
            additions,
            deletions,
            status:
              additions > 0 && deletions === 0
                ? "added"
                : deletions > 0 && additions === 0
                  ? "deleted"
                  : "modified",
          });
        }
      }

      commits.push({
        hash,
        authorName,
        authorEmail,
        date,
        message,
        filesChanged,
        isMerge,
      });
    }

    return commits;
  } catch {
    return [];
  }
}

export async function getBranches(): Promise<GitBranch[]> {
  const git = getGit();

  const branchSummary = await git.branch(["-a", "--sort=-committerdate"]);
  // Detect default branch (develop, dev, or main)
  let defaultBranch = "develop";
  try {
    const headRef = await git.raw(["symbolic-ref", "refs/remotes/origin/HEAD"]);
    defaultBranch = headRef.trim().replace("refs/remotes/origin/", "");
  } catch {
    // Fallback: try common branch names
    for (const candidate of ["develop", "dev", "main", "master"]) {
      try {
        await git.raw(["rev-parse", "--verify", candidate]);
        defaultBranch = candidate;
        break;
      } catch { /* try next */ }
    }
  }
  const mergedRaw = await git.raw(["branch", "-r", "--merged", defaultBranch]);
  const mergedBranches = new Set(
    mergedRaw
      .split("\n")
      .map((b) => b.trim())
      .filter(Boolean)
  );

  const branches: GitBranch[] = [];
  const seenNames = new Set<string>();

  for (const [name, data] of Object.entries(branchSummary.branches)) {
    if (name.includes("HEAD")) continue;

    const isRemote = name.startsWith("remotes/");
    const cleanName = name.replace(/^remotes\/origin\//, "");

    // Skip if we already have this branch name
    if (seenNames.has(cleanName)) continue;
    seenNames.add(cleanName);

    branches.push({
      name: cleanName,
      isRemote,
      lastCommitHash: data.commit,
      lastCommitDate: "",
      isMerged: mergedBranches.has(name) || mergedBranches.has(`origin/${cleanName}`),
    });
  }

  return branches.slice(0, 100);
}

// Union-Find for merging contributors who share names or emails
function deduplicateContributors(shortlogRaw: string) {
  const lines = shortlogRaw.split("\n").filter(Boolean);

  // Parse all entries
  const entries: { name: string; email: string; count: number }[] = [];
  for (const line of lines) {
    const match = line.match(/^\s*(\d+)\s+(.+?)\s+<(.+?)>\s*$/);
    if (!match) continue;
    entries.push({ name: match[2], email: match[3], count: parseInt(match[1], 10) });
  }

  // Union-Find: group entries that share an email OR a name (case-insensitive)
  const parent = entries.map((_, i) => i);
  function find(i: number): number {
    while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
    return i;
  }
  function union(a: number, b: number) {
    const ra = find(a), rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  }

  // Index by email and by lowercase name
  const emailIdx = new Map<string, number>();
  const nameIdx = new Map<string, number>();
  for (let i = 0; i < entries.length; i++) {
    const eKey = entries[i].email.toLowerCase();
    const nKey = entries[i].name.toLowerCase().trim();
    if (emailIdx.has(eKey)) union(i, emailIdx.get(eKey)!);
    else emailIdx.set(eKey, i);
    if (nameIdx.has(nKey)) union(i, nameIdx.get(nKey)!);
    else nameIdx.set(nKey, i);
  }

  // Group by root
  const groups = new Map<number, number[]>();
  for (let i = 0; i < entries.length; i++) {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root)!.push(i);
  }

  // Merge each group: pick longest name, sum counts
  const merged: { name: string; email: string; commitCount: number }[] = [];
  const rawNameToCanonical = new Map<string, string>();

  for (const indices of groups.values()) {
    let bestName = entries[indices[0]].name;
    let bestEmail = entries[indices[0]].email;
    let totalCount = 0;
    for (const i of indices) {
      totalCount += entries[i].count;
      if (entries[i].name.length > bestName.length) {
        bestName = entries[i].name;
      }
    }
    merged.push({ name: bestName, email: bestEmail, commitCount: totalCount });
    // Map all raw names in this group to the canonical name
    for (const i of indices) {
      rawNameToCanonical.set(entries[i].name, bestName);
    }
  }

  return { merged, rawNameToCanonical };
}

// Build a map from raw git author names to canonical (deduped) names
function buildAuthorNameMap(shortlogRaw: string): Map<string, string> {
  const { rawNameToCanonical } = deduplicateContributors(shortlogRaw);
  return rawNameToCanonical;
}

// Per-repo cached name maps
const nameMapCache = new Map<string, Map<string, string>>();
const shortlogCache = new Map<string, string>();
// Module-level aliases for current repo (set during getContributors)
let cachedNameMap: Map<string, string> | null = null;
let cachedShortlogRaw: string | null = null;

export async function getContributors(): Promise<GitContributor[]> {
  const git = getGit();
  const raw = await git.raw(["shortlog", "-sne", "--all"]);
  cachedShortlogRaw = raw;
  cachedNameMap = buildAuthorNameMap(raw);
  // Persist to per-repo cache
  shortlogCache.set(currentRepoId, raw);
  nameMapCache.set(currentRepoId, cachedNameMap);

  const { merged } = deduplicateContributors(raw);

  const contributors: GitContributor[] = merged.map((c) => ({
    ...c,
    lastActive: "",
    color: getContributorColor(c.name),
  }));

  contributors.sort((a, b) => b.commitCount - a.commitCount);
  return contributors;
}

function normalizeAuthorName(rawName: string): string {
  if (cachedNameMap) {
    return cachedNameMap.get(rawName) || rawName;
  }
  return rawName;
}

export async function getMerges(): Promise<MergeEvent[]> {
  const git = getGit();
  const SEPARATOR = "---GIT_VIZ_SEP---";

  const raw = await git.raw([
    "log",
    "--all",
    "--merges",
    "-100",
    `--format=${SEPARATOR}%H${SEPARATOR}%an${SEPARATOR}%aI${SEPARATOR}%s`,
  ]);

  const merges: MergeEvent[] = [];
  const lines = raw.split("\n").filter((l) => l.includes(SEPARATOR));

  for (const line of lines) {
    const parts = line.split(SEPARATOR).filter(Boolean);
    if (parts.length < 4) continue;
    const [hash, author, date, message] = parts;

    // Parse Bitbucket merge message: "Merged in branch-name (pull request #N)"
    const branchMatch = message.match(/Merged in (.+?)(?:\s+\(pull request #\d+\))?$/);
    const sourceBranch = branchMatch ? branchMatch[1] : "unknown";

    merges.push({
      hash,
      date,
      sourceBranch,
      targetBranch: "develop",
      author,
      message,
    });
  }

  return merges;
}

export async function getFileNodes(): Promise<FileNode[]> {
  const git = getGit();

  // Get current files
  const filesRaw = await git.raw(["ls-files"]);
  const currentFiles = new Set(filesRaw.split("\n").filter(Boolean));

  // Get file commit counts and last modified dates
  const logRaw = await git.raw([
    "log",
    "--all",
    "--name-only",
    "--format=---COMMIT---%aI---%an",
    "-2000",
  ]);

  const fileStats = new Map<
    string,
    { commitCount: number; lastModified: string; contributors: Map<string, number> }
  >();

  let currentDate = "";
  let currentAuthor = "";

  for (const line of logRaw.split("\n")) {
    if (line.startsWith("---COMMIT---")) {
      const parts = line.split("---");
      currentDate = parts[2] || "";
      currentAuthor = normalizeAuthorName(parts[3] || "");
      continue;
    }

    const file = line.trim();
    if (!file || !currentFiles.has(file)) continue;

    if (!fileStats.has(file)) {
      fileStats.set(file, {
        commitCount: 0,
        lastModified: currentDate,
        contributors: new Map(),
      });
    }

    const stat = fileStats.get(file)!;
    stat.commitCount++;
    stat.contributors.set(
      currentAuthor,
      (stat.contributors.get(currentAuthor) || 0) + 1
    );
  }

  const fileNodes: FileNode[] = [];
  for (const [path, stat] of fileStats) {
    const parts = path.split("/");
    const name = parts[parts.length - 1];
    const directory = parts.slice(0, -1).join("/") || "/";

    const topContributors = [...stat.contributors.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name]) => name);

    fileNodes.push({
      path,
      name,
      directory,
      commitCount: stat.commitCount,
      totalLines: stat.commitCount * 20, // rough estimate
      lastModified: stat.lastModified,
      topContributors,
    });
  }

  // Sort by commit count desc, take top 120 for GPU performance
  fileNodes.sort((a, b) => b.commitCount - a.commitCount);
  return fileNodes.slice(0, 120);
}

export async function getLatestCommitHash(): Promise<string> {
  const git = getGit();
  const raw = await git.raw(["rev-parse", "HEAD"]);
  return raw.trim();
}

export async function getSnapshot(): Promise<GitSnapshot> {
  const git = getGit();
  const repoId = currentRepoId;
  console.log(`[git-service] getSnapshot start for ${repoId}`);

  // Get contributors first to build name normalization map
  console.log(`[git-service] getContributors...`);
  const contributors = await getContributors();
  console.log(`[git-service] getContributors done: ${contributors.length}`);

  console.log(`[git-service] Fetching commits, branches, merges, files...`);
  const [commits, branches, merges, files, totalCommitsRaw, totalMergesRaw, totalFilesRaw] = await Promise.all([
    getCommits(2000),
    getBranches(),
    getMerges(),
    getFileNodes(),
    git.raw(["rev-list", "--count", "--all"]),
    git.raw(["rev-list", "--count", "--all", "--merges"]),
    git.raw(["ls-files"]).then((r) => r.split("\n").filter(Boolean).length.toString()),
  ]);

  console.log(`[git-service] All queries done for ${repoId}: ${commits.length} commits, ${branches.length} branches, ${files.length} files`);

  return {
    commits,
    branches,
    contributors,
    merges,
    files,
    repoName: getRepoById(currentRepoId).id,
    bitbucketBase: getRepoById(currentRepoId).bitbucketBase,
    defaultBranch: getRepoById(currentRepoId).defaultBranch,
    totalCommits: parseInt(totalCommitsRaw.trim(), 10) || commits.length,
    totalMerges: parseInt(totalMergesRaw.trim(), 10) || merges.length,
    totalFiles: parseInt(totalFilesRaw.trim(), 10) || files.length,
  };
}
