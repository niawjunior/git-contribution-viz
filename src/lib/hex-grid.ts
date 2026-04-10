import type { HexCoord, HexTile, HistoricalAge } from "./types";

export const HEX_SIZE = 2.0;
const SQRT3 = Math.sqrt(3);

// === Coordinate Conversions (flat-top hex) ===

export function hexToWorld(q: number, r: number): [number, number] {
  const x = HEX_SIZE * (3 / 2) * q;
  const z = HEX_SIZE * (SQRT3 / 2 * q + SQRT3 * r);
  return [x, z];
}

export function worldToHex(x: number, z: number): HexCoord {
  const q = (2 / 3) * x / HEX_SIZE;
  const r = (-1 / 3 * x + SQRT3 / 3 * z) / HEX_SIZE;
  return hexRound(q, r);
}

export function hexKey(coord: HexCoord): string {
  return `${coord.q},${coord.r}`;
}

export function parseHexKey(key: string): HexCoord {
  const [q, r] = key.split(",").map(Number);
  return { q, r };
}

// === Hex Math ===

function hexRound(qf: number, rf: number): HexCoord {
  const sf = -qf - rf;
  let q = Math.round(qf);
  let r = Math.round(rf);
  const s = Math.round(sf);

  const dq = Math.abs(q - qf);
  const dr = Math.abs(r - rf);
  const ds = Math.abs(s - sf);

  if (dq > dr && dq > ds) {
    q = -r - s;
  } else if (dr > ds) {
    r = -q - s;
  }

  return { q, r };
}

