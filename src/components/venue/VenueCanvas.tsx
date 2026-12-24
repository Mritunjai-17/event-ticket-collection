"use client";

import { Component, type ReactNode, useEffect, useMemo, useState } from "react";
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

class CanvasErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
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
  const [contextLost, setContextLost] = useState(false);
  const [glElement, setGlElement] = useState<HTMLCanvasElement | null>(null);
  const graphicsQuality = useExperienceStore((s) => s.graphicsQuality);
  const setVenueReady = useExperienceStore((s) => s.setVenueReady);

  const initialFraming = useMemo(() => {
    const aspect =
      typeof window !== "undefined"
        ? window.innerWidth / Math.max(1, window.innerHeight)
        : 16 / 10;
    return calculateVenueFraming(venue, 52, aspect);
  }, [venue]);

  useEffect(() => {
    const ok = checkWebGLAvailable();
    setSupported(ok);
    if (!ok) {
      onFallbackRequested();
      setVenueReady(true);
    }
  }, [onFallbackRequested, setVenueReady]);

  useEffect(() => {
    if (!glElement) return;
    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    glElement.addEventListener("webglcontextlost", onLost);
    glElement.addEventListener("webglcontextrestored", onRestored);
    return () => {
      glElement.removeEventListener("webglcontextlost", onLost);
      glElement.removeEventListener("webglcontextrestored", onRestored);
    };
  }, [glElement]);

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
    <div className="relative h-full w-full bg-[#080A0F]">
      <CanvasErrorBoundary onError={onFallbackRequested}>
        <Canvas
          dpr={dpr}
          shadows={
            graphicsQuality === "HIGH"
              ? { type: THREE.PCFShadowMap }
              : false
          }
          camera={{
            fov: 52,
            near: initialFraming.near,
            far: initialFraming.far,
            position: initialFraming.overview.position,
          }}
          gl={{
            antialias: graphicsQuality !== "LOW",
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          onCreated={({ gl }) => {
            setGlElement(gl.domElement);
            requestAnimationFrame(() => setVenueReady(true));
          }}
        >
          <color attach="background" args={["#080A0F"]} />
          <fog attach="fog" args={["#080A0F", 280, 680]} />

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
      </CanvasErrorBoundary>

      {contextLost && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-[#080A0F]/95 px-6 text-center text-[#F5F4EF]">
          <p className="font-display text-lg font-bold">
            3D WebGL context paused
          </p>
          <p className="max-w-md text-[13px] text-[#B5B7BF]">
            Hardware graphics reset briefly. Switch to the interactive 2D seat
            map or continue in a moment.
          </p>
          <button
            type="button"
            onClick={onFallbackRequested}
            className="bg-[#E85336] px-4 py-2 text-[13px] font-semibold text-white"
          >
            Open 2D Seat Map
          </button>
        </div>
      )}
    </div>
  );
}
