"use client";

import { useEffect, useRef } from "react";
import { PLATFORM_TOKENS, formatINR } from "@/data/ticketCategories";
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
  const hoveredSeatId = useExperienceStore((s) => s.hoveredSeatId);
  const hoveredSectionId = useExperienceStore((s) => s.hoveredSectionId);
  const isMatrixInteractive = useExperienceStore((s) => s.isMatrixInteractive);
  const previewSeatId = useExperienceStore((s) => s.previewSeatId);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = tooltipRef.current;
      if (!el) return;
      const x = Math.min(window.innerWidth - 228, e.clientX + 14);
      const y = Math.min(window.innerHeight - 112, e.clientY + 14);
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  if (!isMatrixInteractive || previewSeatId) return null;

  const seat = hoveredSeatId ? seatMap[hoveredSeatId] : null;
  const section = hoveredSectionId ? sectionMap[hoveredSectionId] : null;

  if (!seat && !section) return null;

  const catLabel = seat
    ? categories.find((c) => c.id === seat.category)?.label ?? seat.category
    : section
      ? categories.find((c) => c.id === section.category)?.label ??
        section.category
      : "";

  return (
    <div
      ref={tooltipRef}
      className="pointer-events-none fixed top-0 left-0 z-40 hidden w-56 bg-[#20232B] px-3.5 py-2.5 text-[13px] shadow-2xl md:block"
      style={{ transform: "translate3d(-9999px, -9999px, 0)" }}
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
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#F5F4EF]">
              {section.name}
            </span>
            <span className="font-semibold text-[#F5F4EF]">
              {formatINR(section.price)}
            </span>
          </div>
          <p className="mt-0.5 text-[12px] text-[#B5B7BF]">{catLabel} tier</p>
          <p className="mt-1 text-[12px] font-medium text-[#E85336]">
            {section.availableCount} available &middot; Click to zoom in
          </p>
        </>
      ) : null}
    </div>
  );
}
