import type { AchievementDefinition, ContributorGameStats } from "./types";

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: "first_blood",
    label: "First Blood",
    description: "First commit of the day",
    icon: "⚔️",
    condition: (s) => s.todayCommits >= 1,
  },
  {
    id: "on_fire",
    label: "On Fire",
    description: "5+ commits in one day",
    icon: "🔥",
    condition: (s) => s.todayCommits >= 5,
  },
  {
    id: "unstoppable",
    label: "Unstoppable",
    description: "10+ commits in one day",
    icon: "💥",
    condition: (s) => s.todayCommits >= 10,
  },
  {
    id: "streak_3",
    label: "Hot Streak",
    description: "Commits 3 days in a row",
    icon: "🔥",
    condition: (s) => s.streak >= 3,
  },
  {
    id: "streak_7",
    label: "Streak Master",
    description: "Commits every day for a week",
    icon: "🗓️",
    condition: (s) => s.streak >= 7,
  },
  {
    id: "streak_30",
    label: "Legendary Streak",
    description: "30-day commit streak",
    icon: "👑",
    condition: (s) => s.streak >= 30,
  },
  {
    id: "merge_king",
    label: "Merge King",
    description: "10+ merges",
    icon: "🌉",
    condition: (s) => s.totalMerges >= 10,
  },
  {
    id: "merge_master",
    label: "Merge Master",
    description: "50+ merges",
    icon: "🏗️",
    condition: (s) => s.totalMerges >= 50,
  },
  {
    id: "code_architect",
    label: "Code Architect",
    description: "Touched 20+ files",
    icon: "📐",
    condition: (s) => s.totalFilesTouched >= 20,
  },
  {
    id: "code_empire",
    label: "Code Empire",
    description: "Touched 50+ files",
    icon: "🏰",
    condition: (s) => s.totalFilesTouched >= 50,
  },
  {
    id: "night_owl",
    label: "Night Owl",
    description: "Commit after midnight",
    icon: "🦉",
    condition: (s) => s.hasNightCommit,
  },
  {
    id: "centurion",
    label: "Centurion",
    description: "Reach 100 total commits",
    icon: "💯",
    condition: (s) => s.xp >= 10000,
  },
  {
    id: "veteran",
    label: "Veteran",
    description: "Reach Level 5",
    icon: "🎖️",
    condition: (s) => s.level >= 5,
  },
  // Age achievements
  {
    id: "bronze_age",
    label: "Bronze Age",
    description: "Advance to the Bronze Age",
    icon: "🏺",
    condition: (s) => s.age !== "stone",
  },
  {
    id: "iron_age",
    label: "Iron Age",
    description: "Advance to the Iron Age",
    icon: "⚔️",
    condition: (s) => ["iron", "medieval", "imperial", "modern"].includes(s.age),
  },
  {
    id: "medieval_age",
    label: "Medieval Age",
    description: "Advance to the Medieval Age",
    icon: "🏰",
    condition: (s) => ["medieval", "imperial", "modern"].includes(s.age),
  },
  {
    id: "imperial_age",
    label: "Imperial Age",
    description: "Advance to the Imperial Age",
    icon: "👑",
    condition: (s) => ["imperial", "modern"].includes(s.age),
  },
  {
    id: "modern_age",
    label: "Modern Age",
    description: "Advance to the Modern Age",
    icon: "🌆",
    condition: (s) => s.age === "modern",
  },
  // Territory achievements
  {
    id: "territory_10",
    label: "Land Grab",
    description: "Claim 10 hex tiles",
    icon: "🗺️",
    condition: (s) => s.territorySize >= 10,
  },
  {
    id: "territory_30",
    label: "Kingdom",
    description: "Claim 30 hex tiles",
    icon: "🏴",
    condition: (s) => s.territorySize >= 30,
  },
  // Population achievements
  {
    id: "pop_10",
    label: "Growing Village",
    description: "Have 10+ villagers",
    icon: "👥",
    condition: (s) => s.population >= 10,
  },
  {
    id: "pop_25",
    label: "Bustling City",
    description: "Have 25+ villagers",
    icon: "🏙️",
    condition: (s) => s.population >= 25,
  },
];

export function checkAchievements(stats: ContributorGameStats): string[] {
  return ACHIEVEMENTS.filter((a) => a.condition(stats)).map((a) => a.id);
}

export function getAchievementById(id: string): AchievementDefinition | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}
