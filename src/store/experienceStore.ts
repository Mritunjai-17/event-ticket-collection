"use client";

import { create } from "zustand";
import type {
  CameraOwnership,
  ExperienceStateId,
  GraphicsQuality,
} from "@/types/booking";

interface ExperienceStoreState {
  experienceState: ExperienceStateId;
  cameraOwnership: CameraOwnership;
  isMatrixInteractive: boolean;
  focusedSectionId: string | null;
  hoveredSectionId: string | null;
  hoveredSeatId: string | null;
  previewSeatId: string | null;
  graphicsQuality: GraphicsQuality;
  prefersReducedMotion: boolean;
  isAccessibleListOpen: boolean;
  is2DMatrixFallbackOpen: boolean;
  isVenueReady: boolean;
  resetViewNonce: number;
  zoomNonce: { id: number; delta: number } | null;

  setExperienceState: (state: ExperienceStateId) => void;
  setCameraOwnership: (owner: CameraOwnership) => void;
  setMatrixInteractive: (interactive: boolean) => void;
  focusSection: (sectionId: string | null) => void;
  setHoveredSection: (sectionId: string | null) => void;
  setHoveredSeat: (seatId: string | null) => void;
  setPreviewSeat: (seatId: string | null) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setPrefersReducedMotion: (reduced: boolean) => void;
  setAccessibleListOpen: (open: boolean) => void;
  set2DMatrixFallbackOpen: (open: boolean) => void;
  setVenueReady: (ready: boolean) => void;
  triggerResetView: () => void;
  triggerZoom: (delta: number) => void;
  resetExperienceState: () => void;
}

export const useExperienceStore = create<ExperienceStoreState>((set) => ({
  experienceState: "VENUE_LOADING",
  cameraOwnership: "SCROLL_CONTROLLED",
  isMatrixInteractive: false,
  focusedSectionId: null,
  hoveredSectionId: null,
  hoveredSeatId: null,
  previewSeatId: null,
  graphicsQuality: "HIGH",
  prefersReducedMotion: false,
  isAccessibleListOpen: false,
  is2DMatrixFallbackOpen: false,
  isVenueReady: false,
  resetViewNonce: 0,
  zoomNonce: null,

  setExperienceState: (experienceState) => set({ experienceState }),
  setCameraOwnership: (cameraOwnership) => set({ cameraOwnership }),
  setMatrixInteractive: (isMatrixInteractive) => set({ isMatrixInteractive }),

  focusSection: (focusedSectionId) =>
    set((state) => ({
      focusedSectionId,
      cameraOwnership: state.isMatrixInteractive
        ? "SECTION_TRANSITION"
        : state.cameraOwnership,
      experienceState: focusedSectionId
        ? "SECTION_FOCUS"
        : state.isMatrixInteractive
          ? "MATRIX_READY"
          : state.experienceState,
    })),

  setHoveredSection: (hoveredSectionId) => set({ hoveredSectionId }),
  setHoveredSeat: (hoveredSeatId) => set({ hoveredSeatId }),

  setPreviewSeat: (previewSeatId) =>
    set((state) => ({
      previewSeatId,
      cameraOwnership: previewSeatId
        ? "SEAT_PREVIEW"
        : state.isMatrixInteractive
          ? "USER_CONTROLLED"
          : "SCROLL_CONTROLLED",
    })),

  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),
  setPrefersReducedMotion: (prefersReducedMotion) =>
    set({ prefersReducedMotion }),
  setAccessibleListOpen: (isAccessibleListOpen) => set({ isAccessibleListOpen }),
  set2DMatrixFallbackOpen: (is2DMatrixFallbackOpen) =>
    set({ is2DMatrixFallbackOpen }),
  setVenueReady: (ready) =>
    set((state) => ({
      isVenueReady: ready,
      experienceState:
        ready && state.experienceState === "VENUE_LOADING"
          ? "VENUE_OVERVIEW"
          : state.experienceState,
    })),
  triggerResetView: () =>
    set((s) => ({
      focusedSectionId: null,
      cameraOwnership: s.isMatrixInteractive
        ? "SECTION_TRANSITION"
        : s.cameraOwnership,
      experienceState: s.isMatrixInteractive
        ? "MATRIX_READY"
        : s.experienceState,
      resetViewNonce: s.resetViewNonce + 1,
    })),
  triggerZoom: (delta) =>
    set((s) => ({ zoomNonce: { id: (s.zoomNonce?.id ?? 0) + 1, delta } })),
  resetExperienceState: () =>
    set({
      experienceState: "VENUE_LOADING",
      cameraOwnership: "SCROLL_CONTROLLED",
      isMatrixInteractive: false,
      focusedSectionId: null,
      hoveredSectionId: null,
      hoveredSeatId: null,
      previewSeatId: null,
      isAccessibleListOpen: false,
      is2DMatrixFallbackOpen: false,
      isVenueReady: false,
    }),
}));
