"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, X, ZoomIn, ZoomOut } from "lucide-react";
import {
  DEFAULT_TICKET_CATEGORIES,
  PLATFORM_TOKENS,
  formatINR,
} from "@/data/ticketCategories";
import { useBookingStore } from "@/store/bookingStore";
import type { GeneratedSectionSummary, SeatData } from "@/types/seat";
import type { ShowTicketCategory } from "@/types/show";
import type { VenueConfiguration } from "@/types/venue";

interface AccessibleSeatMatrix2DProps {
  venue: VenueConfiguration;
  seats: SeatData[];
  sections: GeneratedSectionSummary[];
  categories: ShowTicketCategory[];
  isHardFallback: boolean;
  onClose: () => void;
}

/**
 * Synchronized SVG 2D seating matrix derived directly from canonical 3D seat
 * world coordinates, preserving exact stadium orientation, stage/field position,
 * seat IDs, pricing, and multi-seat selection.
 */
export function AccessibleSeatMatrix2D({
  venue,
  seats,
  sections,
  categories,
  isHardFallback,
  onClose,
}: AccessibleSeatMatrix2DProps) {
  const [zoomedSectionId, setZoomedSectionId] = useState<string | null>(null);
  const [hoveredSeat, setHoveredSeat] = useState<SeatData | null>(null);

  const selectedSeatIds = useBookingStore((s) => s.selectedSeatIds);
  const categoryFilter = useBookingStore((s) => s.categoryFilter);
  const maxPriceFilter = useBookingStore((s) => s.maxPriceFilter);
  const toggleSeatSelection = useBookingStore((s) => s.toggleSeatSelection);

  const categoryColorMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.color])),
    [categories]
  );

  const viewBox = useMemo(() => {
    if (!zoomedSectionId) {
      const rx = venue.dimensions.outerRadiusX + 4;
      const rz = venue.dimensions.outerRadiusZ + 4;
      return `${-rx} ${-rz} ${rx * 2} ${rz * 2}`;
    }

    const secSeats = seats.filter((s) => s.sectionId === zoomedSectionId);
    if (secSeats.length === 0) return "-75 -85 150 170";

    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const s of secSeats) {
      minX = Math.min(minX, s.worldPosition[0]);
      maxX = Math.max(maxX, s.worldPosition[0]);
      minZ = Math.min(minZ, s.worldPosition[2]);
      maxZ = Math.max(maxZ, s.worldPosition[2]);
    }
    const pad = 6;
    return `${minX - pad} ${minZ - pad} ${maxX - minX + pad * 2} ${maxZ - minZ + pad * 2}`;
  }, [seats, venue.dimensions.outerRadiusX, venue.dimensions.outerRadiusZ, zoomedSectionId]);

  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-center bg-[#15171D] px-4 pt-20 pb-24 lg:px-64">
      <div className="flex w-full max-w-4xl items-center justify-between border-b border-white/10 pb-3 text-[13px]">
        <div className="flex items-center gap-3">
          {zoomedSectionId ? (
            <button
              type="button"
              onClick={() => setZoomedSectionId(null)}
              className="inline-flex items-center gap-1.5 bg-[#20232B] px-3 py-1.5 font-medium text-[#F5F4EF] hover:text-[#E85336]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Full Map
            </button>
          ) : (
            <span className="font-semibold text-[#F5F4EF]">
              Synchronized 2D Seating Matrix ({venue.name})
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {hoveredSeat && (
            <span className="hidden text-[12px] text-[#B5B7BF] sm:inline">
              {hoveredSeat.sectionName} &middot; Row {hoveredSeat.rowLabel}-
              {hoveredSeat.seatNumber} &middot; {formatINR(hoveredSeat.price)}
            </span>
          )}
          {zoomedSectionId ? (
            <button
              type="button"
              onClick={() => setZoomedSectionId(null)}
              aria-label="Zoom out to full map"
              className="bg-[#20232B] p-1.5 text-[#F5F4EF]"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setZoomedSectionId(sections[0]?.id ?? null)}
              aria-label="Zoom into first section"
              className="bg-[#20232B] p-1.5 text-[#F5F4EF]"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          )}
          {!isHardFallback && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 bg-[#E85336] px-3 py-1.5 text-[12px] font-semibold text-white"
            >
              <X className="h-3.5 w-3.5" />
              3D View
            </button>
          )}
        </div>
      </div>

      <div className="relative mt-4 flex-1 w-full max-w-4xl overflow-hidden bg-[#15171D]">
        <svg
          viewBox={viewBox}
          className="h-full w-full select-none"
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Arena Floor Ellipse */}
          <ellipse
            cx={0}
            cy={0}
            rx={venue.dimensions.floorRadiusX + 1.5}
            ry={venue.dimensions.floorRadiusZ + 1.5}
            fill="#1f222b"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth={0.6}
          />

          {/* Stage or Playing Field Marker matching 3D orientation */}
          {venue.stageConfiguration.hasMainStage ? (
            <g>
              <rect
                x={-16}
                y={-35.5}
                width={32}
                height={13}
                fill="#2d313d"
                stroke={venue.lightingConfiguration.primaryColor}
                strokeWidth={0.5}
              />
              <text
                x={0}
                y={-28.5}
                textAnchor="middle"
                fill="#F5F4EF"
                fontSize={3.2}
                fontWeight="700"
              >
                STAGE
              </text>
              {venue.stageConfiguration.hasRunway && (
                <rect x={-1.7} y={-22.5} width={3.4} height={19} fill="#2d313d" />
              )}
            </g>
          ) : (
            <g>
              <rect
                x={-22}
                y={-34}
                width={44}
                height={68}
                fill="#143826"
                stroke="#D4E8DA"
                strokeWidth={0.5}
              />
              <circle
                cx={0}
                cy={0}
                r={7}
                fill="none"
                stroke="#D4E8DA"
                strokeWidth={0.4}
              />
              <line
                x1={-22}
                y1={0}
                x2={22}
                y2={0}
                stroke="#D4E8DA"
                strokeWidth={0.4}
              />
            </g>
          )}

          {/* Canonical Seats */}
          {seats.map((seat) => {
            const isSelected = selectedSet.has(seat.id);
            const isUnavailable = seat.availability !== "AVAILABLE";
            const filteredOut =
              (categoryFilter && seat.category !== categoryFilter) ||
              (maxPriceFilter !== null && seat.price > maxPriceFilter) ||
              (zoomedSectionId && seat.sectionId !== zoomedSectionId);

            const fill = isSelected
              ? PLATFORM_TOKENS.selectedSeat
              : isUnavailable
                ? PLATFORM_TOKENS.unavailableSeat
                : categoryColorMap.get(seat.category) ??
                  DEFAULT_TICKET_CATEGORIES[seat.category]?.color ??
                  "#3B82F6";

            return (
              <circle
                key={seat.id}
                cx={seat.worldPosition[0]}
                cy={seat.worldPosition[2]}
                r={zoomedSectionId ? 0.55 : 0.72}
                fill={fill}
                opacity={filteredOut && !isSelected ? 0.2 : 1}
                className={
                  isUnavailable ? "cursor-not-allowed" : "cursor-pointer"
                }
                onMouseEnter={() => setHoveredSeat(seat)}
                onMouseLeave={() => setHoveredSeat(null)}
                onClick={() => {
                  if (!zoomedSectionId) {
                    setZoomedSectionId(seat.sectionId);
                  } else {
                    toggleSeatSelection(seat);
                  }
                }}
              />
            );
          })}

          {/* Section Labels in Full Map */}
          {!zoomedSectionId &&
            sections.map((sec) => (
              <g
                key={sec.id}
                className="cursor-pointer"
                onClick={() => setZoomedSectionId(sec.id)}
              >
                <rect
                  x={sec.centerPosition[0] - 4.2}
                  y={sec.centerPosition[2] - 2.1}
                  width={8.4}
                  height={4.2}
                  rx={0.7}
                  fill="#15171D"
                  fillOpacity={0.88}
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth={0.35}
                />
                <text
                  x={sec.centerPosition[0]}
                  y={sec.centerPosition[2] + 0.9}
                  textAnchor="middle"
                  fill="#F5F4EF"
                  fontSize={2.4}
                  fontWeight="700"
                >
                  {sec.code}
                </text>
              </g>
            ))}
        </svg>
      </div>
    </div>
  );
}
