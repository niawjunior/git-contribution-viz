"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const CLOUD_COUNT = 8;
const CLOUD_AREA = 80;
const CLOUD_HEIGHT_MIN = 25;
const CLOUD_HEIGHT_MAX = 35;

interface CloudData {
  position: [number, number, number];
  scale: number;
  speed: number;
  spheres: Array<{ offset: [number, number, number]; scale: number }>;
}

function generateClouds(): CloudData[] {
  const clouds: CloudData[] = [];
  for (let i = 0; i < CLOUD_COUNT; i++) {
    const y = CLOUD_HEIGHT_MIN + Math.random() * (CLOUD_HEIGHT_MAX - CLOUD_HEIGHT_MIN);
    const scale = 1 + Math.random() * 2;
    const sphereCount = 3 + Math.floor(Math.random() * 3);
    const spheres: CloudData["spheres"] = [];

    for (let j = 0; j < sphereCount; j++) {
      spheres.push({
        offset: [
          (j - sphereCount / 2) * 0.8 + Math.random() * 0.3,
          Math.random() * 0.3 - 0.15,
          Math.random() * 0.4 - 0.2,
        ],
        scale: 0.5 + Math.random() * 0.6,
      });
    }

    clouds.push({
      position: [
        (Math.random() - 0.5) * CLOUD_AREA,
        y,
        (Math.random() - 0.5) * CLOUD_AREA,
      ],
      scale,
      speed: 0.3 + Math.random() * 0.5,
      spheres,
    });
  }
  return clouds;
}

export function CloudLayer() {
  const cloudsRef = useRef(generateClouds());
  const groupRefs = useRef<(THREE.Group | null)[]>(new Array(CLOUD_COUNT).fill(null));

  useFrame((_, delta) => {
    cloudsRef.current.forEach((cloud, i) => {
      const group = groupRefs.current[i];
      if (!group) return;

      // Drift clouds
      group.position.x += cloud.speed * delta;

      // Wrap around
      if (group.position.x > CLOUD_AREA / 2) {
        group.position.x = -CLOUD_AREA / 2;
      }
    });
  });

  return (
    <group>
      {cloudsRef.current.map((cloud, i) => (
        <group
          key={i}
          ref={(el) => { groupRefs.current[i] = el; }}
          position={cloud.position}
          scale={[cloud.scale, cloud.scale * 0.5, cloud.scale]}
        >
          {cloud.spheres.map((sphere, j) => (
            <mesh key={j} position={sphere.offset}>
              <sphereGeometry args={[sphere.scale, 8, 6]} />
              <meshStandardMaterial
                color="#ffffff"
                transparent
                opacity={0.6}
                roughness={1}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
