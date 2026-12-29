"use client";

import { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowLeft, ArrowRight, Compass, Eye } from "lucide-react";
import { formatINR } from "@/data/ticketCategories";
import { useExperienceStore } from "@/store/experienceStore";
import type { GeneratedSectionSummary, SeatData } from "@/types/seat";
import type { ShowTicketCategory } from "@/types/show";
import { scrollTimelineState } from "@/utils/scrollTimelineState";

interface VenueExplorationOverlayProps {
  sections: GeneratedSectionSummary[];
  seats: SeatData[];
  categories: ShowTicketCategory[];
  onSkipToSeats: () => void;
  onSelectStandSeats: (sectionId: string) => void;
  onResetOverview: () => void;
}

export function VenueExplorationOverlay({
  sections,
  seats,
  categories,
  onSkipToSeats,
  onSelectStandSeats,
  onResetOverview,
}: VenueExplorationOverlayProps) {
  const compassNeedleRef = useRef<HTMLDivElement>(null);

  const experienceState = useExperienceStore((s) => s.experienceState);
  const isMatrixInteractive = useExperienceStore((s) => s.isMatrixInteractive);
  const previewSeatId = useExperienceStore((s) => s.previewSeatId);
  const standExploreSectionId = useExperienceStore(
    (s) => s.standExploreSectionId
  );
  const enterStandExplore = useExperienceStore((s) => s.enterStandExplore);
  const setPreviewSeat = useExperienceStore((s) => s.setPreviewSeat);
  const triggerResetLook = useExperienceStore((s) => s.triggerResetLook);
  const prefersReducedMotion = useExperienceStore(
    (s) => s.prefersReducedMotion
  );

  const activeStand = useMemo(
    () => sections.find((s) => s.id === standExploreSectionId) ?? null,
    [sections, standExploreSectionId]
  );

  const activeCategory = useMemo(
    () =>
      activeStand
        ? categories.find((c) => c.id === activeStand.category)
        : undefined,
    [activeStand, categories]
  );

  const firstAvailableStandSeat = useMemo(() => {
    if (!activeStand) return null;
    const inSec = seats.filter((s) => s.sectionId === activeStand.id);
    return (
      inSec.find((s) => s.availability === "AVAILABLE") ??
      inSec[Math.floor(inSec.length * 0.45)] ??
      null
    );
  }, [activeStand, seats]);

  const showExploration = !isMatrixInteractive && !previewSeatId;
  const showScrollInvite =
    showExploration &&
    !standExploreSectionId &&
    (experienceState === "VENUE_OVERVIEW" ||
      experienceState === "VENUE_APPROACH" ||
      experienceState === "ENTER_STADIUM");

  const inviteLine =
    experienceState === "VENUE_OVERVIEW"
      ? "Drag to orbit · Hover stands or scroll"
      : experienceState === "VENUE_APPROACH"
        ? "Hover stands or continue scrolling"
        : "Entering arena interior";

  useEffect(() => {
    if (!showExploration) return;
    let rafId = 0;

    const updateCompass = () => {
      if (compassNeedleRef.current) {
        const [px, , pz] = scrollTimelineState.cameraPos;
        const [tx, , tz] = scrollTimelineState.cameraTarget;
        const yawRad = Math.atan2(tx - px, tz - pz);
        const deg = (yawRad * 180) / Math.PI;
        compassNeedleRef.current.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      }
      rafId = window.requestAnimationFrame(updateCompass);
    };

    rafId = window.requestAnimationFrame(updateCompass);
    return () => window.cancelAnimationFrame(rafId);
  }, [showExploration]);

  return (
    <>
      {/* Stand Interior Contextual Detail Card (Video-style stand view details) */}
      <AnimatePresence>
        {showExploration && activeStand && (
          <motion.aside
            key={activeStand.id}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 18 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="pointer-events-auto fixed right-4 bottom-5 z-30 w-[calc(100vw-2rem)] max-w-sm rounded-[6px] border border-white/[0.1] bg-[#111216]/92 p-5 text-[#F5F5F5] backdrop-blur-md sm:top-24 sm:right-6 sm:bottom-auto lg:right-10"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-medium tracking-[0.16em] text-[#A1A1AA] uppercase">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: activeCategory?.color ?? "#E85336" }}
                  />
                  <span>
                    {activeStand.tier.charAt(0) +
                      activeStand.tier.slice(1).toLowerCase()}{" "}
                    &middot; {activeCategory?.label ?? activeStand.category}
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-[26px] leading-none font-bold tracking-tight text-[#F5F5F5]">
                  {activeStand.code}
                </h2>
                <p className="mt-1 text-[13px] text-[#A1A1AA]">
                  {activeStand.name} &middot; Drag to look around
                </p>
              </div>

              <div className="text-right">
                <p className="font-display text-[20px] font-bold text-[#F5F5F5]">
                  {formatINR(activeStand.price)}
                </p>
                <p className="text-[12px] text-[#A1A1AA]">per ticket</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-[12.5px]">
              <div className="rounded-[4px] bg-[#191B20] px-3 py-2.5">
                <p className="text-[#777A84]">Availability</p>
                <p className="mt-0.5 font-semibold text-[#F5F5F5]">
                  {activeStand.availableCount} / {activeStand.totalSeats} open
                </p>
              </div>
              <div className="rounded-[4px] bg-[#191B20] px-3 py-2.5">
                <p className="text-[#777A84]">View status</p>
                <p className="mt-0.5 font-semibold text-[#37E8C0]">
                  Inside Stand
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => onSelectStandSeats(activeStand.id)}
                className="group flex h-11 w-full items-center justify-center gap-2 rounded-[6px] bg-[#E85336] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#d3462b]"
              >
                <span>Select Seats in {activeStand.code}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>

              <div className="grid grid-cols-2 gap-2">
                {firstAvailableStandSeat && (
                  <button
                    type="button"
                    onClick={() => {
                      enterStandExplore(null);
                      setPreviewSeat(firstAvailableStandSeat.id);
                    }}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[6px] border border-white/[0.1] bg-[#191B20] px-3 text-[12.5px] font-medium text-[#F5F5F5] transition-colors hover:border-white/25"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#E85336]" />
                    Seat preview
                  </button>
                )}
                <button
                  type="button"
                  onClick={triggerResetLook}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[6px] border border-white/[0.1] bg-[#191B20] px-3 text-[12.5px] font-medium text-[#A1A1AA] transition-colors hover:text-[#F5F5F5]"
                >
                  <Compass className="h-3.5 w-3.5" />
                  Center stage
                </button>
              </div>

              <button
                type="button"
                onClick={() => enterStandExplore(null)}
                className="flex h-9 w-full items-center justify-center gap-1.5 text-[12.5px] font-medium text-[#A1A1AA] transition-colors hover:text-[#F5F5F5]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to stadium overview
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Exploration Chrome (Compass + Scroll Invitation + Choose your seats) */}
      <AnimatePresence>
        {showExploration && !standExploreSectionId && (
          <motion.div
            key="exploration-chrome"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-20"
          >
            <div className="mx-auto flex w-full max-w-[1440px] items-end justify-between gap-4 px-4 pb-5 sm:px-6 sm:pb-7 lg:px-10 lg:pb-8">
              {/* Bottom-Left: Minimal Compass / Orientation Indicator */}
              <button
                type="button"
                onClick={onResetOverview}
                aria-label="Reset camera to stadium overview"
                title="Reset stadium overview"
                className="pointer-events-auto group hidden items-center gap-2.5 rounded-[6px] border border-white/[0.1] bg-[#111216]/75 px-3 py-2 text-[12px] text-[#A1A1AA] backdrop-blur-sm transition-colors duration-200 hover:border-white/25 hover:text-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85336] sm:inline-flex"
              >
                <div
                  ref={compassNeedleRef}
                  className="flex h-5 w-5 items-center justify-center transition-transform duration-100 ease-out"
                >
                  <Compass className="h-4 w-4 stroke-[1.6] text-[#F5F5F5] transition-colors group-hover:text-[#E85336]" />
                </div>
                <span className="font-medium tracking-wide">Stage axis</span>
              </button>

              {/* Bottom-Center: Transparent Minimal Scroll Invitation */}
              <AnimatePresence mode="wait">
                {showScrollInvite && (
                  <motion.div
                    key="scroll-invite"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.3 }}
                    className="pointer-events-none flex flex-col items-start gap-1 text-left sm:mx-auto sm:items-center sm:gap-1.5 sm:text-center"
                  >
                    <span className="text-[10px] font-medium tracking-[0.22em] text-[#A1A1AA] uppercase">
                      Discover your view
                    </span>
                    <div className="flex items-center gap-2 text-[13px] font-medium text-[#F5F5F5]">
                      <span className="sm:hidden">
                        {experienceState === "VENUE_OVERVIEW"
                          ? "Drag to orbit · Tap stands or scroll"
                          : inviteLine}
                      </span>
                      <span className="hidden sm:inline">{inviteLine}</span>
                      <motion.span
                        animate={
                          prefersReducedMotion ? undefined : { y: [0, 4, 0] }
                        }
                        transition={
                          prefersReducedMotion
                            ? undefined
                            : {
                                duration: 2.1,
                                repeat: Infinity,
                                ease: "easeInOut",
                              }
                        }
                        className="inline-flex text-[#E85336]"
                      >
                        <ArrowDown className="h-3.5 w-3.5 stroke-[1.8]" />
                      </motion.span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Bottom-Right: Refined Primary Skip Action */}
              <div className="pointer-events-auto flex shrink-0 flex-col items-end gap-1.5">
                <button
                  type="button"
                  onClick={onSkipToSeats}
                  className="group inline-flex h-11 items-center gap-2 rounded-[6px] bg-[#E85336] px-4 text-[13px] font-medium whitespace-nowrap text-white transition-colors duration-200 hover:bg-[#d3462b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-5 sm:text-[13.5px]"
                >
                  <span>Choose your seats</span>
                  <ArrowRight className="h-4 w-4 stroke-[1.8] transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
                <span className="hidden pr-0.5 text-[11.5px] text-[#A1A1AA] sm:inline">
                  Skip venue exploration
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
