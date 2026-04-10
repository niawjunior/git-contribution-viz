import type {
  GitContributor,
  GitCommit,
  MergeEvent,
  ContributorGameStats,
  DailyQuest,
  HistoricalAge,
  AgeDefinition,
  WorkerType,
} from "./types";
import { checkAchievements } from "./achievements";

// === XP Constants ===
const XP_PER_COMMIT = 100;
const XP_PER_MERGE = 150;
const XP_PER_FILE_CREATED = 50;
const STREAK_MULTIPLIER = 0.1; // +10% per streak day
const MAX_STREAK_BONUS = 0.5;  // cap at +50%

// === Age Definitions ===
export const AGE_DEFINITIONS: AgeDefinition[] = [
  { id: "stone", name: "Stone Age", xpThreshold: 0, maxPopulation: 5, terrainColor: "#6B5B4F", borderColor: "#8B7355", buildingTint: "#8B7355", ageEmoji: "🪨" },
  { id: "bronze", name: "Bronze Age", xpThreshold: 2000, maxPopulation: 8, terrainColor: "#7A6F43", borderColor: "#B8860B", buildingTint: "#CD853F", ageEmoji: "🏺" },
  { id: "iron", name: "Iron Age", xpThreshold: 8000, maxPopulation: 12, terrainColor: "#4a6c3f", borderColor: "#708090", buildingTint: "#778899", ageEmoji: "⚔️" },
  { id: "medieval", name: "Medieval Age", xpThreshold: 20000, maxPopulation: 18, terrainColor: "#3d7a2e", borderColor: "#8B4513", buildingTint: "#DEB887", ageEmoji: "🏰" },
  { id: "imperial", name: "Imperial Age", xpThreshold: 50000, maxPopulation: 25, terrainColor: "#2d5a1e", borderColor: "#DAA520", buildingTint: "#FAEBD7", ageEmoji: "👑" },
  { id: "modern", name: "Modern Age", xpThreshold: 100000, maxPopulation: 35, terrainColor: "#4a7c3f", borderColor: "#C0C0C0", buildingTint: "#88CCFF", ageEmoji: "🌆" },
];

const AGE_ORDER: HistoricalAge[] = ["stone", "bronze", "iron", "medieval", "imperial", "modern"];

// === Level Thresholds (sub-age levels for XP bar) ===
const LEVEL_THRESHOLDS = [0, 500, 1500, 3000, 6000, 10000, 15000, 22000, 30000, 40000];

export function getLevel(xp: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_THRESHOLDS[i]) return i;
  }
  return 0;
}

export function getXpForNextLevel(level: number): number {
  if (level + 1 < LEVEL_THRESHOLDS.length) return LEVEL_THRESHOLDS[level + 1];
  return LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1] + (level - LEVEL_THRESHOLDS.length + 2) * 15000;
}

export function getXpForCurrentLevel(level: number): number {
  return LEVEL_THRESHOLDS[Math.min(level, LEVEL_THRESHOLDS.length - 1)];
}

// === Age System ===

export function getAge(xp: number): HistoricalAge {
  for (let i = AGE_DEFINITIONS.length - 1; i >= 0; i--) {
    if (xp >= AGE_DEFINITIONS[i].xpThreshold) return AGE_DEFINITIONS[i].id;
  }
  return "stone";
}

export function getAgeDefinition(age: HistoricalAge): AgeDefinition {
  return AGE_DEFINITIONS.find((a) => a.id === age) || AGE_DEFINITIONS[0];
}

export function getAgeIndex(age: HistoricalAge): number {
  return AGE_ORDER.indexOf(age);
}

export function getNextAge(age: HistoricalAge): HistoricalAge | null {
  const idx = AGE_ORDER.indexOf(age);
  return idx < AGE_ORDER.length - 1 ? AGE_ORDER[idx + 1] : null;
}

export function getXpForNextAge(age: HistoricalAge): number {
  const next = getNextAge(age);
  if (!next) return Infinity;
  return getAgeDefinition(next).xpThreshold;
}

// === Population System ===

const AGE_POP_MULTIPLIER: Record<HistoricalAge, number> = {
  stone: 1.0,
  bronze: 1.2,
  iron: 1.5,
  medieval: 2.0,
  imperial: 2.5,
  modern: 3.0,
};

export function computePopulation(xp: number, age: HistoricalAge): number {
  const base = Math.floor(Math.sqrt(xp / 100));
  const multiplied = Math.floor(base * AGE_POP_MULTIPLIER[age]);
  const maxPop = getAgeDefinition(age).maxPopulation;
  return Math.min(maxPop, Math.max(1, multiplied));
}

// === Worker Assignment ===

