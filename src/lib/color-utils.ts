import type { ContributorLevel, HistoricalAge } from "./types";

const VILLAGE_PALETTE = [
  "#FF6B6B", // coral red
  "#4ECDC4", // teal
  "#FFE66D", // sunny yellow
  "#FF8A5C", // peach
  "#A8E6CF", // mint green
  "#88D8F9", // sky blue
  "#FFB347", // tangerine
  "#DDA0DD", // plum
  "#98D8C8", // sage
  "#F7DC6F", // gold
  "#BB8FCE", // lavender
  "#85C1E9", // light blue
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

export function getContributorColor(name: string): string {
  const index = hashString(name) % VILLAGE_PALETTE.length;
  return VILLAGE_PALETTE[index];
}

export function getLevelFromCommits(commitCount: number): ContributorLevel {
  if (commitCount >= 200) return "diamond";
  if (commitCount >= 101) return "gold";
  if (commitCount >= 51) return "silver";
  return "bronze";
}

export function getLevelColor(level: ContributorLevel): string {
  switch (level) {
    case "bronze": return "#CD7F32";
    case "silver": return "#C0C0C0";
    case "gold": return "#FFD700";
    case "diamond": return "#B9F2FF";
  }
}

export function getLevelEmoji(level: ContributorLevel): string {
  switch (level) {
    case "bronze": return "🥉";
    case "silver": return "🥈";
    case "gold": return "🥇";
    case "diamond": return "💎";
  }
}

export function getCharacterEmoji(type: string): string {
  switch (type) {
    case "architect": return "📐";
    case "builder": return "🔨";
    case "fixer": return "🔧";
    case "merger": return "🌉";
    default: return "👷";
  }
}

/** Display first name only for privacy */
export function displayName(fullName: string): string {
  return fullName.split(" ")[0] || fullName;
}

export function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return [1, 1, 1];
  return [
    parseInt(result[1], 16) / 255,
    parseInt(result[2], 16) / 255,
    parseInt(result[3], 16) / 255,
  ];
}

export function getAgeColor(age: HistoricalAge): string {
  switch (age) {
    case "stone": return "#8B7355";
    case "bronze": return "#CD853F";
    case "iron": return "#708090";
    case "medieval": return "#8B4513";
    case "imperial": return "#DAA520";
    case "modern": return "#4682B4";
  }
}

export function getAgeEmoji(age: HistoricalAge): string {
  switch (age) {
    case "stone": return "🪨";
    case "bronze": return "🏺";
    case "iron": return "⚔️";
    case "medieval": return "🏰";
    case "imperial": return "👑";
    case "modern": return "🌆";
  }
}

export function getAgeName(age: HistoricalAge): string {
  switch (age) {
    case "stone": return "Stone";
    case "bronze": return "Bronze";
    case "iron": return "Iron";
    case "medieval": return "Medieval";
    case "imperial": return "Imperial";
    case "modern": return "Modern";
  }
}

export function getWorkerEmoji(type: string): string {
  switch (type) {
    case "farmer": return "🌾";
    case "miner": return "⛏️";
    case "builder": return "🔨";
    case "scholar": return "📚";
    default: return "👷";
  }
}
