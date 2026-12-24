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
    const dim = scrollTimelineState.isSeatPreviewActive
      ? 0
      : scrollTimelineState.stageDim;

    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(0.95, 1.35, dim);
    }
    if (keyRef.current) {
      keyRef.current.intensity = THREE.MathUtils.lerp(1.25, 1.55, dim);
    }
    if (fillRef.current) {
      fillRef.current.intensity = THREE.MathUtils.lerp(0.6, 0.85, dim);
    }
    if (accentLightRef.current) {
      accentLightRef.current.intensity = THREE.MathUtils.lerp(48, 10, dim);
    }
  });

  return (
    <group name="venue-lighting">
      {/* Neutral architectural illumination */}
      <ambientLight ref={ambientRef} intensity={0.95} color="#dfe5f0" />
      <hemisphereLight args={["#eef2fa", "#242834", 0.9]} />

      <directionalLight
        ref={keyRef}
        position={[48, 86, 62]}
        intensity={1.25}
        color="#ffffff"
        castShadow={quality === "HIGH"}
      />

      <directionalLight
        ref={fillRef}
        position={[-48, 52, -46]}
        intensity={0.6}
        color="#cfd8ec"
      />

      {/* Event-specific stage/field concert accent */}
      <pointLight
        ref={accentLightRef}
        position={venue.stageConfiguration.stageFocalPoint}
        intensity={68}
        distance={105}
        decay={1.35}
        color={theme.primary}
      />

      {/* Warm exterior stadium facade uplighting & secondary interior wash */}
      {quality !== "LOW" && (
        <>
          <pointLight
            position={[0, 24, 8]}
            intensity={34}
            distance={115}
            decay={1.45}
            color="#f02daa"
          />
          <pointLight
            position={[-62, 16, 48]}
            intensity={36}
            distance={95}
            decay={1.65}
            color="#f5ca8a"
          />
          <pointLight
            position={[62, 16, 48]}
            intensity={36}
            distance={95}
            decay={1.65}
            color="#f5ca8a"
          />
        </>
      )}
    </group>
  );
}
