"use client";

import { useRef, useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { useCityStore } from "@/lib/store";

export function CameraController() {
  const autoRotate = useCityStore((s) => s.autoRotate);
  const selectedContributor = useCityStore((s) => s.selectedContributor);
  const layout = useCityStore((s) => s.layout);
  const cursorMode = useCityStore((s) => s.cursorMode);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null);
  const targetRef = useRef<THREE.Vector3 | null>(null);

  useEffect(() => {
    if (!selectedContributor || !layout) {
      targetRef.current = null;
      return;
    }
    const village = layout.villages.find(
      (v) => v.contributor.name === selectedContributor
    );
    if (village) {
      targetRef.current = new THREE.Vector3(...village.center);
    }
  }, [selectedContributor, layout]);

  const mouseButtons = useMemo(() => {
    switch (cursorMode) {
      case "pan":
        return {
          LEFT: THREE.MOUSE.PAN,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.ROTATE,
        };
      case "select":
      case "inspect":
        return {
          LEFT: -1 as THREE.MOUSE, // disabled — clicks go to 3D scene
          MIDDLE: THREE.MOUSE.PAN,
          RIGHT: THREE.MOUSE.ROTATE,
        };
      case "orbit":
      default:
        return {
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.PAN,
          RIGHT: THREE.MOUSE.PAN,
        };
    }
  }, [cursorMode]);

  // Update controls when mode changes
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.mouseButtons = mouseButtons;
    }
  }, [mouseButtons]);

  useFrame((_, delta) => {
    if (!controlsRef.current || !targetRef.current) return;
    controlsRef.current.target.lerp(targetRef.current, delta * 3);
    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={true}
      panSpeed={1.0}
      screenSpacePanning={false}
      autoRotate={autoRotate && !selectedContributor}
      autoRotateSpeed={0.15}
      maxPolarAngle={Math.PI / 2.5}
      minPolarAngle={0.2}
      minDistance={5}
      maxDistance={200}
      enableDamping
      dampingFactor={0.05}
      mouseButtons={mouseButtons}
    />
  );
}
