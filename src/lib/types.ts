export interface FileChange {
  file: string;
  additions: number;
  deletions: number;
  status: "added" | "modified" | "deleted" | "renamed";
}

export interface GitCommit {
  hash: string;
  authorName: string;
  authorEmail: string;
  date: string;
  message: string;
  filesChanged: FileChange[];
  isMerge: boolean;
}

export interface GitBranch {
  name: string;
  isRemote: boolean;
  lastCommitHash: string;
  lastCommitDate: string;
  isMerged: boolean;
}

export interface GitContributor {
  name: string;
  email: string;
  commitCount: number;
  lastActive: string;
  color: string;
}

export interface MergeEvent {
  hash: string;
  date: string;
  sourceBranch: string;
  targetBranch: string;
  author: string;
  message: string;
}

export interface FileNode {
  path: string;
  name: string;
  directory: string;
  commitCount: number;
  totalLines: number;
  lastModified: string;
  topContributors: string[];
}

export interface GitSnapshot {
  commits: GitCommit[];
  branches: GitBranch[];
  contributors: GitContributor[];
  merges: MergeEvent[];
  files: FileNode[];
  repoName: string;
  bitbucketBase: string;
  defaultBranch: string;
  totalCommits: number;
  totalMerges: number;
  totalFiles: number;
}

// === Village / Game types ===

export type CharacterType = "architect" | "builder" | "fixer" | "merger";
export type ContributorLevel = "bronze" | "silver" | "gold" | "diamond";

// === Historical Age System ===

export type HistoricalAge = "stone" | "bronze" | "iron" | "medieval" | "imperial" | "modern";

export interface AgeDefinition {
  id: HistoricalAge;
  name: string;
  xpThreshold: number;
  maxPopulation: number;
  terrainColor: string;
  borderColor: string;
  buildingTint: string;
  ageEmoji: string;
}

// === Hex Grid System ===

export interface HexCoord {
  q: number;
  r: number;
}

export interface HexTile {
  coord: HexCoord;
  worldX: number;
  worldZ: number;
  owner: string | null;
  influence: Map<string, number>;
  terrainAge: HistoricalAge;
  isContested: boolean;
}

// === Worker / Population System ===

export type WorkerType = "farmer" | "miner" | "builder" | "scholar";

export interface WorkerUnit {
  id: string;
  type: WorkerType;
  position: [number, number, number];
  targetPosition: [number, number, number];
  animationState: "idle" | "working" | "walking" | "gathering";
  contributorName: string;
}

export interface ContributorVillage {
  contributor: GitContributor;
  characterType: CharacterType;
  level: ContributorLevel;
  age: HistoricalAge;
  rank: number;
  ownedFiles: FileNode[];
  totalCommits: number;
  todayCommits: number;
  isActiveToday: boolean;
  center: [number, number, number];
  centerHex: HexCoord;
  plotRadius: number;
  buildings: VillageBuilding[];
  territoryHexes: number;
  population: number;
  workers: Map<WorkerType, number>;
}

export interface VillageBuilding {
  fileNode: FileNode;
  position: [number, number, number];
  height: number;
  width: number;
  color: string;
  villageIndex: number;
  bitbucketFileUrl: string;
  style: BuildingStyle;
}

export interface VillageRoad {
  from: [number, number, number];
  to: [number, number, number];
  fromContributor: string;
  toContributor: string;
}

export interface VillageLayoutData {
  villages: ContributorVillage[];
  roads: VillageRoad[];
  centerPlaza: [number, number, number];
  hexGrid: Map<string, HexTile>;
  gridRadius: number;
}

export type BuildingStyle =
  | "officeTower"    // .tsx/.jsx
  | "dataCenter"     // .ts/.js
  | "artGallery"     // .css/.scss
  | "factory"        // .test.ts/.spec.ts
  | "warehouse"      // .json/.yaml
  | "library"        // .md/.txt
  | "monument"       // .html
  | "controlTower"   // .config.*
  | "bunker"         // .env/.gitignore
  | "house";         // default

export interface ContributorGameStats {
  xp: number;
  level: number;
  age: HistoricalAge;
  streak: number;
  todayCommits: number;
  totalMerges: number;
  totalFilesTouched: number;
  totalFilesCreated: number;
  hasNightCommit: boolean;
  achievements: string[];
  population: number;
  territorySize: number;
  workers: Map<WorkerType, number>;
}

export interface AchievementDefinition {
  id: string;
  label: string;
  description: string;
  icon: string;
  condition: (stats: ContributorGameStats) => boolean;
}

export interface DailyQuest {
  id: string;
  label: string;
  target: number;
  progress: number;
  completed: boolean;
}

export interface ToastItem {
  id: string;
  contributor: string;
  achievementId: string;
  icon: string;
  label: string;
  timestamp: number;
}

// === Cursor Mode System ===
export type CursorMode = "select" | "orbit" | "pan" | "inspect";

// === Worker AI State Machine ===
export type WorkerAIState = "idle" | "walking" | "working";

export interface WorkerAIData {
  state: WorkerAIState;
  stateTimer: number;
  currentWaypoint: [number, number, number];
  targetRotation: number;
  currentRotation: number;
  walkSpeed: number;
  idleDuration: number;
  workDuration: number;
  bobPhase: number;
}

export type WeatherMode = "clear" | "pollen" | "rain" | "snow";

export type GitEvent =
  | { type: "commit"; data: GitCommit }
  | { type: "branch_created"; data: GitBranch }
  | { type: "branch_deleted"; data: { name: string } }
  | { type: "merge"; data: MergeEvent }
  | { type: "ref_change"; data: { branches: GitBranch[] } }
  | { type: "heartbeat"; data: { timestamp: string } };
