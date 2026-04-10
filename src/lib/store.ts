import { create } from "zustand";
import type {
  GitSnapshot,
  GitCommit,
  GitEvent,
  VillageLayoutData,
  ContributorGameStats,
  ToastItem,
  WeatherMode,
  CursorMode,
} from "./types";
import { computeVillageLayout } from "./village-layout";
import { computeGameStats } from "./game-engine";
import { checkAchievements, getAchievementById } from "./achievements";
import { REPOS } from "./repo-config";
import { getReplayBounds, getCommitsInRange, type ReplayTimeRange, type ReplaySpeed } from "./replay-engine";

interface CityState {
  // Git data
  snapshot: GitSnapshot | null;
  isLoading: boolean;
  error: string | null;

  // Computed layout (single source of truth)
  layout: VillageLayoutData | null;
  gameStats: Map<string, ContributorGameStats>;

  // Real-time
  isConnected: boolean;
  pendingEvents: GitEvent[];

  // Construction sites (filePath -> timestamp)
  constructionSites: Map<string, number>;

  // Achievement toasts
  toastQueue: ToastItem[];

  // Level-up effects (contributor name -> position)
  levelUpEffects: Array<{ contributor: string; position: [number, number, number]; timestamp: number }>;

  // Selection
  selectedFile: string | null;
  selectedBranch: string | null;
  selectedContributor: string | null;
  hoveredFile: string | null;

  // Repo switching
  activeRepoId: string;
  isSwitchingRepo: boolean;

  // Replay system
  replayActive: boolean;
  replayPlaying: boolean;
  replaySpeed: ReplaySpeed;
  replayTimeRange: ReplayTimeRange;
  replayProgress: number; // 0..1
  replayCurrentTime: number; // epoch ms
  replayStartTime: number;
  replayEndTime: number;
  replaySnapshot: GitSnapshot | null; // the progressive snapshot during replay
  replayLayout: VillageLayoutData | null;
  replayGameStats: Map<string, ContributorGameStats>;
  replayCommitCount: number; // commits replayed so far
  replayTotalCommits: number; // total commits in range
  replayRecentCommits: GitCommit[]; // commits that have appeared during replay (newest first, capped)

  // UI controls
  showHud: boolean;
  showActivityFeed: boolean;
  showManual: boolean;
  weatherMode: WeatherMode;
  particlesEnabled: boolean;
  autoRotate: boolean;
  soundEnabled: boolean;
  minimapVisible: boolean;
  cursorMode: CursorMode;

  // Actions
  switchRepo: (repoId: string) => void;
  setSnapshot: (s: GitSnapshot) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setConnected: (connected: boolean) => void;
  pushEvent: (e: GitEvent) => void;
  consumeEvent: () => GitEvent | undefined;
  setSelectedFile: (file: string | null) => void;
  setSelectedBranch: (branch: string | null) => void;
  setSelectedContributor: (contributor: string | null) => void;
  setHoveredFile: (file: string | null) => void;
  toggleHud: () => void;
  toggleActivityFeed: () => void;
  cycleWeather: () => void;
  toggleParticles: () => void;
  toggleAutoRotate: () => void;
  toggleSound: () => void;
  toggleMinimap: () => void;
  toggleManual: () => void;
  setCursorMode: (mode: CursorMode) => void;
  pushToast: (toast: ToastItem) => void;
  dismissToast: (id: string) => void;
  addConstructionSite: (filePath: string) => void;
  addLevelUpEffect: (contributor: string, position: [number, number, number]) => void;
  clearExpiredLevelUpEffects: () => void;

  // Replay actions
  startReplay: (timeRange: ReplayTimeRange) => void;
  stopReplay: () => void;
  setReplayPlaying: (playing: boolean) => void;
  setReplaySpeed: (speed: ReplaySpeed) => void;
  setReplayTimeRange: (range: ReplayTimeRange) => void;
  setReplayProgress: (progress: number) => void;
  updateReplayState: (currentTime: number, snapshot: GitSnapshot, commitCount: number, totalCommits: number) => void;
  pushReplayCommits: (commits: GitCommit[]) => void;
}

const WEATHER_MODES: WeatherMode[] = ["pollen", "rain", "snow", "clear"];

