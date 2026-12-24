"use client";

import { PLATFORM_TOKENS, formatINR } from "@/data/ticketCategories";
import { useBookingStore } from "@/store/bookingStore";
import type { ShowTicketCategory } from "@/types/show";

interface SeatLegendProps {
  categories: ShowTicketCategory[];
}

export function SeatLegend({ categories }: SeatLegendProps) {
  const categoryFilter = useBookingStore((s) => s.categoryFilter);
  const setCategoryFilter = useBookingStore((s) => s.setCategoryFilter);

  return (
    <div className="space-y-2 border-t border-white/10 pt-3">
      <div className="flex items-center justify-between text-[12px]">
        <span className="font-medium text-[#B5B7BF]">Categories</span>
        {categoryFilter && (
          <button
            type="button"
            onClick={() => setCategoryFilter(null)}
            className="font-medium text-[#E85336] hover:underline"
          >
            Reset
          </button>
        )}
      </div>

      <div className="space-y-1">
        {categories.map((cat) => {
          const active = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(active ? null : cat.id)}
              className={`flex w-full items-center justify-between py-1 text-left text-[13px] transition-colors ${
                active
                  ? "font-semibold text-[#F5F4EF]"
                  : "text-[#B5B7BF] hover:text-[#F5F4EF]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                <span>{cat.label}</span>
              </span>
              <span className="tabular-nums">{formatINR(cat.price)}</span>
            </button>
          );
        })}

        <div className="flex items-center justify-between pt-1 text-[12px] text-[#B5B7BF]">
          <span className="flex items-center gap-2.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: PLATFORM_TOKENS.selectedSeat }}
            />
            <span>Selected</span>
          </span>
          <span>✓</span>
        </div>

        <div className="flex items-center justify-between text-[12px] text-[#B5B7BF]">
          <span className="flex items-center gap-2.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: PLATFORM_TOKENS.unavailableSeat }}
            />
            <span>Unavailable</span>
          </span>
          <span>×</span>
        </div>
      </div>
    </div>
  );
}
