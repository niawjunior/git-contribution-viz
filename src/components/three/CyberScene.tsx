"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { ACESFilmicToneMapping } from "three";
import { CityLighting } from "./CityLighting";
import { HexGrid } from "./HexGrid";
import { TerritoryBorders } from "./TerritoryBorders";
import { CameraController } from "./CameraController";
import { BuildingDistricts } from "./BuildingDistricts";
import { ContributorVehicles } from "./ContributorVehicles";
import { RainParticles } from "./RainParticles";
import { CommitParticles } from "./CommitParticles";
import { VegetationLayer } from "./VegetationLayer";
import { StreetLamps } from "./StreetLamps";
import { CloudLayer } from "./CloudLayer";
import { LevelUpEffect } from "./LevelUpEffect";

export default function CyberScene() {
  return (
    <Canvas
      camera={{ position: [60, 60, 60], fov: 35, near: 0.1, far: 400 }}
      gl={{
        antialias: true,
        toneMapping: ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
        powerPreference: "high-performance",
      }}
      style={{ background: "#87CEEB" }}
      dpr={[1, 1.5]}
    >
      <CityLighting />
      <HexGrid />
      <TerritoryBorders />
      <BuildingDistricts />
      <Suspense fallback={null}>
        <ContributorVehicles />
      </Suspense>
      <VegetationLayer />
      <StreetLamps />
      <CloudLayer />
      <RainParticles />
      <CommitParticles />
      <LevelUpEffect />
      <CameraController />
    </Canvas>
  );
}
