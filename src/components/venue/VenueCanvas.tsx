"use client";

import { useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { CameraController } from "@/components/experience/CameraController";
import { useExperienceStore } from "@/store/experienceStore";
import type { EventTheme } from "@/types/event";
import type { GeneratedSectionSummary, SeatData } from "@/types/seat";
import type { ShowTicketCategory } from "@/types/show";
import type { VenueConfiguration } from "@/types/venue";
import { calculateVenueFraming } from "@/utils/calculateVenueFraming";
import { VenueEngine } from "./VenueEngine";

interface VenueCanvasProps {
  venue: VenueConfiguration;
  theme: EventTheme;
  seats: SeatData[];
  sections: GeneratedSectionSummary[];
  categories: ShowTicketCategory[];
  onFallbackRequested: () => void;
}

function checkWebGLAvailable(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function VenueCanvas({
  venue,
  theme,
  seats,
  sections,
  categories,
  onFallbackRequested,
}: VenueCanvasProps) {
  const [supported, setSupported] = useState(true);
  const graphicsQuality = useExperienceStore((s) => s.graphicsQuality);
  const setVenueReady = useExperienceStore((s) => s.setVenueReady);

  const initialFraming = useMemo(() => {
    const aspect =
      typeof window !== "undefined"
        ? window.innerWidth / Math.max(1, window.innerHeight)
        : 16 / 10;
    return calculateVenueFraming(venue, 50, aspect);
  }, [venue]);

  useEffect(() => {
    const ok = checkWebGLAvailable();
    setSupported(ok);
    if (!ok) {
      onFallbackRequested();
      setVenueReady(true);
    }
  }, [onFallbackRequested, setVenueReady]);

  if (!supported) {
    return null;
  }

  const dpr: [number, number] =
    graphicsQuality === "HIGH"
      ? [1, 2]
      : graphicsQuality === "MEDIUM"
        ? [1, 1.5]
        : [1, 1];

  return (
    <div className="h-full w-full bg-[#15171D]">
      <Canvas
        dpr={dpr}
        shadows={graphicsQuality === "HIGH"}
        camera={{
          fov: 50,
          near: initialFraming.near,
          far: initialFraming.far,
          position: initialFraming.overview.position,
        }}
        gl={{
          antialias: graphicsQuality !== "LOW",
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={() => {
          requestAnimationFrame(() => setVenueReady(true));
        }}
      >
        <color attach="background" args={["#15171D"]} />
        <fog attach="fog" args={["#15171D", 280, 620]} />

        <CameraController venue={venue} seats={seats} sections={sections} />
        <VenueEngine
          venue={venue}
          theme={theme}
          seats={seats}
          sections={sections}
          categories={categories}
          quality={graphicsQuality}
        />
      </Canvas>
    </div>
  );
}
