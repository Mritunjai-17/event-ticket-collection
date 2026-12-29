import type { SeatCategoryId } from "./seat";

export interface ShowTicketCategory {
  id: SeatCategoryId;
  label: string;
  color: string;
  price: number;
  description: string;
}

export type ShowStatus = "AVAILABLE" | "LIMITED" | "SOLD_OUT";

export interface ShowItem {
  id: string;
  eventId: string;
  name?: string;
  date: string;
  dayLabel: string;
  startTime: string;
  endTime: string;
  venueConfigId: string;
  status: ShowStatus;
  maxQuantity: number;
  bookingFeePercent: number;
  availabilitySeed: number;
  soldRatio: number;
  ticketCategories: ShowTicketCategory[];
}