export function assignWorkers(
  population: number,
  commits: GitCommit[]
): Map<WorkerType, number> {
  let docs = 0, backend = 0, frontend = 0, tests = 0;

  for (const commit of commits) {
    for (const file of commit.filesChanged) {
      const ext = file.file.split(".").pop()?.toLowerCase() || "";
      const name = file.file.toLowerCase();

      if (name.includes(".test.") || name.includes(".spec.")) {
        tests++;
      } else if (["md", "txt", "rst", "mdx"].includes(ext)) {
        docs++;
      } else if (["tsx", "jsx", "css", "scss", "html", "vue", "svelte"].includes(ext)) {
        frontend++;
      } else {
        backend++;
      }
    }
  }

  const total = docs + backend + frontend + tests || 1;
  const ratios = {
    farmer: docs / total,
    miner: backend / total,
    builder: frontend / total,
    scholar: tests / total,
  };

  const workers = new Map<WorkerType, number>();
  let remaining = population;

  // Ensure minimum 1 of each type if population >= 4
  const types: WorkerType[] = ["farmer", "miner", "builder", "scholar"];
  for (const type of types) {
    const count = Math.max(
      population >= 4 ? 1 : 0,
      Math.round(population * ratios[type])
    );
    workers.set(type, count);
    remaining -= count;
  }

  // Distribute remainder to highest ratio
  const topType = types.sort((a, b) => ratios[b] - ratios[a])[0];
  workers.set(topType, (workers.get(topType) || 0) + Math.max(0, remaining));

  return workers;
}

// === Main Game Stats Computation ===

export function computeGameStats(
  contributors: GitContributor[],
  commits: GitCommit[],
  merges: MergeEvent[]
): Map<string, ContributorGameStats> {
  const result = new Map<string, ContributorGameStats>();
  const today = new Date().toISOString().slice(0, 10);

  for (const contributor of contributors) {
    const myCommits = commits.filter((c) => c.authorName === contributor.name);
    const myMerges = merges.filter((m) => m.author === contributor.name);
    const todayCommits = myCommits.filter((c) => c.date.startsWith(today)).length;

    // Count files created
    let filesCreated = 0;
    for (const c of myCommits) {
      for (const f of c.filesChanged) {
        if (f.status === "added") filesCreated++;
      }
    }

    // Streak calculation
    const commitDays = new Set(myCommits.map((c) => c.date.slice(0, 10)));
    let streak = 0;
    const d = new Date();
    if (!commitDays.has(d.toISOString().slice(0, 10))) {
      d.setDate(d.getDate() - 1);
    }
    while (commitDays.has(d.toISOString().slice(0, 10))) {
      streak++;
      d.setDate(d.getDate() - 1);
    }

    // Enhanced XP formula
    const baseXP = contributor.commitCount * XP_PER_COMMIT;
    const mergeXP = myMerges.length * XP_PER_MERGE;
    const fileXP = filesCreated * XP_PER_FILE_CREATED;
    const streakBonus = Math.min(MAX_STREAK_BONUS, streak * STREAK_MULTIPLIER);
    const xp = Math.floor((baseXP + mergeXP + fileXP) * (1 + streakBonus));

    const level = getLevel(xp);
    const age = getAge(xp);
    const population = computePopulation(xp, age);
    const workers = assignWorkers(population, myCommits);

    const filesTouched = new Set(
      myCommits.flatMap((c) => c.filesChanged.map((f) => f.file))
    ).size;

    const hasNightCommit = myCommits.some((c) => {
      const h = new Date(c.date).getHours();
      return h >= 0 && h < 5;
    });

    // Recent commits (last 7 days) for territory influence
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentCommits = myCommits.filter(
      (c) => new Date(c.date) >= sevenDaysAgo
    ).length;

    const territorySize = Math.floor(Math.log2(contributor.commitCount + 1) * 6) + 1;

    const stats: ContributorGameStats = {
      xp,
      level,
      age,
      streak,
      todayCommits,
      totalMerges: myMerges.length,
      totalFilesTouched: filesTouched,
      totalFilesCreated: filesCreated,
      hasNightCommit,
      achievements: [],
      population,
      territorySize,
      workers,
    };
    stats.achievements = checkAchievements(stats);

    result.set(contributor.name, stats);
  }

  return result;
}

export function generateDailyQuests(stats: ContributorGameStats): DailyQuest[] {
  return [
    {
      id: "q_commits_3",
      label: "Make 3 commits today",
      target: 3,
      progress: Math.min(stats.todayCommits, 3),
      completed: stats.todayCommits >= 3,
    },
    {
      id: "q_commits_5",
      label: "Ship 5 commits",
      target: 5,
      progress: Math.min(stats.todayCommits, 5),
      completed: stats.todayCommits >= 5,
    },
    {
      id: "q_streak",
      label: "Keep your streak alive",
      target: 1,
      progress: stats.todayCommits > 0 ? 1 : 0,
      completed: stats.todayCommits > 0,
    },
    {
      id: "q_territory",
      label: "Claim 10 hexes",
      target: 10,
      progress: Math.min(stats.territorySize, 10),
      completed: stats.territorySize >= 10,
    },
  ];
}
