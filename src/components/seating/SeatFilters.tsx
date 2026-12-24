"use client";

import { formatINR } from "@/data/ticketCategories";
import { useBookingStore } from "@/store/bookingStore";
import { useExperienceStore } from "@/store/experienceStore";
import type { GeneratedSectionSummary } from "@/types/seat";
import type { ShowTicketCategory } from "@/types/show";

interface SeatFiltersProps {
  sections: GeneratedSectionSummary[];
  categories: ShowTicketCategory[];
}

export function SeatFilters({ sections, categories }: SeatFiltersProps) {
  const maxPriceFilter = useBookingStore((s) => s.maxPriceFilter);
  const sectionFilter = useBookingStore((s) => s.sectionFilter);
  const setMaxPriceFilter = useBookingStore((s) => s.setMaxPriceFilter);
  const setSectionFilter = useBookingStore((s) => s.setSectionFilter);
  const focusSection = useExperienceStore((s) => s.focusSection);

  const uniquePrices = Array.from(
    new Set(categories.map((c) => c.price))
  ).sort((a, b) => a - b);

  return (
    <div className="space-y-3 border-t border-white/10 pt-3">
      <label className="block text-[13px]">
        <span className="mb-1 block text-[12px] text-[#B5B7BF]">
          Section focus
        </span>
        <select
          value={sectionFilter ?? ""}
          onChange={(e) => {
            const val = e.target.value || null;
            setSectionFilter(val);
            focusSection(val);
          }}
          className="w-full border-b border-white/15 bg-[#15171D] px-2.5 py-2 text-[13px] text-[#F5F4EF] focus:border-[#E85336] focus:outline-none"
        >
          <option value="">All sections</option>
          {sections.map((sec) => (
            <option key={sec.id} value={sec.id}>
              {sec.name} ({sec.availableCount} open)
            </option>
          ))}
        </select>
      </label>

      <label className="block text-[13px]">
        <span className="mb-1 block text-[12px] text-[#B5B7BF]">
          Max price per seat
        </span>
        <select
          value={maxPriceFilter ?? ""}
          onChange={(e) =>
            setMaxPriceFilter(e.target.value ? Number(e.target.value) : null)
          }
          className="w-full border-b border-white/15 bg-[#15171D] px-2.5 py-2 text-[13px] text-[#F5F4EF] focus:border-[#E85336] focus:outline-none"
        >
          <option value="">Any price</option>
          {uniquePrices.map((p) => (
            <option key={p} value={p}>
              Up to {formatINR(p)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
