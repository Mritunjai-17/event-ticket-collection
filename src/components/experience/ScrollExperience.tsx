"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type Lenis from "lenis";
import { AccessibleSeatList } from "@/components/seating/AccessibleSeatList";
import { AccessibleSeatMatrix2D } from "@/components/seating/AccessibleSeatMatrix2D";
import { SeatMatrix } from "@/components/seating/SeatMatrix";
import { SeatTooltip } from "@/components/seating/SeatTooltip";
import { resolveShowTicketCategories } from "@/data/ticketCategories";
import {
  fetchLiveShowVenueState,
  fetchUnavailableSeatIds,
} from "@/lib/backendClient";
import { useBookingStore } from "@/store/bookingStore";
import { useExperienceStore } from "@/store/experienceStore";
import type { EventItem } from "@/types/event";
import type { ShowItem } from "@/types/show";
import type { VenueConfiguration } from "@/types/venue";
import { generateCanonicalSeats } from "@/utils/generateSeats";
import { scrollTimelineState } from "@/utils/scrollTimelineState";
import { MasterScrollTimeline } from "./MasterScrollTimeline";
import { VenueExperienceHeader } from "./VenueExperienceHeader";
import { VenueExplorationOverlay } from "./VenueExplorationOverlay";

const VenueCanvas = dynamic(
  () => import("@/components/venue/VenueCanvas").then((m) => m.VenueCanvas),
  { ssr: false }
);

interface ScrollExperienceProps {
  event: EventItem;
  show: ShowItem;
  venue: VenueConfiguration;
}

