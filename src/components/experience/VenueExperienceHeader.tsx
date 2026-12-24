"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { useBookingStore } from "@/store/bookingStore";
import { useExperienceStore } from "@/store/experienceStore";
import type { EventItem } from "@/types/event";
import type { ShowItem } from "@/types/show";
import { scrollTimelineState } from "@/utils/scrollTimelineState";

interface VenueExperienceHeaderProps {
  event: EventItem;
  show: ShowItem;
  venueName: string;
  onExploreClick: () => void;
  onSkipToSeats: () => void;
  onSeatViewClick: () => void;
}

const STAGES = [
  { id: "explore", label: "Explore" },
  { id: "select", label: "Select seats" },
  { id: "review", label: "Review" },
] as const;

export function VenueExperienceHeader({
  event,
  show,
  venueName,
  onExploreClick,
  onSkipToSeats,
  onSeatViewClick,
}: VenueExperienceHeaderProps) {
  const progressBarRef = useRef<HTMLDivElement>(null);
  const experienceState = useExperienceStore((s) => s.experienceState);
  const isMatrixInteractive = useExperienceStore((s) => s.isMatrixInteractive);
  const previewSeatId = useExperienceStore((s) => s.previewSeatId);
  const standExploreSectionId = useExperienceStore(
    (s) => s.standExploreSectionId
  );
  const selectedSeatIds = useBookingStore((s) => s.selectedSeatIds);

  const activeMode: "stadium" | "matrix" | "seat" =
    previewSeatId || standExploreSectionId
      ? "seat"
      : isMatrixInteractive
        ? "matrix"
        : "stadium";

  const activeStage: "explore" | "select" | "review" =
    experienceState === "CHECKOUT"
      ? "review"
      : isMatrixInteractive ||
          experienceState === "MATRIX_READY" ||
          experienceState === "SECTION_FOCUS" ||
          experienceState === "SEAT_PREVIEW"
        ? "select"
        : "explore";

  useEffect(() => {
    let rafId = 0;
    const syncBar = () => {
      if (progressBarRef.current) {
        const raw = isMatrixInteractive
          ? 1
          : Math.min(1, Math.max(0, scrollTimelineState.progress / 0.9));
        progressBarRef.current.style.transform = `scaleX(${raw})`;
      }
      rafId = window.requestAnimationFrame(syncBar);
    };
    rafId = window.requestAnimationFrame(syncBar);
    return () => window.cancelAnimationFrame(rafId);
  }, [isMatrixInteractive]);

  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-white/[0.08] bg-[#111216]/88 backdrop-blur-md">
      <div className="mx-auto flex h-[64px] w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        {/* Left Region: Event Identity */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <Link
            href={`/events/${event.slug}`}
            aria-label={`Back to ${event.title}`}
            className="group inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] text-[#A1A1AA] transition-colors duration-200 hover:bg-white/[0.06] hover:text-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85336]"
          >
            <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
          </Link>

          <div className="min-w-0">
            <h1 className="truncate font-display text-[15px] leading-tight font-medium tracking-tight text-[#F5F5F5] sm:text-[17px]">
              {event.title}
            </h1>
            <p className="mt-0.5 truncate text-[12px] text-[#A1A1AA] sm:text-[12.5px]">
              {show.dayLabel} &middot; {show.startTime} &middot; {venueName}
            </p>
          </div>
        </div>

        {/* Center Region: Compact Segmented Mode Switcher (Stadium | Seat Map | Seat View) */}
        <div
          role="group"
          aria-label="Stadium view mode"
          className="hidden items-center rounded-[6px] border border-white/[0.08] bg-[#191B20]/90 p-0.5 text-[12.5px] md:flex"
        >
          {(
            [
              { id: "stadium", label: "Stadium", onClick: onExploreClick },
              { id: "matrix", label: "Seat Map", onClick: onSkipToSeats },
              { id: "seat", label: "Seat View", onClick: onSeatViewClick },
            ] as const
          ).map((mode) => {
            const active = activeMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={mode.onClick}
                aria-pressed={active}
                className={`h-8 rounded-[4px] px-3.5 font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85336] ${
                  active
                    ? "bg-[#E85336] text-white"
                    : "text-[#A1A1AA] hover:text-[#F5F5F5]"
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        {/* Right Region: Customer-Facing Booking Progress */}
        <nav
          aria-label="Booking progress"
          className="flex shrink-0 items-center gap-3 text-[12.5px] sm:gap-5 sm:text-[13px]"
        >
          {STAGES.map((stage, idx) => {
            const isActive = stage.id === activeStage;
            const isCompleted =
              (stage.id === "explore" && activeStage !== "explore") ||
              (stage.id === "select" && activeStage === "review");

            return (
              <div key={stage.id} className="flex items-center gap-3 sm:gap-5">
                {stage.id === "review" ? (
                  selectedSeatIds.length > 0 ? (
                    <Link
                      href="/checkout"
                      className={`relative py-1 font-medium transition-colors duration-200 ${
                        isActive
                          ? "text-[#F5F5F5]"
                          : "text-[#A1A1AA] hover:text-[#F5F5F5]"
                      }`}
                    >
                      {stage.label}
                    </Link>
                  ) : (
                    <span className="py-1 font-medium text-[#777A84]">
                      {stage.label}
                    </span>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={
                      stage.id === "explore" ? onExploreClick : onSkipToSeats
                    }
                    aria-current={isActive ? "step" : undefined}
                    className={`relative py-1 font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85336] ${
                      isActive
                        ? "text-[#F5F5F5]"
                        : isCompleted
                          ? "text-[#A1A1AA] hover:text-[#F5F5F5]"
                          : "text-[#777A84] hover:text-[#A1A1AA]"
                    }`}
                  >
                    {stage.label}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute right-0 -bottom-0.5 left-0 h-[1.5px] bg-[#E85336]"
                      />
                    )}
                  </button>
                )}

                {idx < STAGES.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="hidden h-[1px] w-3 bg-white/15 sm:inline-block"
                  />
                )}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Mobile Segmented Mode Bar (< md) */}
      <div
        role="group"
        aria-label="Mobile stadium view mode"
        className="grid grid-cols-3 border-t border-white/[0.06] bg-[#111216]/95 text-[12px] md:hidden"
      >
        {(
          [
            { id: "stadium", label: "Stadium", onClick: onExploreClick },
            { id: "matrix", label: "Seat Map", onClick: onSkipToSeats },
            { id: "seat", label: "Seat View", onClick: onSeatViewClick },
          ] as const
        ).map((mode) => {
          const active = activeMode === mode.id;
          return (
            <button
              key={`mob-${mode.id}`}
              type="button"
              onClick={mode.onClick}
              aria-pressed={active}
              className={`h-9 font-medium transition-colors ${
                active
                  ? "border-b-2 border-[#E85336] text-[#F5F5F5]"
                  : "text-[#A1A1AA]"
              }`}
            >
              {mode.label}
            </button>
          );
        })}
      </div>

      {/* Minimal 1.5px Venue Exploration Progress Track */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 left-0 h-[1.5px] bg-transparent"
      >
        <div
          ref={progressBarRef}
          className="h-full origin-left bg-[#E85336] transition-transform duration-150 ease-out"
          style={{ transform: "scaleX(0)" }}
        />
      </div>
    </header>
  );
}
