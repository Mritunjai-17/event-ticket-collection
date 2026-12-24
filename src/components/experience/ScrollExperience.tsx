"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type Lenis from "lenis";
import { ArrowLeft } from "lucide-react";
import { AccessibleSeatList } from "@/components/seating/AccessibleSeatList";
import { AccessibleSeatMatrix2D } from "@/components/seating/AccessibleSeatMatrix2D";
import { SeatMatrix } from "@/components/seating/SeatMatrix";
import { SeatTooltip } from "@/components/seating/SeatTooltip";
import { useBookingStore } from "@/store/bookingStore";
import { useExperienceStore } from "@/store/experienceStore";
import type { EventItem } from "@/types/event";
import type { ShowItem } from "@/types/show";
import type { VenueConfiguration } from "@/types/venue";
import { generateCanonicalSeats } from "@/utils/generateSeats";
import { scrollTimelineState } from "@/utils/scrollTimelineState";
import { MasterScrollTimeline } from "./MasterScrollTimeline";
import { SeatMatrixTransition } from "./SeatMatrixTransition";
import { StadiumReveal } from "./StadiumReveal";

const VenueCanvas = dynamic(
  () => import("@/components/venue/VenueCanvas").then((m) => m.VenueCanvas),
  { ssr: false }
);

interface ScrollExperienceProps {
  event: EventItem;
  show: ShowItem;
  venue: VenueConfiguration;
}

const PHASE_STEPS = [
  { id: "VENUE_OVERVIEW", label: "Venue", progress: 0 },
  { id: "VENUE_APPROACH", label: "Approach", progress: 0.25 },
  { id: "ARCHITECTURAL_CUTAWAY", label: "Cutaway", progress: 0.48 },
  { id: "MATRIX_REVEAL", label: "Matrix", progress: 0.72 },
  { id: "MATRIX_READY", label: "Select seats", progress: 1 },
] as const;

