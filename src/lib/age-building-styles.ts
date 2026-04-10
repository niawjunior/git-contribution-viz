import * as THREE from "three";
import type { BuildingStyle, HistoricalAge } from "./types";

export interface BuildingGeometrySet {
  bodyGeom: THREE.BufferGeometry;
  detailGeom?: THREE.BufferGeometry;
  bodyMaterial: THREE.Material;
  detailMaterial?: THREE.Material;
}

// Cache: "style:age" -> geometry set
const cache = new Map<string, BuildingGeometrySet>();

export function getAgeBuildingGeometry(
  style: BuildingStyle,
  age: HistoricalAge
): BuildingGeometrySet {
  const key = `${style}:${age}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const result = createAgeBuildingGeometry(style, age);
  cache.set(key, result);
  return result;
}

function mat(color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...opts });
}

function createAgeBuildingGeometry(style: BuildingStyle, age: HistoricalAge): BuildingGeometrySet {
  switch (age) {
    case "stone":
      return createStoneAgeBuilding(style);
    case "bronze":
      return createBronzeAgeBuilding(style);
    case "iron":
      return createIronAgeBuilding(style);
    case "medieval":
      return createMedievalBuilding(style);
    case "imperial":
      return createImperialBuilding(style);
    case "modern":
      return createModernBuilding(style);
  }
}

// === STONE AGE ===
function createStoneAgeBuilding(style: BuildingStyle): BuildingGeometrySet {
  switch (style) {
    case "officeTower":
      // Lean-to shelter
      return {
        bodyGeom: new THREE.ConeGeometry(0.6, 1, 4),
        detailGeom: new THREE.CylinderGeometry(0.05, 0.08, 0.8, 4),
        bodyMaterial: mat("#8B7355", { roughness: 0.95 }),
        detailMaterial: mat("#654321"),
      };
    case "dataCenter":
      // Rock pile
      return {
        bodyGeom: new THREE.DodecahedronGeometry(0.5, 0),
        bodyMaterial: mat("#808080", { roughness: 0.95, metalness: 0.05 }),
      };
    case "artGallery":
      // Cave painting wall
      return {
        bodyGeom: new THREE.BoxGeometry(1.2, 0.6, 0.15),
        bodyMaterial: mat("#8B6914", { roughness: 0.95 }),
      };
    case "factory":
      // Flint workshop
      return {
        bodyGeom: new THREE.BoxGeometry(0.8, 0.4, 0.8),
        detailGeom: new THREE.ConeGeometry(0.15, 0.3, 3),
        bodyMaterial: mat("#696969", { roughness: 0.9 }),
        detailMaterial: mat("#4a4a4a"),
      };
    case "warehouse":
      // Storage pit
      return {
        bodyGeom: new THREE.CylinderGeometry(0.6, 0.7, 0.3, 8),
        bodyMaterial: mat("#6B5B4F", { roughness: 0.95 }),
      };
    case "library":
      // Storytelling circle
      return {
        bodyGeom: new THREE.TorusGeometry(0.5, 0.08, 4, 8),
        detailGeom: new THREE.BoxGeometry(0.3, 0.4, 0.3),
        bodyMaterial: mat("#A0522D"),
        detailMaterial: mat("#8B7355"),
      };
    case "monument":
      // Standing stone (menhir)
      return {
        bodyGeom: new THREE.BoxGeometry(0.3, 1.2, 0.15),
        bodyMaterial: mat("#808080", { roughness: 0.85 }),
      };
    case "controlTower":
      // Lookout post
      return {
        bodyGeom: new THREE.CylinderGeometry(0.08, 0.12, 1, 6),
        detailGeom: new THREE.BoxGeometry(0.4, 0.1, 0.4),
        bodyMaterial: mat("#654321"),
        detailMaterial: mat("#8B7355"),
      };
    case "bunker":
      // Covered pit
      return {
        bodyGeom: new THREE.SphereGeometry(0.5, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
        bodyMaterial: mat("#556B2F", { roughness: 0.95 }),
      };
    case "house":
    default:
      // Thatched hut
      return {
        bodyGeom: new THREE.CylinderGeometry(0.4, 0.5, 0.5, 8),
        detailGeom: new THREE.ConeGeometry(0.6, 0.6, 8),
        bodyMaterial: mat("#D2B48C", { roughness: 0.9 }),
        detailMaterial: mat("#8B7355", { roughness: 0.95 }),
      };
  }
}

// === BRONZE AGE ===
function createBronzeAgeBuilding(style: BuildingStyle): BuildingGeometrySet {
  switch (style) {
    case "officeTower":
      // Mud-brick tower
      return {
        bodyGeom: new THREE.BoxGeometry(0.7, 1, 0.7),
        detailGeom: new THREE.BoxGeometry(0.8, 0.1, 0.8),
        bodyMaterial: mat("#CD853F", { roughness: 0.85 }),
        detailMaterial: mat("#B8860B", { metalness: 0.15 }),
      };
    case "dataCenter":
      // Granary
      return {
        bodyGeom: new THREE.CylinderGeometry(0.4, 0.5, 0.8, 8),
        detailGeom: new THREE.SphereGeometry(0.42, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
        bodyMaterial: mat("#DEB887", { roughness: 0.8 }),
        detailMaterial: mat("#D2B48C"),
      };
    case "artGallery":
      // Potter's workshop
      return {
        bodyGeom: new THREE.CylinderGeometry(0.5, 0.5, 0.5, 12),
        detailGeom: new THREE.TorusGeometry(0.3, 0.05, 8, 12),
        bodyMaterial: mat("#D2691E"),
        detailMaterial: mat("#8B4513"),
      };
    case "factory":
      // Smithy
      return {
        bodyGeom: new THREE.BoxGeometry(1, 0.6, 0.8),
        detailGeom: new THREE.CylinderGeometry(0.08, 0.12, 0.8, 6),
        bodyMaterial: mat("#8B4513"),
        detailMaterial: mat("#555544"),
      };
    case "warehouse":
      // Clay storehouse
      return {
        bodyGeom: new THREE.BoxGeometry(1.2, 0.5, 0.8),
        bodyMaterial: mat("#C4A882", { roughness: 0.85 }),
      };
    case "library":
      // Scribe's hut
      return {
        bodyGeom: new THREE.BoxGeometry(0.8, 0.6, 0.7),
        detailGeom: new THREE.ConeGeometry(0.5, 0.4, 4),
        bodyMaterial: mat("#F5DEB3"),
        detailMaterial: mat("#CD853F"),
      };
    case "monument":
      // Obelisk
      return {
        bodyGeom: (() => {
          const geom = new THREE.BoxGeometry(0.2, 1.2, 0.2);
          geom.scale(1, 1, 1);
          return geom;
        })(),
        detailGeom: new THREE.ConeGeometry(0.15, 0.3, 4),
        bodyMaterial: mat("#DAA520", { metalness: 0.2 }),
        detailMaterial: mat("#FFD700", { metalness: 0.4 }),
      };
    case "controlTower":
      // Watchtower
      return {
        bodyGeom: new THREE.CylinderGeometry(0.2, 0.25, 1, 8),
        detailGeom: new THREE.BoxGeometry(0.5, 0.15, 0.5),
        bodyMaterial: mat("#A0522D"),
        detailMaterial: mat("#8B4513"),
      };
    case "bunker":
      // Root cellar
      return {
        bodyGeom: new THREE.BoxGeometry(0.9, 0.3, 0.9),
        bodyMaterial: mat("#6B4226", { roughness: 0.9 }),
      };
    case "house":
    default:
      // Mud-brick house
      return {
        bodyGeom: new THREE.BoxGeometry(0.8, 0.6, 0.8),
        detailGeom: new THREE.BoxGeometry(0.9, 0.08, 0.9),
        bodyMaterial: mat("#CD853F", { roughness: 0.85 }),
        detailMaterial: mat("#B8860B"),
      };
  }
}

// === IRON AGE ===
function createIronAgeBuilding(style: BuildingStyle): BuildingGeometrySet {
  switch (style) {
    case "officeTower":
      // Stone tower
      return {
        bodyGeom: new THREE.CylinderGeometry(0.35, 0.45, 1, 8),
        detailGeom: new THREE.BoxGeometry(0.5, 0.12, 0.5),
        bodyMaterial: mat("#778899", { metalness: 0.15 }),
        detailMaterial: mat("#696969"),
      };
    case "dataCenter":
      // Stone vault
      return {
        bodyGeom: new THREE.BoxGeometry(0.9, 0.7, 0.7),
        detailGeom: new THREE.CylinderGeometry(0.45, 0.45, 0.9, 8, 1, false, 0, Math.PI),
        bodyMaterial: mat("#696969"),
        detailMaterial: mat("#778899"),
      };
    case "artGallery":
      // Amphitheater
      return {
        bodyGeom: new THREE.TorusGeometry(0.5, 0.15, 6, 8, Math.PI),
        bodyMaterial: mat("#DCDCDC", { roughness: 0.6 }),
      };
    case "factory":
      // Forge
      return {
        bodyGeom: new THREE.BoxGeometry(1, 0.7, 0.9),
        detailGeom: new THREE.CylinderGeometry(0.1, 0.14, 1, 6),
        bodyMaterial: mat("#2F4F4F"),
        detailMaterial: mat("#4a4a4a", { emissive: "#331100", emissiveIntensity: 0.2 }),
      };
    case "warehouse":
      // Stone warehouse
      return {
        bodyGeom: new THREE.BoxGeometry(1.3, 0.5, 0.9),
        detailGeom: new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6),
        bodyMaterial: mat("#A9A9A9"),
        detailMaterial: mat("#808080"),
      };
    case "library":
      // Archive
      return {
        bodyGeom: new THREE.BoxGeometry(0.9, 0.6, 0.7),
        detailGeom: new THREE.ConeGeometry(0.55, 0.35, 3),
        bodyMaterial: mat("#D2B48C"),
        detailMaterial: mat("#A0522D"),
      };
    case "monument":
      // Column monument
      return {
        bodyGeom: new THREE.CylinderGeometry(0.15, 0.2, 1, 12),
        detailGeom: new THREE.BoxGeometry(0.4, 0.15, 0.4),
        bodyMaterial: mat("#F5F5DC", { roughness: 0.5, metalness: 0.1 }),
        detailMaterial: mat("#D2B48C"),
      };
    case "controlTower":
      // Stone watchtower with crenellations
      return {
        bodyGeom: new THREE.CylinderGeometry(0.2, 0.25, 1, 8),
        detailGeom: new THREE.BoxGeometry(0.5, 0.2, 0.5),
        bodyMaterial: mat("#808080"),
        detailMaterial: mat("#696969"),
      };
    case "bunker":
      // Underground vault
      return {
        bodyGeom: new THREE.SphereGeometry(0.5, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
        bodyMaterial: mat("#556B2F", { metalness: 0.1 }),
      };
    case "house":
    default:
      // Stone house
      return {
        bodyGeom: new THREE.BoxGeometry(0.8, 0.7, 0.8),
        detailGeom: new THREE.ConeGeometry(0.6, 0.4, 4),
        bodyMaterial: mat("#BC8F8F"),
        detailMaterial: mat("#8B6914"),
      };
  }
}

// === MEDIEVAL AGE ===
function createMedievalBuilding(style: BuildingStyle): BuildingGeometrySet {
  switch (style) {
    case "officeTower":
      // Cathedral spire
      return {
        bodyGeom: new THREE.CylinderGeometry(0.3, 0.45, 1, 8),
        detailGeom: new THREE.ConeGeometry(0.25, 0.8, 8),
        bodyMaterial: mat("#F5F5DC", { roughness: 0.6, emissive: "#221100", emissiveIntensity: 0.1 }),
        detailMaterial: mat("#8B4513"),
      };
    case "dataCenter":
      // Castle keep
      return {
        bodyGeom: new THREE.BoxGeometry(0.9, 0.8, 0.9),
        detailGeom: new THREE.CylinderGeometry(0.12, 0.15, 0.5, 8),
        bodyMaterial: mat("#808080"),
        detailMaterial: mat("#696969"),
      };
    case "artGallery":
      // Guild hall
      return {
        bodyGeom: new THREE.BoxGeometry(1, 0.6, 0.8),
        detailGeom: new THREE.ConeGeometry(0.6, 0.5, 4),
        bodyMaterial: mat("#DEB887"),
        detailMaterial: mat("#8B0000"),
      };
    case "factory":
      // Armory
      return {
        bodyGeom: new THREE.BoxGeometry(1.1, 0.7, 1),
        detailGeom: new THREE.CylinderGeometry(0.08, 0.12, 0.9, 6),
        bodyMaterial: mat("#2F4F4F", { metalness: 0.2 }),
        detailMaterial: mat("#555544", { emissive: "#331100", emissiveIntensity: 0.15 }),
      };
    case "warehouse":
      // Market hall
      return {
        bodyGeom: new THREE.BoxGeometry(1.4, 0.5, 1),
        detailGeom: new THREE.ConeGeometry(0.8, 0.5, 4),
        bodyMaterial: mat("#D2691E"),
        detailMaterial: mat("#8B4513"),
      };
    case "library":
      // Monastery
      return {
        bodyGeom: new THREE.BoxGeometry(1, 0.6, 0.8),
        detailGeom: new THREE.CylinderGeometry(0.1, 0.12, 0.8, 8),
        bodyMaterial: mat("#F5DEB3"),
        detailMaterial: mat("#DEB887"),
      };
    case "monument":
      // Statue pedestal
      return {
        bodyGeom: new THREE.BoxGeometry(0.4, 0.6, 0.4),
        detailGeom: new THREE.SphereGeometry(0.2, 8, 6),
        bodyMaterial: mat("#808080", { roughness: 0.5 }),
        detailMaterial: mat("#DAA520", { metalness: 0.5 }),
      };
    case "controlTower":
      // Castle tower
      return {
        bodyGeom: new THREE.CylinderGeometry(0.2, 0.25, 1.2, 8),
        detailGeom: new THREE.BoxGeometry(0.55, 0.18, 0.55),
        bodyMaterial: mat("#696969"),
        detailMaterial: mat("#808080"),
      };
    case "bunker":
      // Dungeon
      return {
        bodyGeom: new THREE.BoxGeometry(1, 0.3, 1),
        bodyMaterial: mat("#2F2F2F", { roughness: 0.9 }),
      };
    case "house":
    default:
      // Half-timber house
      return {
        bodyGeom: new THREE.BoxGeometry(0.8, 0.7, 0.8),
        detailGeom: new THREE.ConeGeometry(0.65, 0.5, 4),
        bodyMaterial: mat("#DEB887"),
        detailMaterial: mat("#8B0000"),
      };
  }
}

// === IMPERIAL AGE ===
function createImperialBuilding(style: BuildingStyle): BuildingGeometrySet {
  switch (style) {
    case "officeTower":
      // Grand palace — wide box with dome roof
      return {
        bodyGeom: new THREE.BoxGeometry(1.0, 0.8, 0.9),
        detailGeom: new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        bodyMaterial: mat("#FAEBD7", { roughness: 0.4, metalness: 0.2 }),
        detailMaterial: mat("#DAA520", { metalness: 0.6, emissive: "#AA8800", emissiveIntensity: 0.15 }),
      };
    case "dataCenter":
      // Treasury — wide vault
      return {
        bodyGeom: new THREE.BoxGeometry(1.0, 0.7, 0.9),
        detailGeom: new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        bodyMaterial: mat("#DAA520", { metalness: 0.5 }),
        detailMaterial: mat("#FFD700", { metalness: 0.7, emissive: "#AA8800", emissiveIntensity: 0.2 }),
      };
    case "artGallery":
      // Opera house — wide with dome
      return {
        bodyGeom: new THREE.BoxGeometry(1.1, 0.5, 0.9),
        detailGeom: new THREE.SphereGeometry(0.55, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        bodyMaterial: mat("#FAEBD7", { roughness: 0.4 }),
        detailMaterial: mat("#FFFAF0", { roughness: 0.3, metalness: 0.1 }),
      };
    case "factory":
      // Arsenal — wide workshop
      return {
        bodyGeom: new THREE.BoxGeometry(1.2, 0.7, 1),
        detailGeom: new THREE.ConeGeometry(0.7, 0.4, 4),
        bodyMaterial: mat("#4A4A4A", { metalness: 0.3 }),
        detailMaterial: mat("#333333"),
      };
    case "warehouse":
      // Grand bazaar
      return {
        bodyGeom: new THREE.BoxGeometry(1.3, 0.5, 1.1),
        detailGeom: new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        bodyMaterial: mat("#CD853F"),
        detailMaterial: mat("#B8860B", { metalness: 0.3 }),
      };
    case "library":
      // University — wide with peaked roof
      return {
        bodyGeom: new THREE.BoxGeometry(1.1, 0.7, 0.9),
        detailGeom: new THREE.ConeGeometry(0.7, 0.5, 4),
        bodyMaterial: mat("#F5F5DC", { roughness: 0.5 }),
        detailMaterial: mat("#FAEBD7", { roughness: 0.3 }),
      };
    case "monument":
      // Triumphal arch
      return {
        bodyGeom: new THREE.BoxGeometry(0.8, 1, 0.3),
        detailGeom: new THREE.BoxGeometry(0.1, 0.2, 0.1),
        bodyMaterial: mat("#FAEBD7", { roughness: 0.4 }),
        detailMaterial: mat("#FFD700", { metalness: 0.6 }),
      };
    case "controlTower":
      // Fortress tower — box base, not cylinder
      return {
        bodyGeom: new THREE.BoxGeometry(0.6, 0.9, 0.6),
        detailGeom: new THREE.BoxGeometry(0.7, 0.18, 0.7),
        bodyMaterial: mat("#808080", { metalness: 0.15 }),
        detailMaterial: mat("#DAA520", { metalness: 0.3 }),
      };
    case "bunker":
      // Powder magazine
      return {
        bodyGeom: new THREE.BoxGeometry(1, 0.35, 1),
        bodyMaterial: mat("#4A4A4A", { roughness: 0.8, metalness: 0.2 }),
      };
    case "house":
    default:
      // Manor house — wide with peaked roof
      return {
        bodyGeom: new THREE.BoxGeometry(1.0, 0.7, 0.9),
        detailGeom: new THREE.ConeGeometry(0.65, 0.45, 4),
        bodyMaterial: mat("#FFFAF0", { roughness: 0.5 }),
        detailMaterial: mat("#8B0000"),
      };
  }
}

// === MODERN AGE ===
function createModernBuilding(style: BuildingStyle): BuildingGeometrySet {
  switch (style) {
    case "officeTower":
      return {
        bodyGeom: new THREE.BoxGeometry(0.8, 1, 0.8),
        detailGeom: new THREE.BoxGeometry(0.9, 0.15, 0.9),
        bodyMaterial: mat("#88CCFF", { transparent: true, opacity: 0.85, metalness: 0.7, roughness: 0.15 }),
        detailMaterial: mat("#AADDFF", { transparent: true, opacity: 0.6, metalness: 0.9, roughness: 0.05, emissive: "#335577", emissiveIntensity: 0.3 }),
      };
    case "dataCenter":
      return {
        bodyGeom: new THREE.BoxGeometry(1, 1, 0.7),
        detailGeom: new THREE.BoxGeometry(0.85, 0.05, 0.55),
        bodyMaterial: mat("#334455", { roughness: 0.7, emissive: "#002244", emissiveIntensity: 0.4 }),
        detailMaterial: mat("#00ff88", { emissive: "#00ff88", emissiveIntensity: 0.8, transparent: true, opacity: 0.7 }),
      };
    case "artGallery":
      return {
        bodyGeom: new THREE.CylinderGeometry(0.6, 0.6, 0.4, 16),
        detailGeom: new THREE.SphereGeometry(0.6, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        bodyMaterial: mat("#FF88AA", { roughness: 0.5, metalness: 0.1 }),
        detailMaterial: mat("#FFAACC", { transparent: true, opacity: 0.7, metalness: 0.3, roughness: 0.2 }),
      };
    case "factory":
      return {
        bodyGeom: new THREE.BoxGeometry(1.2, 1, 1.2),
        detailGeom: new THREE.CylinderGeometry(0.1, 0.14, 1.2, 8),
        bodyMaterial: mat("#887766", { roughness: 0.9, metalness: 0.1 }),
        detailMaterial: mat("#555544", { roughness: 0.8 }),
      };
    case "warehouse":
      return {
        bodyGeom: new THREE.BoxGeometry(1.6, 0.5, 1),
        detailGeom: (() => {
          const geom = new THREE.CylinderGeometry(0.5, 0.5, 1.6, 16, 1, false, 0, Math.PI);
          geom.rotateZ(Math.PI / 2);
          return geom;
        })(),
        bodyMaterial: mat("#BBAA88", { roughness: 0.8, metalness: 0.05 }),
        detailMaterial: mat("#AA9977", { roughness: 0.7 }),
      };
    case "library":
      return {
        bodyGeom: new THREE.BoxGeometry(1.1, 0.7, 0.9),
        detailGeom: new THREE.ConeGeometry(0.65, 0.5, 4),
        bodyMaterial: mat("#DEB887", { roughness: 0.7, metalness: 0.05 }),
        detailMaterial: mat("#8B4513", { roughness: 0.6 }),
      };
    case "monument":
      return {
        bodyGeom: new THREE.BoxGeometry(0.6, 1, 0.6),
        detailGeom: new THREE.ConeGeometry(0.35, 0.6, 8),
        bodyMaterial: mat("#E8DCC8", { roughness: 0.6, metalness: 0.15 }),
        detailMaterial: mat("#FFD700", { metalness: 0.85, roughness: 0.1, emissive: "#AA8800", emissiveIntensity: 0.2 }),
      };
    case "controlTower":
      return {
        bodyGeom: new THREE.BoxGeometry(0.5, 1, 0.5),
        detailGeom: new THREE.BoxGeometry(0.6, 0.2, 0.6),
        bodyMaterial: mat("#AAAACC", { roughness: 0.3, metalness: 0.6 }),
        detailMaterial: mat("#88AAFF", { metalness: 0.7, roughness: 0.1, emissive: "#4466AA", emissiveIntensity: 0.4 }),
      };
    case "bunker":
      return {
        bodyGeom: new THREE.BoxGeometry(1.4, 0.35, 1.4),
        bodyMaterial: mat("#556655", { roughness: 0.95, metalness: 0.15 }),
      };
    case "house":
    default:
      return {
        bodyGeom: new THREE.BoxGeometry(1, 1, 1),
        detailGeom: new THREE.ConeGeometry(0.7, 0.5, 4),
        bodyMaterial: mat("#FFDDBB", { roughness: 0.8, metalness: 0.05 }),
        detailMaterial: mat("#AA6633", { roughness: 0.6 }),
      };
  }
}
