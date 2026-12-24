export interface BookingSelection {
  eventId: string;
  showId: string;
  selectedSeatIds: string[];
  subtotal: number;
  fees: number;
  total: number;
}

export type GraphicsQuality = "HIGH" | "MEDIUM" | "LOW";

export type ExperienceStateId =
  | "VENUE_LOADING"
  | "VENUE_OVERVIEW"
  | "VENUE_APPROACH"
  | "ARCHITECTURAL_CUTAWAY"
  | "MATRIX_REVEAL"
  | "MATRIX_READY"
  | "SECTION_FOCUS"
  | "SEAT_SELECTION"
  | "BOOKING_REVIEW"
  | "CHECKOUT";

export type CameraOwnership =
  | "SCROLL_CONTROLLED"
  | "SECTION_TRANSITION"
  | "USER_CONTROLLED"
  | "SEAT_PREVIEW";
