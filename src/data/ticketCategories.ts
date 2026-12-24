import type { SeatCategoryId } from "@/types/seat";
import type { ShowTicketCategory } from "@/types/show";

export const PLATFORM_TOKENS = {
  // Editorial Light Theme (Discovery, Details, Checkout)
  lightBackground: "#F5F4EF",
  lightSurface: "#FFFFFF",
  lightText: "#191919",
  lightMutedText: "#767671",
  lightDivider: "#DEDDD7",

  // Immersive 3D Venue Environment
  venueBackground: "#15171D",
  venueSurface: "#20232B",
  venueText: "#F5F4EF",
  venueMutedText: "#B5B7BF",

  // Global Brand Accent
  primaryAccent: "#E85336",

  // Functional Seat Matrix States (independent of global accent)
  unavailableSeat: "#434650",
  selectedSeat: "#E85336",
} as const;

export const DEFAULT_TICKET_CATEGORIES: Record<
  SeatCategoryId,
  ShowTicketCategory
> = {
  VIP: {
    id: "VIP",
    label: "VIP",
    color: "#EAB308",
    price: 4999,
    description: "Front-row proximity, dedicated entry lane & lounge access.",
  },
  PREMIUM: {
    id: "PREMIUM",
    label: "Premium",
    color: "#A855F7",
    price: 2999,
    description: "Prime lower-bowl central sightlines facing the stage or pitch.",
  },
  STANDARD: {
    id: "STANDARD",
    label: "Standard",
    color: "#3B82F6",
    price: 1499,
    description: "Elevated bowl & floor seating with balanced venue acoustics.",
  },
  ECONOMY: {
    id: "ECONOMY",
    label: "Economy",
    color: "#22C55E",
    price: 799,
    description: "Upper-tier panoramic vantage taking in the full arena.",
  },
};

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
