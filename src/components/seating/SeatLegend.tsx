"use client";

import { useMemo } from "react";
import {
  PLATFORM_TOKENS,
  formatINR,
  resolveShowTicketCategories,
} from "@/data/ticketCategories";
import { useBookingStore } from "@/store/bookingStore";
import type { ShowTicketCategory } from "@/types/show";

interface SeatLegendProps {
  categories: ShowTicketCategory[];
}

export function SeatLegend({ categories }: SeatLegendProps) {
  const categoryFilter = useBookingStore((s) => s.categoryFilter);
  const setCategoryFilter = useBookingStore((s) => s.setCategoryFilter);

  const orderedCategories = useMemo(
    () => resolveShowTicketCategories(categories),
    [categories]
  );

  return (
    <div className="space-y-2 border-t border-white/10 pt-3">
      <div className="flex items-center justify-between text-[12px]">
        <span className="font-medium text-[#B5B7BF]">
          Categories ({orderedCategories.length})
        </span>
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

      <div className="space-y-0.5">
        {orderedCategories.map((cat) => {
          const active = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(active ? null : cat.id)}
              className={`flex w-full items-center justify-between gap-2 py-0.5 text-left text-[12.5px] transition-colors ${
                active
                  ? "font-semibold text-[#F5F4EF]"
                  : "text-[#B5B7BF] hover:text-[#F5F4EF]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="truncate">{cat.label}</span>
              </span>
              <span className="shrink-0 tabular-nums">
                {formatINR(cat.price)}
              </span>
            </button>
          );
        })}

        <div className="flex items-center justify-between pt-1.5 text-[12px] text-[#B5B7BF]">
          <span className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: PLATFORM_TOKENS.selectedSeat }}
            />
            <span>Selected</span>
          </span>
          <span>✓</span>
        </div>

        <div className="flex items-center justify-between text-[12px] text-[#B5B7BF]">
          <span className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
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
