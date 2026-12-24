import type { TierLevel } from "./venue";

export type SeatCategoryId = "VIP" | "PREMIUM" | "STANDARD" | "ECONOMY";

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
