import type {
  GitSnapshot,
  GitCommit,
  FileNode,
  CharacterType,
  ContributorVillage,
  VillageBuilding,
  VillageRoad,
  VillageLayoutData,
  HexTile,
} from "./types";
import { getLevelFromCommits } from "./color-utils";
import { getBuildingStyle } from "./building-styles";
import { getAge, computePopulation, assignWorkers } from "./game-engine";
import {
  generateHexGrid,
  seedContributorCenters,
  propagateInfluence,
  resolveAllTerritories,
  computeInfluenceRadius,
  hexToWorld,
  hexKey,
  countTerritories,
} from "./hex-grid";

const BUILDING_SPACING = 2.5;
const MAX_VILLAGES = 12;

function classifyCharacter(commits: GitCommit[]): CharacterType {
  if (commits.length === 0) return "builder";

  let newFiles = 0;
  let fixes = 0;
  let merges = 0;

  for (const c of commits) {
    if (c.isMerge) {
      merges++;
      continue;
    }
    const msg = c.message.toLowerCase();
    if (msg.includes("fix") || msg.includes("bug") || msg.includes("hotfix")) {
      fixes++;
    }
    for (const f of c.filesChanged) {
      if (f.status === "added") newFiles++;
    }
  }

  const total = commits.length;
  if (merges / total > 0.3) return "merger";
  if (fixes / total > 0.3) return "fixer";
  if (newFiles > total * 0.5) return "architect";
  return "builder";
}