export function ScrollExperience({
  event,
  show,
  venue,
}: ScrollExperienceProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  const selectEventAndShow = useBookingStore((s) => s.selectEventAndShow);
  const setLiveEventData = useBookingStore((s) => s.setLiveEventData);
  const setLiveVenueData = useBookingStore((s) => s.setLiveVenueData);
  const setLiveUnavailableSeatIds = useBookingStore(
    (s) => s.setLiveUnavailableSeatIds
  );
  const liveShow = useBookingStore((s) => s.liveShow);
  const liveVenue = useBookingStore((s) => s.liveVenue);
  const liveUnavailableSeatIds = useBookingStore(
    (s) => s.liveUnavailableSeatIds
  );
  const setSectionFilter = useBookingStore((s) => s.setSectionFilter);

  const isVenueReady = useExperienceStore((s) => s.isVenueReady);
  const is2DMatrixFallbackOpen = useExperienceStore(
    (s) => s.is2DMatrixFallbackOpen
  );
  const prefersReducedMotion = useExperienceStore(
    (s) => s.prefersReducedMotion
  );
  const setPrefersReducedMotion = useExperienceStore(
    (s) => s.setPrefersReducedMotion
  );
  const setGraphicsQuality = useExperienceStore((s) => s.setGraphicsQuality);
  const setExperienceState = useExperienceStore((s) => s.setExperienceState);
  const setMatrixInteractive = useExperienceStore((s) => s.setMatrixInteractive);
  const setCameraOwnership = useExperienceStore((s) => s.setCameraOwnership);
  const focusSection = useExperienceStore((s) => s.focusSection);
  const enterStandExplore = useExperienceStore((s) => s.enterStandExplore);
  const setPreviewSeat = useExperienceStore((s) => s.setPreviewSeat);
  const setInspectedSeat = useExperienceStore((s) => s.setInspectedSeat);
  const set2DMatrixFallbackOpen = useExperienceStore(
    (s) => s.set2DMatrixFallbackOpen
  );
  const resetExperienceState = useExperienceStore(
    (s) => s.resetExperienceState
  );

  useEffect(() => {
    selectEventAndShow(event.id, show.id, event);
    setLiveEventData(event);

    let cancelled = false;
    fetchLiveShowVenueState(show.id).then((live) => {
      if (!cancelled && live) {
        setLiveVenueData(live.show, live.venue, live.unavailableSeatIds);
      }
    });

    const refreshUnavailable = () => {
      if (document.visibilityState === "hidden") return;
      fetchUnavailableSeatIds(show.id).then((seatIds) => {
        if (!cancelled && seatIds) {
          setLiveUnavailableSeatIds(seatIds);
        }
      });
    };

    const pollTimer = window.setInterval(refreshUnavailable, 12000);
    window.addEventListener("focus", refreshUnavailable);
    document.addEventListener("visibilitychange", refreshUnavailable);

    const prevBodyBg = document.body.style.backgroundColor;
    const prevOverscroll = document.documentElement.style.overscrollBehaviorY;
    document.body.style.backgroundColor = "#080A0F";
    document.documentElement.style.overscrollBehaviorY = "none";

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileQuery = window.matchMedia("(max-width: 767px)");
    setPrefersReducedMotion(motionQuery.matches);
    setGraphicsQuality(mobileQuery.matches ? "MEDIUM" : "HIGH");

    return () => {
      cancelled = true;
      window.clearInterval(pollTimer);
      window.removeEventListener("focus", refreshUnavailable);
      document.removeEventListener("visibilitychange", refreshUnavailable);
      document.body.style.backgroundColor = prevBodyBg;
      document.documentElement.style.overscrollBehaviorY = prevOverscroll;
      resetExperienceState();
    };
  }, [
    event,
    resetExperienceState,
    selectEventAndShow,
    setLiveEventData,
    setLiveUnavailableSeatIds,
    setLiveVenueData,
    setGraphicsQuality,
    setPrefersReducedMotion,
    show.id,
  ]);

  const effectiveShow = liveShow?.id === show.id ? liveShow : show;
  const effectiveVenue =
    liveVenue?.id === effectiveShow.venueConfigId ? liveVenue : venue;
  const orderedCategories = useMemo(
    () => resolveShowTicketCategories(effectiveShow.ticketCategories),
    [effectiveShow.ticketCategories]
  );

  const canonical = useMemo(
    () =>
      generateCanonicalSeats(
        effectiveVenue,
        effectiveShow,
        liveUnavailableSeatIds
      ),
    [effectiveVenue, effectiveShow, liveUnavailableSeatIds]
  );

  const handleLenisReady = useCallback((lenis: Lenis | null) => {
    lenisRef.current = lenis;
  }, []);

  const scrollToProgress = useCallback(
    (progress: number, immediate = false) => {
      const el = trackRef.current;
      if (!el) return;
      const maxScroll = Math.max(0, el.offsetHeight - window.innerHeight);
      const targetY = el.offsetTop + maxScroll * progress;

      if (progress < 0.9) {
        enterStandExplore(null);
        setPreviewSeat(null);
        setInspectedSeat(null);
        focusSection(null);
        setSectionFilter(null);
        setMatrixInteractive(false);
        if (progress <= 0.03) {
          scrollTimelineState.progress = 0;
          scrollTimelineState.outerOpacity = 1;
          scrollTimelineState.crowdOpacity = 1;
          scrollTimelineState.matrixMix = 0;
          scrollTimelineState.stageDim = 0;
          scrollTimelineState.isSeatPreviewActive = false;
          setCameraOwnership("STADIUM_OVERVIEW");
          setExperienceState("VENUE_OVERVIEW");
        } else {
          setCameraOwnership("CINEMATIC_SCROLL");
        }
      }

      const lenis = lenisRef.current;
      if (lenis) {
        lenis.start();
        if (immediate || prefersReducedMotion) {
          lenis.scrollTo(targetY, { immediate: true });
        } else {
          lenis.scrollTo(targetY, { duration: 0.95 });
        }
      } else {
        window.scrollTo({ top: targetY, behavior: "auto" });
      }
    },
    [
      enterStandExplore,
      focusSection,
      prefersReducedMotion,
      setCameraOwnership,
      setExperienceState,
      setInspectedSeat,
      setMatrixInteractive,
      setPreviewSeat,
      setSectionFilter,
    ]
  );

  const handleSkipToSeats = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.offsetHeight - window.innerHeight);
    const targetY = el.offsetTop + maxScroll;

    scrollTimelineState.progress = 1;
    scrollTimelineState.outerOpacity = 0;
    scrollTimelineState.crowdOpacity = 0;
    scrollTimelineState.matrixMix = 1;
    scrollTimelineState.stageDim = 1;
    scrollTimelineState.isSeatPreviewActive = false;

    const lenis = lenisRef.current;
    if (lenis) {
      lenis.start();
      lenis.scrollTo(targetY, { immediate: true });
    } else {
      window.scrollTo({ top: targetY, behavior: "auto" });
    }

    enterStandExplore(null);
    setPreviewSeat(null);
    setMatrixInteractive(true);
    setCameraOwnership("MATRIX_OVERVIEW");
    setExperienceState("MATRIX_READY");
  }, [
    enterStandExplore,
    setCameraOwnership,
    setExperienceState,
    setMatrixInteractive,
    setPreviewSeat,
  ]);

  const handleSelectStandSeats = useCallback(
    (sectionId: string) => {
      handleSkipToSeats();
      focusSection(sectionId);
      setSectionFilter(sectionId);
    },
    [focusSection, handleSkipToSeats, setSectionFilter]
  );

  const handleBackToVenue = useCallback(() => {
    scrollToProgress(0, true);
  }, [scrollToProgress]);

  const handleSeatViewShortcut = useCallback(() => {
    const state = useExperienceStore.getState();
    const bookingState = useBookingStore.getState();
    const targetSecId =
      state.standExploreSectionId ?? state.focusedSectionId ?? "SEC-104";
    const candidateId =
      bookingState.selectedSeatIds[0] ??
      state.inspectedSeatId ??
      canonical.seats.find(
        (s) => s.sectionId === targetSecId && s.availability === "AVAILABLE"
      )?.id ??
      canonical.seats[0]?.id;

    if (!candidateId) return;
    enterStandExplore(null);
    setPreviewSeat(candidateId);
  }, [canonical.seats, enterStandExplore, setPreviewSeat]);

  return (
    <div className="min-h-screen bg-[#080A0F] text-[#F5F4EF]">
      {!fallbackMode && (
        <MasterScrollTimeline
          trackRef={trackRef}
          venue={effectiveVenue}
          onLenisReady={handleLenisReady}
        />
      )}

      {/* Fixed Full-Viewport 3D WebGL Stage (immune to sticky-overflow issues) */}
      {!fallbackMode && (
        <div className="fixed inset-0 z-0 h-[100dvh] w-screen overflow-hidden">
          <VenueCanvas
            venue={effectiveVenue}
            theme={event.theme}
            seats={canonical.seats}
            sections={canonical.sections}
            categories={orderedCategories}
            onFallbackRequested={() => {
              setFallbackMode(true);
              setExperienceState("MATRIX_READY");
              setMatrixInteractive(true);
              set2DMatrixFallbackOpen(true);
            }}
          />

          {!isVenueReady && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#15171D]">
              <div className="space-y-2 text-center">
                <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-[#E85336] border-t-transparent" />
                <p className="text-[13px] text-[#B5B7BF]">
                  Preparing {effectiveVenue.name}...
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <VenueExperienceHeader
        event={event}
        show={effectiveShow}
        venueName={effectiveVenue.name}
        onExploreClick={handleBackToVenue}
        onSkipToSeats={handleSkipToSeats}
        onSeatViewClick={handleSeatViewShortcut}
      />

      {/* Scroll Track Spacer driving GSAP ScrollTrigger */}
      {!fallbackMode && (
        <div
          ref={trackRef}
          aria-hidden="true"
          className="pointer-events-none relative z-10 h-[280dvh] w-full md:h-[400dvh]"
        />
      )}

      {/* Synchronized 2D Matrix Fallback / Optional Accessibility View */}
      {(fallbackMode || is2DMatrixFallbackOpen) && (
        <AccessibleSeatMatrix2D
          venue={effectiveVenue}
          seats={canonical.seats}
          sections={canonical.sections}
          categories={orderedCategories}
          isHardFallback={fallbackMode}
          onClose={() => set2DMatrixFallbackOpen(false)}
        />
      )}

      <VenueExplorationOverlay
        sections={canonical.sections}
        seats={canonical.seats}
        categories={orderedCategories}
        onSkipToSeats={handleSkipToSeats}
        onSelectStandSeats={handleSelectStandSeats}
        onResetOverview={handleBackToVenue}
      />
      <SeatTooltip
        seatMap={canonical.seatMap}
        sectionMap={canonical.sectionMap}
        categories={orderedCategories}
      />
      <SeatMatrix
        event={event}
        show={{ ...effectiveShow, ticketCategories: orderedCategories }}
        seats={canonical.seats}
        seatMap={canonical.seatMap}
        sections={canonical.sections}
        onBackToVenue={handleBackToVenue}
      />
      <AccessibleSeatList
        seats={canonical.seats}
        sections={canonical.sections}
      />
    </div>
  );
}