export function hexDistance(a: HexCoord, b: HexCoord): number {
  return (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
}

// Flat-top hex directions
const HEX_DIRECTIONS: HexCoord[] = [
  { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 },
  { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 },
];

export function getHexNeighbors(coord: HexCoord): HexCoord[] {
  return HEX_DIRECTIONS.map((d) => ({ q: coord.q + d.q, r: coord.r + d.r }));
}

export function getHexRing(center: HexCoord, ring: number): HexCoord[] {
  if (ring === 0) return [center];
  const results: HexCoord[] = [];
  // Start at direction 4 (SW), scaled by ring
  let hex: HexCoord = {
    q: center.q + HEX_DIRECTIONS[4].q * ring,
    r: center.r + HEX_DIRECTIONS[4].r * ring,
  };
  for (let side = 0; side < 6; side++) {
    for (let step = 0; step < ring; step++) {
      results.push(hex);
      hex = { q: hex.q + HEX_DIRECTIONS[side].q, r: hex.r + HEX_DIRECTIONS[side].r };
    }
  }
  return results;
}

/** Get all hexes in a spiral from center out to radius */
export function getHexSpiral(center: HexCoord, radius: number): HexCoord[] {
  const results: HexCoord[] = [center];
  for (let ring = 1; ring <= radius; ring++) {
    results.push(...getHexRing(center, ring));
  }
  return results;
}

// === Grid Generation ===

export function generateHexGrid(radius: number): Map<string, HexTile> {
  const grid = new Map<string, HexTile>();
  const allHexes = getHexSpiral({ q: 0, r: 0 }, radius);
  for (const coord of allHexes) {
    const [wx, wz] = hexToWorld(coord.q, coord.r);
    grid.set(hexKey(coord), {
      coord,
      worldX: wx,
      worldZ: wz,
      owner: null,
      influence: new Map(),
      terrainAge: "stone",
      isContested: false,
    });
  }
  return grid;
}

// === Territory Computation ===

export function computeTerritorySize(commitCount: number): number {
  return Math.floor(Math.log2(commitCount + 1) * 6) + 1;
}

export function computeInfluenceRadius(totalCommits: number, recentCommits: number): number {
  const base = Math.floor(Math.sqrt(totalCommits / 5)) + 1;
  const recentBonus = Math.floor(recentCommits / 3);
  return Math.min(12, base + recentBonus);
}

export function seedContributorCenters(
  contributors: Array<{ name: string; commitCount: number }>,
  gridRadius: number
): Map<string, HexCoord> {
  const centers = new Map<string, HexCoord>();
  const sorted = [...contributors].sort((a, b) => b.commitCount - a.commitCount);

  // #1 contributor gets center
  if (sorted.length > 0) {
    centers.set(sorted[0].name, { q: 0, r: 0 });
  }

  // Others placed in ring
  const ringRadius = Math.floor(gridRadius * 0.5);
  for (let i = 1; i < sorted.length; i++) {
    const angle = ((i - 1) / Math.max(1, sorted.length - 1)) * Math.PI * 2;
    const q = Math.round(ringRadius * Math.cos(angle));
    const r = Math.round(ringRadius * Math.sin(angle));
    const rounded = hexRound(q, r);
    centers.set(sorted[i].name, rounded);
  }
  return centers;
}

export function propagateInfluence(
  center: HexCoord,
  contributorName: string,
  radius: number,
  totalCommits: number,
  recentCommits: number,
  grid: Map<string, HexTile>
): void {
  for (let ring = 0; ring <= radius; ring++) {
    const hexes = ring === 0 ? [center] : getHexRing(center, ring);
    for (const hex of hexes) {
      const tile = grid.get(hexKey(hex));
      if (!tile) continue;
      const strength = (totalCommits + recentCommits * 5) / (1 + Math.pow(ring, 1.5));
      const current = tile.influence.get(contributorName) || 0;
      tile.influence.set(contributorName, current + strength);
    }
  }
}

export function resolveAllTerritories(grid: Map<string, HexTile>): void {
  for (const [, tile] of grid) {
    if (tile.influence.size === 0) {
      tile.owner = null;
      tile.isContested = false;
      continue;
    }

    const sorted = [...tile.influence.entries()].sort((a, b) => b[1] - a[1]);
    tile.owner = sorted[0][0];

    if (sorted.length >= 2) {
      const ratio = sorted[0][1] / sorted[1][1];
      tile.isContested = ratio < 1.5;
    } else {
      tile.isContested = false;
    }
  }
}

/** Count how many hexes each contributor owns */
export function countTerritories(grid: Map<string, HexTile>): Map<string, number> {
  const counts = new Map<string, number>();
  for (const [, tile] of grid) {
    if (tile.owner) {
      counts.set(tile.owner, (counts.get(tile.owner) || 0) + 1);
    }
  }
  return counts;
}

/** Compute border edges between different-owner hexes */
export interface BorderEdge {
  x1: number; z1: number;
  x2: number; z2: number;
  ownerColor: string;
  isContested: boolean;
}

export function computeBorderEdges(
  grid: Map<string, HexTile>,
  colorMap: Map<string, string>
): BorderEdge[] {
  const edges: BorderEdge[] = [];
  const seen = new Set<string>();

  for (const [key, tile] of grid) {
    if (!tile.owner) continue;
    const neighbors = getHexNeighbors(tile.coord);

    for (let i = 0; i < 6; i++) {
      const nKey = hexKey(neighbors[i]);
      const edgeId = key < nKey ? `${key}|${nKey}` : `${nKey}|${key}`;
      if (seen.has(edgeId)) continue;
      seen.add(edgeId);

      const nTile = grid.get(nKey);
      if (!nTile || nTile.owner !== tile.owner) {
        // This is a border edge - compute the two vertices of this hex edge
        const [cx, cz] = hexToWorld(tile.coord.q, tile.coord.r);
        const angle1 = (Math.PI / 3) * i - Math.PI / 6;
        const angle2 = (Math.PI / 3) * (i + 1) - Math.PI / 6;

        edges.push({
          x1: cx + HEX_SIZE * Math.cos(angle1),
          z1: cz + HEX_SIZE * Math.sin(angle1),
          x2: cx + HEX_SIZE * Math.cos(angle2),
          z2: cz + HEX_SIZE * Math.sin(angle2),
          ownerColor: colorMap.get(tile.owner) || "#ffffff",
          isContested: tile.isContested,
        });
      }
    }
  }
  return edges;
}

/** Get hex vertices for rendering a single hex tile */
export function getHexVertices(q: number, r: number): [number, number][] {
  const [cx, cz] = hexToWorld(q, r);
  const verts: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    verts.push([cx + HEX_SIZE * Math.cos(angle), cz + HEX_SIZE * Math.sin(angle)]);
  }
  return verts;
}