export const useCityStore = create<CityState>((set, get) => ({
  snapshot: null,
  isLoading: true,
  error: null,
  layout: null,
  gameStats: new Map(),
  isConnected: false,
  pendingEvents: [],
  constructionSites: new Map(),
  toastQueue: [],
  levelUpEffects: [],

  activeRepoId: REPOS[0].id,
  isSwitchingRepo: false,

  selectedFile: null,
  selectedBranch: null,
  selectedContributor: null,
  hoveredFile: null,

  // Replay initial state
  replayActive: false,
  replayPlaying: false,
  replaySpeed: 1 as ReplaySpeed,
  replayTimeRange: "week" as ReplayTimeRange,
  replayProgress: 0,
  replayCurrentTime: 0,
  replayStartTime: 0,
  replayEndTime: 0,
  replaySnapshot: null,
  replayLayout: null,
  replayGameStats: new Map(),
  replayCommitCount: 0,
  replayTotalCommits: 0,
  replayRecentCommits: [],

  showHud: true,
  showActivityFeed: true,
  weatherMode: "pollen",
  particlesEnabled: true,
  autoRotate: true,
  soundEnabled: false,
  minimapVisible: true,
  showManual: false,
  cursorMode: "orbit" as CursorMode,

  switchRepo: (repoId) => {
    set({
      activeRepoId: repoId,
      isSwitchingRepo: true,
      snapshot: null,
      layout: null,
      gameStats: new Map(),
      selectedContributor: null,
      hoveredFile: null,
      selectedFile: null,
      pendingEvents: [],
      constructionSites: new Map(),
      toastQueue: [],
      levelUpEffects: [],
    });
  },

  setSnapshot: (s) => {
    const layout = computeVillageLayout(s);
    const gameStats = computeGameStats(s.contributors, s.commits, s.merges);
    set({ snapshot: s, isLoading: false, isSwitchingRepo: false, layout, gameStats });
  },
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error, isLoading: false }),
  setConnected: (connected) => set({ isConnected: connected }),

  pushEvent: (e) => {
    const state = get();
    set({ pendingEvents: [...state.pendingEvents, e] });

    if (state.snapshot && e.type === "commit") {
      const newSnapshot = {
        ...state.snapshot,
        commits: [e.data, ...state.snapshot.commits],
        totalCommits: state.snapshot.totalCommits + 1,
      };
      const layout = computeVillageLayout(newSnapshot);
      const newGameStats = computeGameStats(
        newSnapshot.contributors,
        newSnapshot.commits,
        newSnapshot.merges
      );

      // Check for new achievements
      const oldGameStats = state.gameStats;
      for (const [name, newStats] of newGameStats) {
        const oldStats = oldGameStats.get(name);
        if (oldStats) {
          const newAchievements = newStats.achievements.filter(
            (a) => !oldStats.achievements.includes(a)
          );
          for (const achId of newAchievements) {
            const ach = getAchievementById(achId);
            if (ach) {
              const toast: ToastItem = {
                id: `${achId}-${name}-${Date.now()}`,
                contributor: name,
                achievementId: achId,
                icon: ach.icon,
                label: ach.label,
                timestamp: Date.now(),
              };
              set((s) => ({ toastQueue: [...s.toastQueue, toast] }));
            }
          }

          // Check for level up or age advancement
          if (newStats.level > oldStats.level || newStats.age !== oldStats.age) {
            const village = layout.villages.find(
              (v) => v.contributor.name === name
            );
            if (village) {
              set((s) => ({
                levelUpEffects: [
                  ...s.levelUpEffects,
                  { contributor: name, position: village.center, timestamp: Date.now() },
                ],
              }));
            }

            // Age-up toast
            if (newStats.age !== oldStats.age) {
              const ageNames: Record<string, string> = {
                stone: "Stone Age", bronze: "Bronze Age", iron: "Iron Age",
                medieval: "Medieval Age", imperial: "Imperial Age", modern: "Modern Age",
              };
              const ageEmojis: Record<string, string> = {
                stone: "🪨", bronze: "🏺", iron: "⚔️",
                medieval: "🏰", imperial: "👑", modern: "🌆",
              };
              const ageToast: ToastItem = {
                id: `age-${newStats.age}-${name}-${Date.now()}`,
                contributor: name,
                achievementId: `${newStats.age}_age`,
                icon: ageEmojis[newStats.age] || "🏰",
                label: `Advanced to ${ageNames[newStats.age] || newStats.age}!`,
                timestamp: Date.now(),
              };
              set((s) => ({ toastQueue: [...s.toastQueue, ageToast] }));
            }
          }
        }
      }

      // Add construction sites for changed files
      for (const file of e.data.filesChanged) {
        set((s) => {
          const newSites = new Map(s.constructionSites);
          newSites.set(file.file, Date.now());
          return { constructionSites: newSites };
        });
      }

      set({ snapshot: newSnapshot, layout, gameStats: newGameStats });
    }

    if (state.snapshot && e.type === "merge") {
      const newSnapshot = {
        ...state.snapshot,
        merges: [e.data, ...state.snapshot.merges],
      };
      set({ snapshot: newSnapshot });
    }
  },

  consumeEvent: () => {
    const state = get();
    if (state.pendingEvents.length === 0) return undefined;
    const [event, ...rest] = state.pendingEvents;
    set({ pendingEvents: rest });
    return event;
  },

  setSelectedFile: (file) => set({ selectedFile: file }),
  setSelectedBranch: (branch) => set({ selectedBranch: branch }),
  setSelectedContributor: (contributor) => set({ selectedContributor: contributor }),
  setHoveredFile: (file) => set({ hoveredFile: file }),
  toggleHud: () => set((s) => ({ showHud: !s.showHud })),
  toggleActivityFeed: () => set((s) => ({ showActivityFeed: !s.showActivityFeed })),
  cycleWeather: () =>
    set((s) => {
      const idx = WEATHER_MODES.indexOf(s.weatherMode);
      return { weatherMode: WEATHER_MODES[(idx + 1) % WEATHER_MODES.length] };
    }),
  toggleParticles: () => set((s) => ({ particlesEnabled: !s.particlesEnabled })),
  toggleAutoRotate: () => set((s) => ({ autoRotate: !s.autoRotate })),
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  toggleMinimap: () => set((s) => ({ minimapVisible: !s.minimapVisible })),
  toggleManual: () => set((s) => ({ showManual: !s.showManual })),
  setCursorMode: (mode) => set({ cursorMode: mode }),
  pushToast: (toast) => set((s) => ({ toastQueue: [...s.toastQueue, toast] })),
  dismissToast: (id) =>
    set((s) => ({ toastQueue: s.toastQueue.filter((t) => t.id !== id) })),
  addConstructionSite: (filePath) =>
    set((s) => {
      const newSites = new Map(s.constructionSites);
      newSites.set(filePath, Date.now());
      return { constructionSites: newSites };
    }),
  addLevelUpEffect: (contributor, position) =>
    set((s) => ({
      levelUpEffects: [
        ...s.levelUpEffects,
        { contributor, position, timestamp: Date.now() },
      ],
    })),
  clearExpiredLevelUpEffects: () =>
    set((s) => ({
      levelUpEffects: s.levelUpEffects.filter(
        (e) => Date.now() - e.timestamp < 4000
      ),
    })),

  // Replay actions
  startReplay: (timeRange) => {
    const state = get();
    if (!state.snapshot) return;
    const bounds = getReplayBounds(state.snapshot.commits, timeRange);
    const commitsInRange = getCommitsInRange(
      state.snapshot.commits,
      bounds.startTime,
      bounds.endTime
    );
    set({
      replayActive: true,
      replayPlaying: true,
      replayTimeRange: timeRange,
      replayProgress: 0,
      replayCurrentTime: bounds.startTime,
      replayStartTime: bounds.startTime,
      replayEndTime: bounds.endTime,
      replaySnapshot: null,
      replayLayout: null,
      replayGameStats: new Map(),
      replayCommitCount: 0,
      replayTotalCommits: commitsInRange.length,
      replayRecentCommits: [],
    });
  },

  stopReplay: () =>
    set({
      replayActive: false,
      replayPlaying: false,
      replayProgress: 0,
      replayCurrentTime: 0,
      replaySnapshot: null,
      replayLayout: null,
      replayGameStats: new Map(),
      replayCommitCount: 0,
      replayTotalCommits: 0,
      replayRecentCommits: [],
    }),

  setReplayPlaying: (playing) => set({ replayPlaying: playing }),
  setReplaySpeed: (speed) => set({ replaySpeed: speed }),

  setReplayTimeRange: (range) => {
    const state = get();
    if (state.replayActive) {
      state.startReplay(range);
    } else {
      set({ replayTimeRange: range });
    }
  },

  setReplayProgress: (progress) => {
    const state = get();
    const currentTime =
      state.replayStartTime +
      progress * (state.replayEndTime - state.replayStartTime);
    set({ replayProgress: progress, replayCurrentTime: currentTime });
  },

  updateReplayState: (currentTime, snapshot, commitCount, totalCommits) => {
    const progress =
      (currentTime - get().replayStartTime) /
      (get().replayEndTime - get().replayStartTime);
    const layout = computeVillageLayout(snapshot);
    const gameStats = computeGameStats(snapshot.contributors, snapshot.commits, snapshot.merges);
    set({
      replayCurrentTime: currentTime,
      replayProgress: Math.min(1, progress),
      replaySnapshot: snapshot,
      replayLayout: layout,
      replayGameStats: gameStats,
      replayCommitCount: commitCount,
      replayTotalCommits: totalCommits,
      // Stop playing when we reach the end
      replayPlaying: progress < 1,
    });
  },

  pushReplayCommits: (commits) =>
    set((s) => ({
      replayRecentCommits: [
        ...commits.reverse(),
        ...s.replayRecentCommits,
      ].slice(0, 50), // keep last 50
    })),
}));