export function computeVillageLayout(snapshot: GitSnapshot): VillageLayoutData {
  const { files, contributors, commits, bitbucketBase, defaultBranch, merges } = snapshot;
  const today = new Date().toISOString().slice(0, 10);
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  // Build per-contributor commit map
  const contributorCommits = new Map<string, GitCommit[]>();
  for (const commit of commits) {
    const key = commit.authorName;
    if (!contributorCommits.has(key)) contributorCommits.set(key, []);
    contributorCommits.get(key)!.push(commit);
  }

  // Assign files to contributors fairly
  const contributorFiles = new Map<string, FileNode[]>();
  const assignedFiles = new Set<string>();
  const topContributors = contributors.slice(0, MAX_VILLAGES);
  const topNames = new Set(topContributors.map((c) => c.name));

  const fairShare = Math.max(5, Math.ceil(files.length / Math.min(contributors.length, MAX_VILLAGES)));

  // Round 1: Files where contributor is #1
  for (const contributor of topContributors) {
    const mine: FileNode[] = [];
    for (const file of files) {
      if (assignedFiles.has(file.path)) continue;
      if (file.topContributors[0] === contributor.name && mine.length < fairShare) {
        mine.push(file);
        assignedFiles.add(file.path);
      }
    }
    contributorFiles.set(contributor.name, mine);
  }

  // Round 2: Distribute remaining to topContributors
  for (const file of files) {
    if (assignedFiles.has(file.path)) continue;
    for (const name of file.topContributors) {
      if (topNames.has(name)) {
        const existing = contributorFiles.get(name) || [];
        if (existing.length < fairShare) {
          existing.push(file);
          contributorFiles.set(name, existing);
          assignedFiles.add(file.path);
          break;
        }
      }
    }
  }

  // Round 3: Overflow
  for (const file of files) {
    if (assignedFiles.has(file.path)) continue;
    const owner = file.topContributors[0];
    if (!owner) continue;
    if (topNames.has(owner)) {
      contributorFiles.get(owner)!.push(file);
      assignedFiles.add(file.path);
    }
  }

  // === Hex Grid Territory System ===
  const gridRadius = Math.max(15, Math.ceil(Math.sqrt(topContributors.length) * 5));
  const hexGrid = generateHexGrid(gridRadius);

  // Seed contributor centers on the hex grid
  const centers = seedContributorCenters(
    topContributors.map((c) => ({ name: c.name, commitCount: c.commitCount })),
    gridRadius
  );

  // Compute merges per contributor
  const mergeMap = new Map<string, number>();
  for (const m of merges) {
    mergeMap.set(m.author, (mergeMap.get(m.author) || 0) + 1);
  }

  // Propagate influence from each contributor
  for (const contributor of topContributors) {
    const center = centers.get(contributor.name);
    if (!center) continue;
    const myCommits = contributorCommits.get(contributor.name) || [];
    const recentCommits = myCommits.filter(
      (c) => new Date(c.date) >= sevenDaysAgo
    ).length;
    const radius = computeInfluenceRadius(contributor.commitCount, recentCommits);
    propagateInfluence(center, contributor.name, radius, contributor.commitCount, recentCommits, hexGrid);
  }

  // Resolve territories
  resolveAllTerritories(hexGrid);

  // Count territories per contributor
  const territoryCounts = countTerritories(hexGrid);

  // Update hex terrain age based on owner
  const contributorXP = new Map<string, number>();

  // Build villages
  const villages: ContributorVillage[] = [];

  topContributors.forEach((contributor, index) => {
    const myCommits = contributorCommits.get(contributor.name) || [];
    const myFiles = contributorFiles.get(contributor.name) || [];
    const todayCommits = myCommits.filter((c) => c.date.startsWith(today)).length;
    const myMerges = mergeMap.get(contributor.name) || 0;

    // Compute XP for age
    let filesCreated = 0;
    for (const c of myCommits) {
      for (const f of c.filesChanged) {
        if (f.status === "added") filesCreated++;
      }
    }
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
    const baseXP = contributor.commitCount * 100 + myMerges * 150 + filesCreated * 50;
    const streakBonus = Math.min(0.5, streak * 0.1);
    const xp = Math.floor(baseXP * (1 + streakBonus));
    contributorXP.set(contributor.name, xp);

    const age = getAge(xp);
    const population = computePopulation(xp, age);
    const workers = assignWorkers(population, myCommits);

    // Get village center from hex grid
    const centerHex = centers.get(contributor.name) || { q: 0, r: 0 };
    const [cx, cz] = hexToWorld(centerHex.q, centerHex.r);

    const plotRadius = Math.max(4, Math.min(10, Math.sqrt(myFiles.length + 1) * 2.5));

    // Place buildings - distribute across owned territory hexes
    const ownedHexes: HexTile[] = [];
    for (const [, tile] of hexGrid) {
      if (tile.owner === contributor.name) {
        ownedHexes.push(tile);
      }
    }

    // Sort by distance from center for building placement
    ownedHexes.sort((a, b) => {
      const da = Math.hypot(a.worldX - cx, a.worldZ - cz);
      const db = Math.hypot(b.worldX - cx, b.worldZ - cz);
      return da - db;
    });

    const buildings: VillageBuilding[] = myFiles
      .sort((a, b) => b.commitCount - a.commitCount)
      .map((file, fi) => {
        let bx: number, bz: number;

        if (ownedHexes.length > 0 && fi < ownedHexes.length) {
          // Place one building per hex tile (centered on hex)
          const hex = ownedHexes[fi];
          // Small random jitter so buildings aren't perfectly grid-aligned
          const jAngle = fi * 2.399;
          const jR = 0.3;
          bx = hex.worldX + Math.cos(jAngle) * jR;
          bz = hex.worldZ + Math.sin(jAngle) * jR;
        } else {
          // Overflow: spiral outward from center with generous spacing
          const overflowIdx = fi - ownedHexes.length;
          const angle = overflowIdx * 2.4;
          const radius = Math.sqrt(overflowIdx + 1) * BUILDING_SPACING;
          bx = cx + Math.cos(angle) * radius;
          bz = cz + Math.sin(angle) * radius;
        }

        const height = Math.min(12, Math.max(1.5, Math.log2(file.commitCount + 1) * 2.5));
        const width = Math.max(0.5, Math.min(1.2, Math.log10(file.totalLines + 1) * 0.6));

        return {
          fileNode: file,
          position: [bx, height / 2, bz] as [number, number, number],
          height,
          width,
          color: contributor.color,
          villageIndex: index,
          bitbucketFileUrl: `${bitbucketBase}/src/${defaultBranch}/${file.path}`,
          style: getBuildingStyle(file.name),
        };
      });

    villages.push({
      contributor,
      characterType: classifyCharacter(myCommits),
      level: getLevelFromCommits(contributor.commitCount),
      age,
      rank: index + 1,
      ownedFiles: myFiles,
      totalCommits: contributor.commitCount,
      todayCommits,
      isActiveToday: todayCommits > 0,
      center: [cx, 0, cz],
      centerHex,
      plotRadius,
      buildings,
      territoryHexes: territoryCounts.get(contributor.name) || 0,
      population,
      workers,
    });
  });

  // Update hex terrain ages based on owner's age
  for (const [, tile] of hexGrid) {
    if (tile.owner) {
      const village = villages.find((v) => v.contributor.name === tile.owner);
      if (village) {
        tile.terrainAge = village.age;
      }
    }
  }

  // Build roads: connect villages via hex grid paths
  const roads: VillageRoad[] = [];
  for (let i = 1; i < villages.length; i++) {
    roads.push({
      from: villages[i].center,
      to: villages[0].center,
      fromContributor: villages[i].contributor.name,
      toContributor: villages[0].contributor.name,
    });
  }
  for (let i = 1; i < villages.length - 1; i++) {
    roads.push({
      from: villages[i].center,
      to: villages[i + 1].center,
      fromContributor: villages[i].contributor.name,
      toContributor: villages[i + 1].contributor.name,
    });
  }
  if (villages.length > 2) {
    roads.push({
      from: villages[villages.length - 1].center,
      to: villages[1].center,
      fromContributor: villages[villages.length - 1].contributor.name,
      toContributor: villages[1].contributor.name,
    });
  }

  return {
    villages,
    roads,
    centerPlaza: [0, 0, 0],
    hexGrid,
    gridRadius,
  };
}

export function getBitbucketCommitUrl(hash: string, bitbucketBase: string): string {
  return `${bitbucketBase}/commits/${hash}`;
}

export function getBitbucketPrUrl(prNumber: string, bitbucketBase: string): string {
  return `${bitbucketBase}/pull-requests/${prNumber}`;
}
