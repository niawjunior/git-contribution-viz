import * as THREE from "three";
import type { BuildingStyle } from "@/lib/types";

export interface BuildingGeometrySet {
  bodyGeom: THREE.BufferGeometry;
  detailGeom?: THREE.BufferGeometry;
  bodyMaterial: THREE.Material;
  detailMaterial?: THREE.Material;
}

// Cache geometries to avoid recreating
const cache = new Map<BuildingStyle, BuildingGeometrySet>();

export function getBuildingGeometry(style: BuildingStyle): BuildingGeometrySet {
  const cached = cache.get(style);
  if (cached) return cached;

  const result = createBuildingGeometry(style);
  cache.set(style, result);
  return result;
}

function createBuildingGeometry(style: BuildingStyle): BuildingGeometrySet {
  switch (style) {
    case "officeTower":
      return {
        bodyGeom: new THREE.CylinderGeometry(0.4, 0.5, 1, 8),
        detailGeom: new THREE.BoxGeometry(0.9, 0.15, 0.9),
        bodyMaterial: new THREE.MeshStandardMaterial({
          color: "#88CCFF",
          transparent: true,
          opacity: 0.85,
          metalness: 0.7,
          roughness: 0.15,
        }),
        detailMaterial: new THREE.MeshStandardMaterial({
          color: "#AADDFF",
          transparent: true,
          opacity: 0.6,
          metalness: 0.9,
          roughness: 0.05,
          emissive: "#335577",
          emissiveIntensity: 0.3,
        }),
      };

    case "dataCenter":
      return {
        bodyGeom: new THREE.BoxGeometry(1, 1, 0.7),
        detailGeom: new THREE.BoxGeometry(0.85, 0.05, 0.55),
        bodyMaterial: new THREE.MeshStandardMaterial({
          color: "#334455",
          roughness: 0.7,
          emissive: "#002244",
          emissiveIntensity: 0.4,
        }),
        detailMaterial: new THREE.MeshStandardMaterial({
          color: "#00ff88",
          emissive: "#00ff88",
          emissiveIntensity: 0.8,
          transparent: true,
          opacity: 0.7,
        }),
      };

    case "artGallery":
      return {
        bodyGeom: new THREE.CylinderGeometry(0.6, 0.6, 0.4, 16),
        detailGeom: new THREE.SphereGeometry(0.6, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        bodyMaterial: new THREE.MeshStandardMaterial({
          color: "#FF88AA",
          roughness: 0.5,
          metalness: 0.1,
        }),
        detailMaterial: new THREE.MeshStandardMaterial({
          color: "#FFAACC",
          transparent: true,
          opacity: 0.7,
          metalness: 0.3,
          roughness: 0.2,
        }),
      };

    case "factory":
      return {
        bodyGeom: new THREE.BoxGeometry(1.2, 1, 1.2),
        detailGeom: new THREE.CylinderGeometry(0.1, 0.14, 1.2, 8),
        bodyMaterial: new THREE.MeshStandardMaterial({
          color: "#887766",
          roughness: 0.9,
          metalness: 0.1,
        }),
        detailMaterial: new THREE.MeshStandardMaterial({
          color: "#555544",
          roughness: 0.8,
        }),
      };

    case "warehouse":
      return {
        bodyGeom: new THREE.BoxGeometry(1.6, 0.5, 1),
        detailGeom: (() => {
          const geom = new THREE.CylinderGeometry(0.5, 0.5, 1.6, 16, 1, false, 0, Math.PI);
          geom.rotateZ(Math.PI / 2);
          return geom;
        })(),
        bodyMaterial: new THREE.MeshStandardMaterial({
          color: "#BBAA88",
          roughness: 0.8,
          metalness: 0.05,
        }),
        detailMaterial: new THREE.MeshStandardMaterial({
          color: "#AA9977",
          roughness: 0.7,
        }),
      };

    case "library":
      return {
        bodyGeom: new THREE.BoxGeometry(1.1, 0.7, 0.9),
        detailGeom: new THREE.ConeGeometry(0.65, 0.5, 4),
        bodyMaterial: new THREE.MeshStandardMaterial({
          color: "#DEB887",
          roughness: 0.7,
          metalness: 0.05,
        }),
        detailMaterial: new THREE.MeshStandardMaterial({
          color: "#8B4513",
          roughness: 0.6,
        }),
      };

    case "monument":
      return {
        bodyGeom: new THREE.CylinderGeometry(0.45, 0.55, 1, 8),
        detailGeom: new THREE.ConeGeometry(0.3, 0.8, 8),
        bodyMaterial: new THREE.MeshStandardMaterial({
          color: "#E8DCC8",
          roughness: 0.6,
          metalness: 0.15,
        }),
        detailMaterial: new THREE.MeshStandardMaterial({
          color: "#FFD700",
          metalness: 0.85,
          roughness: 0.1,
          emissive: "#AA8800",
          emissiveIntensity: 0.2,
        }),
      };

    case "controlTower":
      return {
        bodyGeom: new THREE.CylinderGeometry(0.15, 0.22, 1, 8),
        detailGeom: new THREE.BoxGeometry(0.6, 0.2, 0.6),
        bodyMaterial: new THREE.MeshStandardMaterial({
          color: "#AAAACC",
          roughness: 0.3,
          metalness: 0.6,
        }),
        detailMaterial: new THREE.MeshStandardMaterial({
          color: "#88AAFF",
          metalness: 0.7,
          roughness: 0.1,
          emissive: "#4466AA",
          emissiveIntensity: 0.4,
        }),
      };

    case "bunker":
      return {
        bodyGeom: new THREE.BoxGeometry(1.4, 0.35, 1.4),
        bodyMaterial: new THREE.MeshStandardMaterial({
          color: "#556655",
          roughness: 0.95,
          metalness: 0.15,
        }),
      };

    case "house":
    default:
      return {
        bodyGeom: new THREE.BoxGeometry(1, 1, 1),
        detailGeom: new THREE.ConeGeometry(0.7, 0.5, 4),
        bodyMaterial: new THREE.MeshStandardMaterial({
          color: "#FFDDBB",
          roughness: 0.8,
          metalness: 0.05,
        }),
        detailMaterial: new THREE.MeshStandardMaterial({
          color: "#AA6633",
          roughness: 0.6,
        }),
      };
  }
}
