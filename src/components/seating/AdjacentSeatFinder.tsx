"use client";

import { useState } from "react";
import { Users } from "lucide-react";
import { useBookingStore } from "@/store/bookingStore";
import { useExperienceStore } from "@/store/experienceStore";
import type { SeatData } from "@/types/seat";
import { findAdjacentSeats } from "@/utils/findAdjacentSeats";

interface AdjacentSeatFinderProps {
  seats: SeatData[];
}

export function AdjacentSeatFinder({ seats }: AdjacentSeatFinderProps) {
  const [noMatchMsg, setNoMatchMsg] = useState<string | null>(null);

  const ticketQuantity = useBookingStore((s) => s.ticketQuantity);
  const categoryFilter = useBookingStore((s) => s.categoryFilter);
  const maxPriceFilter = useBookingStore((s) => s.maxPriceFilter);
  const applyAdjacentSelection = useBookingStore(
    (s) => s.applyAdjacentSelection
  );
  const setSectionFilter = useBookingStore((s) => s.setSectionFilter);
  const focusSection = useExperienceStore((s) => s.focusSection);

  const handleFindTogether = () => {
    const match = findAdjacentSeats(seats, ticketQuantity, {
      categoryFilter,
      maxPricePerSeat: maxPriceFilter,
    });

    if (!match) {
      setNoMatchMsg(
        `No ${ticketQuantity} consecutive seats match your current filters.`
      );
      return;
    }

    setNoMatchMsg(null);
    applyAdjacentSelection(match.seats);
    setSectionFilter(match.sectionId);
    focusSection(match.sectionId);
  };

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={handleFindTogether}
        className="flex w-full items-center justify-center gap-2 bg-[#15171D] px-3 py-2.5 text-[13px] font-semibold text-[#F5F4EF] transition-colors hover:bg-[#E85336]"
      >
        <Users className="h-3.5 w-3.5" />
        Find {ticketQuantity} Seats Together
      </button>
      {noMatchMsg && (
        <p className="text-[12px] text-[#E85336]">{noMatchMsg}</p>
      )}
    </div>
  );
}
