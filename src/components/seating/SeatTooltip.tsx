"use client";

import { useEffect, useRef } from "react";
import {
  DEFAULT_TICKET_CATEGORIES,
  PLATFORM_TOKENS,
  formatINR,
} from "@/data/ticketCategories";
import { useExperienceStore } from "@/store/experienceStore";
import type { GeneratedSectionSummary, SeatData } from "@/types/seat";
import type { ShowTicketCategory } from "@/types/show";

interface SeatTooltipProps {
  seatMap: Record<string, SeatData>;
  sectionMap: Record<string, GeneratedSectionSummary>;
  categories: ShowTicketCategory[];
}

export function SeatTooltip({
  seatMap,
  sectionMap,
  categories,
}: SeatTooltipProps) {
  const tooltipRef = useRef<HTMLDivElement>(null);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const hoveredSeatId = useExperienceStore((s) => s.hoveredSeatId);
  const hoveredSectionId = useExperienceStore((s) => s.hoveredSectionId);
  const isMatrixInteractive = useExperienceStore((s) => s.isMatrixInteractive);
  const previewSeatId = useExperienceStore((s) => s.previewSeatId);
  const standExploreSectionId = useExperienceStore(
    (s) => s.standExploreSectionId
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const x = Math.min(window.innerWidth - 248, e.clientX + 16);
      const y = Math.min(window.innerHeight - 124, e.clientY + 16);
      lastPointerRef.current = { x, y };
      const el = tooltipRef.current;
      if (!el) return;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  if (previewSeatId || standExploreSectionId) return null;

  const seat = hoveredSeatId ? seatMap[hoveredSeatId] : null;
  const section = hoveredSectionId ? sectionMap[hoveredSectionId] : null;

  if (!seat && !section) return null;

  const initialPos = lastPointerRef.current
    ? `translate3d(${lastPointerRef.current.x}px, ${lastPointerRef.current.y}px, 0)`
    : "translate3d(-9999px, -9999px, 0)";

  const catInfo = seat
    ? categories.find((c) => c.id === seat.category)
    : section
      ? categories.find((c) => c.id === section.category)
      : undefined;
  const fallbackCat = seat
    ? DEFAULT_TICKET_CATEGORIES[seat.category]
    : section
      ? DEFAULT_TICKET_CATEGORIES[section.category]
      : undefined;
  const catLabel =
    catInfo?.label ??
    fallbackCat?.label ??
    (seat?.category ?? section?.category ?? "");
  const catColor = catInfo?.color ?? fallbackCat?.color ?? "#E85336";

  return (
    <div
      ref={tooltipRef}
      className="pointer-events-none fixed top-0 left-0 z-40 hidden w-60 rounded-[6px] border border-white/[0.1] bg-[#111216]/94 px-3.5 py-3 text-[13px] backdrop-blur-md md:block"
      style={{ transform: initialPos }}
    >
      {seat ? (
        <>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#F5F4EF]">
              {seat.sectionName}
            </span>
            <span className="font-semibold text-[#F5F4EF]">
              {formatINR(seat.price)}
            </span>
          </div>
          <p className="mt-0.5 text-[12px] text-[#B5B7BF]">
            Row {seat.rowLabel} &middot; Seat {seat.seatNumber}
          </p>
          <p className="text-[12px] text-[#B5B7BF]">{catLabel}</p>
          <p
            className="mt-1 text-[12px] font-medium"
            style={{
              color:
                seat.availability === "AVAILABLE"
                  ? PLATFORM_TOKENS.primaryAccent
                  : "#B5B7BF",
            }}
          >
            {seat.availability === "AVAILABLE"
              ? "Available — click to select"
              : "Unavailable"}
          </p>
        </>
      ) : section ? (
        <>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: catColor }}
              />
              <span className="font-semibold text-[#F5F5F5]">
                {section.name}
              </span>
            </div>
            <span className="font-semibold text-[#F5F5F5]">
              {formatINR(section.price)}
            </span>
          </div>
          <p className="mt-1 text-[12px] text-[#A1A1AA]">
            {section.tier.charAt(0) + section.tier.slice(1).toLowerCase()} bowl &middot; {catLabel}
          </p>
          <p className="mt-1.5 text-[12px] font-medium text-[#E85336]">
            {section.availableCount} open &middot;{" "}
            {isMatrixInteractive
              ? "Click to zoom in"
              : "Click stand to step inside"}
          </p>
        </>
      ) : null}
    </div>
  );
}
