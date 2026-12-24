"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { GraphicsQuality } from "@/types/booking";
import type { EventTheme } from "@/types/event";
import type { VenueConfiguration } from "@/types/venue";
import { scrollTimelineState } from "@/utils/scrollTimelineState";

interface VenueLightingProps {
  venue: VenueConfiguration;
  theme: EventTheme;
  quality: GraphicsQuality;
}

export function VenueLighting({ venue, theme, quality }: VenueLightingProps) {
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const accentLightRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    const dim = scrollTimelineState.stageDim;
    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(1.05, 1.35, dim);
    }
    if (keyRef.current) {
      keyRef.current.intensity = THREE.MathUtils.lerp(1.35, 1.55, dim);
    }
    if (fillRef.current) {
      fillRef.current.intensity = THREE.MathUtils.lerp(0.65, 0.85, dim);
    }
    if (accentLightRef.current) {
      accentLightRef.current.intensity = THREE.MathUtils.lerp(36, 8, dim);
    }
  });

  return (
    <group name="venue-lighting">
      {/* Sufficient neutral architectural illumination so every tier & seat reads clearly */}
      <ambientLight ref={ambientRef} intensity={1.05} color="#e4e8f0" />
      <hemisphereLight args={["#eef2fa", "#2b2f3a", 0.95]} />

      <directionalLight
        ref={keyRef}
        position={[48, 86, 62]}
        intensity={1.35}
        color="#ffffff"
        castShadow={quality === "HIGH"}
      />

      <directionalLight
        ref={fillRef}
        position={[-48, 52, -46]}
        intensity={0.65}
        color="#d4ddf0"
      />

      {/* Event-specific stage/field accent illumination */}
      <pointLight
        ref={accentLightRef}
        position={venue.stageConfiguration.stageFocalPoint}
        intensity={36}
        distance={80}
        decay={1.5}
        color={theme.primary}
      />

      {quality !== "LOW" && (
        <pointLight
          position={[0, 22, 10]}
          intensity={14}
          distance={85}
          decay={1.8}
          color={theme.secondary}
        />
      )}
    </group>
  );
}
