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
  | "ENTER_STADIUM"
  | "MATRIX_REVEAL"
  | "MATRIX_READY"
  | "SECTION_FOCUS"
  | "SEAT_PREVIEW"
  | "CHECKOUT";

export type CameraOwnership =
  | "CINEMATIC_SCROLL"
  | "STADIUM_OVERVIEW"
  | "MATRIX_OVERVIEW"
  | "SECTION_FOCUS"
  | "SEAT_PREVIEW"
  | "USER_LOOK_AROUND";
