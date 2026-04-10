"use client";

import { useCityStore } from "@/lib/store";

export function CityGround() {
  const layout = useCityStore((s) => s.layout);

  return (
    <>
      {/* Main grass plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#4a7c3f" roughness={0.9} metalness={0} />
      </mesh>

      {/* Center plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[5, 32]} />
        <meshStandardMaterial color="#8B8680" roughness={0.7} metalness={0.1} />
      </mesh>

      {/* Village plot circles */}
      {layout?.villages.map((village) => (
        <mesh
          key={`ground-${village.contributor.name}-${village.rank}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[village.center[0], 0.01, village.center[2]]}
        >
          <circleGeometry args={[village.plotRadius, 32]} />
          <meshStandardMaterial
            color="#5a9c4f"
            roughness={0.85}
            metalness={0}
          />
        </mesh>
      ))}
    </>
  );
}
