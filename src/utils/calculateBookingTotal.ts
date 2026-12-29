import type { SeatData } from "@/types/seat";

export interface BookingTotals {
  quantity: number;
  subtotal: number;
  fees: number;
  total: number;
}

export function calculateBookingTotal(
  selectedSeats: SeatData[],
  feePercent: number
): BookingTotals {
  const subtotal = selectedSeats.reduce((sum, s) => sum + s.price, 0);
  const fees = Math.round(subtotal * feePercent);
  return {
    quantity: selectedSeats.length,
    subtotal,
    fees,
    total: subtotal + fees,
  };
}
