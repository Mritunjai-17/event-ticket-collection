import type { TierLevel } from "./venue";

export const SEAT_CATEGORY_IDS = [
  "VVIP",
  "VIP",
  "GOLD",
  "PREMIUM",
  "SILVER",
  "STANDARD",
  "ECONOMY",
] as const;

export type SeatCategoryId = (typeof SEAT_CATEGORY_IDS)[number];

export type SeatAvailability = "AVAILABLE" | "UNAVAILABLE";

export interface SeatData {
  id: string;
  index: number;
  sectionId: string;
  sectionCode: string;
  sectionName: string;
  tier: TierLevel;
  rowLabel: string;
  rowNumber: number;
  seatNumber: number;
  category: SeatCategoryId;
  price: number;
  availability: SeatAvailability;
  worldPosition: [number, number, number];
  orientationY: number;
  previewCameraPosition: [number, number, number];
  previewLookAt: [number, number, number];
}

export interface GeneratedSectionSummary {
  id: string;
  code: string;
  name: string;
  tier: TierLevel;
  category: SeatCategoryId;
  price: number;
  availableCount: number;
  totalSeats: number;
  centerPosition: [number, number, number];
  template: import("./venue").VenueSectionTemplate;
}
