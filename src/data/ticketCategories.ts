import { SEAT_CATEGORY_IDS, type SeatCategoryId } from "@/types/seat";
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
  VVIP: {
    id: "VVIP",
    label: "VVIP",
    color: "#F43F5E",
    price: 150000,
    description:
      "Front-of-house pit & ultra-exclusive hospitality lounge access.",
  },
  VIP: {
    id: "VIP",
    label: "VIP",
    color: "#EAB308",
    price: 85000,
    description: "Front-row proximity, dedicated entry lane & lounge access.",
  },
  GOLD: {
    id: "GOLD",
    label: "Gold",
    color: "#F97316",
    price: 45000,
    description:
      "Center-bowl prime sightlines aligned directly with the stage.",
  },
  PREMIUM: {
    id: "PREMIUM",
    label: "Premium",
    color: "#A855F7",
    price: 22000,
    description:
      "Prime lower-bowl central sightlines facing the stage or pitch.",
  },
  SILVER: {
    id: "SILVER",
    label: "Silver",
    color: "#06B6D4",
    price: 9500,
    description:
      "Elevated bowl wing seating with balanced audio and wide perspective.",
  },
  STANDARD: {
    id: "STANDARD",
    label: "Standard",
    color: "#3B82F6",
    price: 4500,
    description: "Elevated bowl seating with balanced venue acoustics.",
  },
  ECONOMY: {
    id: "ECONOMY",
    label: "Economy",
    color: "#22C55E",
    price: 1500,
    description: "Upper-tier panoramic vantage taking in the full arena.",
  },
};

/**
 * Normalizes and orders show ticket categories in canonical VVIP -> ECONOMY order,
 * preserving live prices/labels/colors/descriptions from the backend API while
 * falling back to DEFAULT_TICKET_CATEGORIES for any missing tier.
 */
export function resolveShowTicketCategories(
  categories?: ShowTicketCategory[]
): ShowTicketCategory[] {
  const byId = new Map<SeatCategoryId, ShowTicketCategory>();
  for (const cat of categories ?? []) {
    if (SEAT_CATEGORY_IDS.includes(cat.id)) {
      const fallback = DEFAULT_TICKET_CATEGORIES[cat.id];
      byId.set(cat.id, {
        id: cat.id,
        label: cat.label || fallback.label,
        color: cat.color || fallback.color,
        price: Number.isFinite(Number(cat.price))
          ? Number(cat.price)
          : fallback.price,
        description: cat.description || fallback.description,
      });
    }
  }

  return SEAT_CATEGORY_IDS.map(
    (id) => byId.get(id) ?? DEFAULT_TICKET_CATEGORIES[id]
  );
}

export function formatINR(amount: number): string {
  const numeric = Number(amount);
  return `₹${(Number.isFinite(numeric) ? numeric : 0).toLocaleString("en-IN")}`;
}
