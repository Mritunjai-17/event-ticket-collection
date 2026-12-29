"use client";

import { Minus, Plus } from "lucide-react";
import { useBookingStore } from "@/store/bookingStore";

interface TicketQuantityProps {
  maxQuantity: number;
}

export function TicketQuantity({ maxQuantity }: TicketQuantityProps) {
  const ticketQuantity = useBookingStore((s) => s.ticketQuantity);
  const setTicketQuantity = useBookingStore((s) => s.setTicketQuantity);

  return (
    <div className="flex items-center justify-between py-1">
      <div>
        <p className="text-[13px] font-medium text-[#F5F4EF]">Tickets</p>
        <p className="text-[12px] text-[#B5B7BF]">Max {maxQuantity} seats</p>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setTicketQuantity(ticketQuantity - 1)}
          disabled={ticketQuantity <= 1}
          aria-label="Decrease ticket quantity"
          className="flex h-7 w-7 items-center justify-center bg-[#15171D] text-[#F5F4EF] disabled:opacity-40"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-5 text-center text-[14px] font-semibold tabular-nums text-[#F5F4EF]">
          {ticketQuantity}
        </span>
        <button
          type="button"
          onClick={() => setTicketQuantity(ticketQuantity + 1)}
          disabled={ticketQuantity >= maxQuantity}
          aria-label="Increase ticket quantity"
          className="flex h-7 w-7 items-center justify-center bg-[#15171D] text-[#F5F4EF] disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
