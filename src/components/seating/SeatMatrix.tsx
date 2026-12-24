"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ChevronUp,
  Eye,
  Grid2x2,
  ListFilter,
  RotateCcw,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { formatINR } from "@/data/ticketCategories";
import { useBookingStore } from "@/store/bookingStore";
import { useExperienceStore } from "@/store/experienceStore";
import type { EventItem } from "@/types/event";
import type { GeneratedSectionSummary, SeatData } from "@/types/seat";
import type { ShowItem } from "@/types/show";
import { calculateBookingTotal } from "@/utils/calculateBookingTotal";
import { AdjacentSeatFinder } from "./AdjacentSeatFinder";
import { SeatFilters } from "./SeatFilters";
import { SeatLegend } from "./SeatLegend";
import { TicketQuantity } from "./TicketQuantity";

interface SeatMatrixProps {
  event: EventItem;
  show: ShowItem;
  seats: SeatData[];
  seatMap: Record<string, SeatData>;
  sections: GeneratedSectionSummary[];
  onBackToVenue: () => void;
}

export function SeatMatrix({
  event,
  show,
  seats,
  seatMap,
  sections,
  onBackToVenue,
}: SeatMatrixProps) {
  const router = useRouter();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const isMatrixInteractive = useExperienceStore((s) => s.isMatrixInteractive);
  const focusedSectionId = useExperienceStore((s) => s.focusedSectionId);
  const previewSeatId = useExperienceStore((s) => s.previewSeatId);
  const is2DMatrixFallbackOpen = useExperienceStore(
    (s) => s.is2DMatrixFallbackOpen
  );
  const focusSection = useExperienceStore((s) => s.focusSection);
  const setPreviewSeat = useExperienceStore((s) => s.setPreviewSeat);
  const setAccessibleListOpen = useExperienceStore(
    (s) => s.setAccessibleListOpen
  );
  const set2DMatrixFallbackOpen = useExperienceStore(
    (s) => s.set2DMatrixFallbackOpen
  );
  const triggerResetView = useExperienceStore((s) => s.triggerResetView);
  const triggerZoom = useExperienceStore((s) => s.triggerZoom);

  const ticketQuantity = useBookingStore((s) => s.ticketQuantity);
  const selectedSeatIds = useBookingStore((s) => s.selectedSeatIds);
  const selectionNotice = useBookingStore((s) => s.selectionNotice);
  const setSectionFilter = useBookingStore((s) => s.setSectionFilter);
  const toggleSeatSelection = useBookingStore((s) => s.toggleSeatSelection);
  const clearSelectedSeats = useBookingStore((s) => s.clearSelectedSeats);
  const clearNotice = useBookingStore((s) => s.clearNotice);

  const selectedSeats = useMemo(
    () =>
      selectedSeatIds
        .map((id) => seatMap[id])
        .filter((s): s is SeatData => Boolean(s)),
    [seatMap, selectedSeatIds]
  );

  const totalAvailable = useMemo(
    () => seats.filter((s) => s.availability === "AVAILABLE").length,
    [seats]
  );

  const focusedSection = useMemo(
    () => sections.find((s) => s.id === focusedSectionId) ?? null,
    [sections, focusedSectionId]
  );

  const totals = useMemo(
    () => calculateBookingTotal(selectedSeats, show.bookingFeePercent),
    [selectedSeats, show.bookingFeePercent]
  );

  const handleBackToFullMap = () => {
    focusSection(null);
    setSectionFilter(null);
  };

  if (previewSeatId) {
    const previewSeat = seatMap[previewSeatId];
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
        <div className="pointer-events-auto flex items-center gap-4 bg-[#20232B]/95 px-5 py-3 text-[13px] shadow-2xl">
          <div>
            <span className="font-semibold text-[#F5F4EF]">
              Approximate seat view
            </span>
            {previewSeat && (
              <p className="text-[12px] text-[#B5B7BF]">
                {previewSeat.sectionName} &middot; Row {previewSeat.rowLabel}{" "}
                Seat {previewSeat.seatNumber} &middot; Drag to look around
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setPreviewSeat(null)}
            className="inline-flex items-center gap-1.5 bg-[#E85336] px-4 py-2 text-[13px] font-semibold text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Seat Map
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Left Area: Restrained Filter Rail (Desktop) */}
      <AnimatePresence>
        {isMatrixInteractive && (
          <motion.aside
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-auto fixed top-20 left-4 z-20 hidden max-h-[calc(100dvh-6.5rem)] w-56 overflow-y-auto bg-[#20232B]/94 p-4 shadow-xl lg:left-6 lg:block xl:left-10 xl:w-60"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5 text-[13px]">
                <span className="font-semibold text-[#F5F4EF]">
                  {focusedSection ? focusedSection.name : "Seat map"}
                </span>
                <span className="text-[12px] text-[#B5B7BF]">
                  {totalAvailable.toLocaleString()} open
                </span>
              </div>

              {focusedSection && (
                <button
                  type="button"
                  onClick={handleBackToFullMap}
                  className="flex w-full items-center justify-center gap-1.5 bg-[#E85336]/15 px-3 py-2 text-[12px] font-semibold text-[#E85336] hover:bg-[#E85336]/25"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Full Map
                </button>
              )}

              <TicketQuantity maxQuantity={show.maxQuantity} />
              <AdjacentSeatFinder seats={seats} />
              <SeatLegend categories={show.ticketCategories} />
              <SeatFilters
                sections={sections}
                categories={show.ticketCategories}
              />

              <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => setAccessibleListOpen(true)}
                  className="flex items-center justify-center gap-1.5 bg-[#15171D] px-2.5 py-2 text-[12px] font-medium text-[#B5B7BF] hover:text-[#F5F4EF]"
                >
                  <ListFilter className="h-3.5 w-3.5 text-[#E85336]" />
                  Seat List
                </button>
                <button
                  type="button"
                  onClick={() =>
                    set2DMatrixFallbackOpen(!is2DMatrixFallbackOpen)
                  }
                  className="flex items-center justify-center gap-1.5 bg-[#15171D] px-2.5 py-2 text-[12px] font-medium text-[#B5B7BF] hover:text-[#F5F4EF]"
                >
                  <Grid2x2 className="h-3.5 w-3.5 text-[#E85336]" />
                  {is2DMatrixFallbackOpen ? "3D View" : "2D Map"}
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Center Matrix Instruction & Navigation Bar */}
      <AnimatePresence>
        {isMatrixInteractive && !is2DMatrixFallbackOpen && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="pointer-events-none fixed right-0 bottom-4 left-0 z-20 hidden justify-center px-4 lg:flex"
          >
            <div className="pointer-events-auto flex items-center gap-2.5 bg-[#20232B]/95 px-3.5 py-2 text-[12px] shadow-xl xl:gap-3 xl:px-4 xl:text-[13px]">
              <span className="font-semibold text-[#F5F4EF]">
                {focusedSection
                  ? `Selecting in ${focusedSection.name}`
                  : "Click any section to zoom in"}
              </span>
              <span className="h-3.5 w-px bg-white/15" />
              {focusedSection && (
                <>
                  <button
                    type="button"
                    onClick={handleBackToFullMap}
                    className="inline-flex items-center gap-1 font-medium text-[#E85336] hover:underline"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Full Map
                  </button>
                  <span className="h-3.5 w-px bg-white/15" />
                </>
              )}
              <button
                type="button"
                onClick={() => triggerZoom(-1)}
                aria-label="Zoom in matrix"
                className="p-1 text-[#F5F4EF] hover:text-[#E85336]"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => triggerZoom(1)}
                aria-label="Zoom out matrix"
                className="p-1 text-[#F5F4EF] hover:text-[#E85336]"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSectionFilter(null);
                  triggerResetView();
                }}
                aria-label="Reset matrix camera"
                className="inline-flex items-center gap-1 text-[#B5B7BF] hover:text-[#F5F4EF]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
              <span className="h-3.5 w-px bg-white/15" />
              <button
                type="button"
                onClick={onBackToVenue}
                className="inline-flex items-center gap-1 font-medium text-[#B5B7BF] hover:text-[#F5F4EF]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Venue
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Right Area: Selected-Seat Summary (Only appears when seats selected or notice active) */}
      <AnimatePresence>
        {isMatrixInteractive &&
          (selectedSeats.length > 0 || Boolean(selectionNotice)) && (
            <motion.aside
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-auto fixed top-20 right-4 z-20 hidden max-h-[calc(100dvh-6.5rem)] w-64 flex-col overflow-hidden bg-[#20232B]/95 p-4 shadow-2xl lg:right-6 lg:flex xl:right-10 xl:w-72"
            >
              <div className="flex items-start justify-between border-b border-white/10 pb-3">
                <div>
                  <p className="text-[12px] text-[#B5B7BF]">
                    Selected ({selectedSeats.length}/{ticketQuantity} tickets)
                  </p>
                  <h2 className="font-display text-[16px] font-bold text-[#F5F4EF]">
                    {event.title}
                  </h2>
                </div>
                {selectedSeats.length > 0 && (
                  <button
                    type="button"
                    onClick={clearSelectedSeats}
                    className="inline-flex items-center gap-1 text-[12px] text-[#B5B7BF] hover:text-[#E85336]"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                )}
              </div>

              {selectionNotice && (
                <div className="mt-3 flex items-start justify-between gap-2 bg-[#15171D] px-3 py-2 text-[12px] text-[#F5F4EF]">
                  <span>{selectionNotice}</span>
                  <button
                    type="button"
                    onClick={clearNotice}
                    className="text-[#B5B7BF] hover:text-[#F5F4EF]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="my-3 flex-1 divide-y divide-white/10 overflow-y-auto pr-1">
                {selectedSeats.map((seat) => (
                  <div
                    key={seat.id}
                    className="flex items-center justify-between py-2.5 text-[13px]"
                  >
                    <div>
                      <p className="font-semibold text-[#F5F4EF]">
                        {seat.sectionName} &middot; {seat.rowLabel}-
                        {seat.seatNumber}
                      </p>
                      <p className="text-[12px] text-[#B5B7BF]">
                        {seat.category} &middot; {formatINR(seat.price)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPreviewSeat(seat.id)}
                        title="Preview approximate seat view"
                        aria-label={`Preview view from ${seat.sectionName} row ${seat.rowLabel} seat ${seat.seatNumber}`}
                        className="p-1 text-[#B5B7BF] hover:text-[#F5F4EF]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSeatSelection(seat)}
                        aria-label="Remove seat"
                        className="p-1 text-[#B5B7BF] hover:text-[#E85336]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {selectedSeats.length > 0 && (
                <div className="space-y-2 border-t border-white/10 pt-3 text-[13px]">
                  <div className="flex justify-between text-[#B5B7BF]">
                    <span>Subtotal</span>
                    <span>{formatINR(totals.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#B5B7BF]">
                    <span>
                      Demo fee ({Math.round(show.bookingFeePercent * 100)}%)
                    </span>
                    <span>{formatINR(totals.fees)}</span>
                  </div>
                  <div className="flex justify-between pt-1 text-[16px] font-bold text-[#F5F4EF]">
                    <span>Total</span>
                    <span>{formatINR(totals.total)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => router.push("/checkout")}
                    className="mt-2 flex w-full items-center justify-center gap-2 bg-[#E85336] px-4 py-3 text-[13px] font-semibold text-white transition-colors hover:bg-[#d3462b]"
                  >
                    Continue
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </motion.aside>
          )}
      </AnimatePresence>

      {/* Mobile Bottom Sheet (< lg) */}
      {isMatrixInteractive && (
        <div className="pointer-events-auto fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#20232B]/96 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          {mobileFiltersOpen && (
            <div className="mb-3 max-h-64 space-y-3 overflow-y-auto border-b border-white/10 pb-3">
              <TicketQuantity maxQuantity={show.maxQuantity} />
              <AdjacentSeatFinder seats={seats} />
              <SeatLegend categories={show.ticketCategories} />
              <SeatFilters
                sections={sections}
                categories={show.ticketCategories}
              />
            </div>
          )}

          {selectionNotice && (
            <p className="mb-2 text-[12px] text-[#E85336]">{selectionNotice}</p>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-[4px] bg-[#15171D] px-3 text-[12px] text-[#F5F4EF]"
              >
                <ChevronUp
                  className={`h-3.5 w-3.5 transition-transform ${
                    mobileFiltersOpen ? "rotate-180" : ""
                  }`}
                />
                Filters
              </button>
              {focusedSection && (
                <button
                  type="button"
                  onClick={handleBackToFullMap}
                  className="min-h-[44px] rounded-[4px] bg-[#15171D] px-3 text-[12px] font-medium text-[#E85336]"
                >
                  Full Map
                </button>
              )}
              <button
                type="button"
                onClick={() => setAccessibleListOpen(true)}
                className="min-h-[44px] rounded-[4px] bg-[#15171D] px-3 text-[12px] text-[#F5F4EF]"
              >
                List
              </button>
              <button
                type="button"
                onClick={onBackToVenue}
                className="min-h-[44px] px-2 text-[12px] text-[#B5B7BF]"
              >
                Venue
              </button>
            </div>

            <button
              type="button"
              disabled={selectedSeats.length === 0}
              onClick={() => router.push("/checkout")}
              className="min-h-[44px] rounded-[4px] bg-[#E85336] px-4 text-[12px] font-semibold text-white disabled:opacity-40"
            >
              {selectedSeats.length > 0
                ? `Continue (${selectedSeats.length}) · ${formatINR(totals.total)}`
                : "Select seats"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
