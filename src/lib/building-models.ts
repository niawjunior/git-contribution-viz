import type { BuildingStyle, HistoricalAge } from "./types";

// Map building style to GLB model path
const BUILDING_MODEL_MAP: Record<BuildingStyle, string> = {
  officeTower: "/assets/buildings/Bell_Tower.glb",      // .tsx/.jsx → tall tower
  dataCenter: "/assets/buildings/Blacksmith.glb",        // .ts/.js → forge/server
  artGallery: "/assets/buildings/Inn.glb",               // .css/.scss → decorated
  factory: "/assets/buildings/Sawmill.glb",              // .test/.spec → workshop
  warehouse: "/assets/buildings/Stable.glb",             // .json/.yaml → storage
  library: "/assets/buildings/House_3.glb",              // .md/.txt → quiet study
  monument: "/assets/buildings/Well.glb",                // .html → landmark
  controlTower: "/assets/buildings/Mill.glb",            // .config → operations
  bunker: "/assets/buildings/House_4.glb",               // .env → small secure
  house: "/assets/buildings/House_1.glb",                // default → residential
};

// Some building styles have alternate models to add variety
const BUILDING_VARIANTS: Partial<Record<BuildingStyle, string[]>> = {
  house: [
    "/assets/buildings/House_1.glb",
    "/assets/buildings/House_2.glb",
    "/assets/buildings/House_3.glb",
    "/assets/buildings/House_4.glb",
  ],
  warehouse: [
    "/assets/buildings/Stable.glb",
    "/assets/buildings/MarketStand_1.glb",
  ],
};

// Ages that should use GLB models (medieval-style models look right for these)
const GLB_AGES: Set<HistoricalAge> = new Set(["iron", "medieval", "imperial"]);

// Ages that use procedural geometry (too primitive or too futuristic for medieval models)
// stone, bronze = huts/mud-brick (GLB models too advanced)
// modern = glass/steel (GLB models too old-fashioned)

export function shouldUseGLB(age: HistoricalAge): boolean {
  return GLB_AGES.has(age);
}

export function getBuildingModelPath(style: BuildingStyle, index: number = 0): string {
  const variants = BUILDING_VARIANTS[style];
  if (variants && variants.length > 0) {
    return variants[index % variants.length];
  }
  return BUILDING_MODEL_MAP[style];
}

// All unique model paths for preloading
export function getAllBuildingModelPaths(): string[] {
  const paths = new Set<string>();
  Object.values(BUILDING_MODEL_MAP).forEach((p) => paths.add(p));
  Object.values(BUILDING_VARIANTS).forEach((variants) => {
    if (variants) variants.forEach((p) => paths.add(p));
  });
  return Array.from(paths);
}

// Scale factor per age — GLB models are large, keep these small
export const GLB_AGE_SCALE: Record<HistoricalAge, number> = {
  stone: 0.15,
  bronze: 0.2,
  iron: 0.25,
  medieval: 0.3,
  imperial: 0.35,
  modern: 0.4,
};
