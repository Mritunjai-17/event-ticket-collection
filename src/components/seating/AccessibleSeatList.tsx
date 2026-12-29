"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Search, X } from "lucide-react";
import { formatINR } from "@/data/ticketCategories";
import { useBookingStore } from "@/store/bookingStore";
import { useExperienceStore } from "@/store/experienceStore";
import type { GeneratedSectionSummary, SeatData } from "@/types/seat";

interface AccessibleSeatListProps {
  seats: SeatData[];
  sections: GeneratedSectionSummary[];
}

export function AccessibleSeatList({
  seats,
  sections,
}: AccessibleSeatListProps) {
  const isOpen = useExperienceStore((s) => s.isAccessibleListOpen);
  const setAccessibleListOpen = useExperienceStore(
    (s) => s.setAccessibleListOpen
  );

  const selectedSeatIds = useBookingStore((s) => s.selectedSeatIds);
  const ticketQuantity = useBookingStore((s) => s.ticketQuantity);
  const toggleSeatSelection = useBookingStore((s) => s.toggleSeatSelection);
  const sectionFilter = useBookingStore((s) => s.sectionFilter);

  const [localSection, setLocalSection] = useState(
    sectionFilter ?? sections[0]?.id ?? ""
  );
  const [query, setQuery] = useState("");

  const activeSection = sectionFilter ?? localSection;

  const visibleSeats = useMemo(() => {
    const q = query.trim().toLowerCase();
    return seats.filter((s) => {
      if (s.sectionId !== activeSection) return false;
      if (!q) return true;
      return `row ${s.rowLabel} seat ${s.seatNumber}`
        .toLowerCase()
        .includes(q);
    });
  }, [activeSection, query, seats]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setAccessibleListOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[84vh] w-full max-w-2xl flex-col overflow-hidden bg-[#20232B] text-[#F5F4EF] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <h2 className="font-display text-base font-bold">
                  Accessible Seat Selector
                </h2>
                <p className="text-[13px] text-[#B5B7BF]">
                  Selected {selectedSeatIds.length} of {ticketQuantity} tickets
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccessibleListOpen(false)}
                aria-label="Close seat directory"
                className="p-1 text-[#B5B7BF] hover:text-[#F5F4EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 border-b border-white/10 bg-[#15171D] px-5 py-3 sm:grid-cols-2">
              <label className="text-[13px]">
                <span className="mb-1 block text-[12px] text-[#B5B7BF]">
                  Section
                </span>
                <select
                  value={activeSection}
                  onChange={(e) => setLocalSection(e.target.value)}
                  className="w-full bg-[#20232B] px-2.5 py-2 text-[13px] text-[#F5F4EF]"
                >
                  {sections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.name} &mdash; {formatINR(sec.price)} (
                      {sec.availableCount} available)
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-[13px]">
                <span className="mb-1 block text-[12px] text-[#B5B7BF]">
                  Search Row / Seat
                </span>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#B5B7BF]" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="e.g. Row B or Seat 5"
                    className="w-full bg-[#20232B] py-2 pr-3 pl-8 text-[13px] text-[#F5F4EF]"
                  />
                </div>
              </label>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {visibleSeats.map((seat) => {
                  const unavailable = seat.availability !== "AVAILABLE";
                  const selected = selectedSeatIds.includes(seat.id);

                  return (
                    <button
                      key={seat.id}
                      type="button"
                      disabled={unavailable}
                      onClick={() => toggleSeatSelection(seat)}
                      className={`px-3 py-2 text-left text-[13px] transition-colors ${
                        selected
                          ? "bg-[#E85336] text-white"
                          : unavailable
                            ? "cursor-not-allowed bg-[#15171D]/60 text-[#B5B7BF]/40"
                            : "bg-[#15171D] text-[#F5F4EF] hover:bg-[#2a2e38]"
                      }`}
                    >
                      <div className="flex items-center justify-between font-medium">
                        <span>
                          {seat.rowLabel} &middot; {seat.seatNumber}
                        </span>
                        {selected ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <span className="text-[12px] text-[#B5B7BF]">
                            {formatINR(seat.price)}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] opacity-75">
                        {unavailable ? "Unavailable (×)" : "Available"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