export function ScrollExperience({
  event,
  show,
  venue,
}: ScrollExperienceProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  const selectEventAndShow = useBookingStore((s) => s.selectEventAndShow);
  const setSectionFilter = useBookingStore((s) => s.setSectionFilter);

  const experienceState = useExperienceStore((s) => s.experienceState);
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
  const set2DMatrixFallbackOpen = useExperienceStore(
    (s) => s.set2DMatrixFallbackOpen
  );
  const resetExperienceState = useExperienceStore(
    (s) => s.resetExperienceState
  );

  useEffect(() => {
    selectEventAndShow(event.id, show.id);

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileQuery = window.matchMedia("(max-width: 767px)");
    setPrefersReducedMotion(motionQuery.matches);
    setGraphicsQuality(mobileQuery.matches ? "MEDIUM" : "HIGH");

    return () => {
      resetExperienceState();
    };
  }, [
    event.id,
    resetExperienceState,
    selectEventAndShow,
    setGraphicsQuality,
    setPrefersReducedMotion,
    show.id,
  ]);

  const canonical = useMemo(
    () => generateCanonicalSeats(venue, show),
    [venue, show]
  );

  const handleLenisReady = useCallback((lenis: Lenis | null) => {
    lenisRef.current = lenis;
  }, []);

  const scrollToProgress = useCallback(
    (progress: number) => {
      const el = trackRef.current;
      if (!el) return;
      const maxScroll = Math.max(0, el.offsetHeight - window.innerHeight);
      const targetY = el.offsetTop + maxScroll * progress;

      if (progress < 0.85) {
        focusSection(null);
        setSectionFilter(null);
        setMatrixInteractive(false);
        setCameraOwnership("SCROLL_CONTROLLED");
      }

      const lenis = lenisRef.current;
      if (lenis) {
        lenis.start();
        if (!prefersReducedMotion) {
          lenis.scrollTo(targetY, { duration: 0.95 });
        } else {
          window.scrollTo({ top: targetY, behavior: "auto" });
        }
      } else {
        window.scrollTo({ top: targetY, behavior: "auto" });
      }
    },
    [
      focusSection,
      prefersReducedMotion,
      setCameraOwnership,
      setMatrixInteractive,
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
    scrollTimelineState.matrixMix = 1;
    scrollTimelineState.stageDim = 1;

    const lenis = lenisRef.current;
    if (lenis) {
      lenis.start();
      lenis.scrollTo(targetY, { immediate: true });
    } else {
      window.scrollTo({ top: targetY, behavior: "auto" });
    }

    setMatrixInteractive(true);
    setCameraOwnership("USER_CONTROLLED");
    setExperienceState("MATRIX_READY");
  }, [setCameraOwnership, setExperienceState, setMatrixInteractive]);

  const handleBackToVenue = useCallback(() => {
    scrollToProgress(0);
  }, [scrollToProgress]);

  const currentStepIdx = PHASE_STEPS.findIndex((p) => {
    if (
      experienceState === "SECTION_FOCUS" ||
      experienceState === "SEAT_SELECTION" ||
      experienceState === "BOOKING_REVIEW"
    ) {
      return p.id === "MATRIX_READY";
    }
    return p.id === experienceState;
  });

  return (
    <div className="min-h-screen bg-[#15171D] text-[#F5F4EF]">
      {!fallbackMode && (
        <MasterScrollTimeline
          trackRef={trackRef}
          venue={venue}
          onLenisReady={handleLenisReady}
        />
      )}

      {/* Fixed Full-Viewport 3D WebGL Stage (immune to sticky-overflow issues) */}
      {!fallbackMode && (
        <div className="fixed inset-0 z-0 h-[100dvh] w-screen overflow-hidden">
          <VenueCanvas
            venue={venue}
            theme={event.theme}
            seats={canonical.seats}
            sections={canonical.sections}
            categories={show.ticketCategories}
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
                  Preparing {venue.name}...
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Minimal Fixed Venue Header */}
      <header className="fixed inset-x-0 top-0 z-30 border-b border-white/10 bg-[#15171D]/92 py-3">
        <div className="site-container flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href={`/events/${event.slug}`}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#B5B7BF] transition-colors hover:text-[#F5F4EF]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back</span>
            </Link>

            <span className="h-4 w-px bg-white/15" />

            <div>
              <h1 className="font-display text-[15px] font-bold text-[#F5F4EF]">
                {event.title}
              </h1>
              <p className="text-[12px] text-[#B5B7BF]">
                {show.dayLabel} &middot; {show.startTime} &middot; {venue.name}
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-3 text-[13px] md:flex">
            {PHASE_STEPS.map((step, idx) => {
              const active = idx === currentStepIdx;
              const passed = idx < currentStepIdx;
              return (
                <div key={step.id} className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => scrollToProgress(step.progress)}
                    className={`font-medium transition-colors ${
                      active
                        ? "text-[#E85336]"
                        : passed
                          ? "text-[#F5F4EF] hover:text-[#E85336]"
                          : "text-[#B5B7BF]/55 hover:text-[#B5B7BF]"
                    }`}
                  >
                    {step.label}
                  </button>
                  {idx < PHASE_STEPS.length - 1 && (
                    <span className="h-px w-4 bg-white/15" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </header>

      {/* Scroll Track Spacer driving GSAP ScrollTrigger */}
      {!fallbackMode && (
        <div
          ref={trackRef}
          aria-hidden="true"
          className="pointer-events-none relative z-10 h-[250dvh] w-full md:h-[360dvh]"
        />
      )}

      {/* Synchronized 2D Matrix Fallback / Optional Accessibility View */}
      {(fallbackMode || is2DMatrixFallbackOpen) && (
        <AccessibleSeatMatrix2D
          venue={venue}
          seats={canonical.seats}
          sections={canonical.sections}
          categories={show.ticketCategories}
          isHardFallback={fallbackMode}
          onClose={() => set2DMatrixFallbackOpen(false)}
        />
      )}

      <StadiumReveal
        venueName={venue.name}
        onSkipToSeats={handleSkipToSeats}
      />
      <SeatMatrixTransition onSkipToSeats={handleSkipToSeats} />
      <SeatTooltip
        seatMap={canonical.seatMap}
        sectionMap={canonical.sectionMap}
        categories={show.ticketCategories}
      />
      <SeatMatrix
        event={event}
        show={show}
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
