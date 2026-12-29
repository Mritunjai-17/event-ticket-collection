import type { ShowItem, ShowTicketCategory } from "@/types/show";
import { DEFAULT_TICKET_CATEGORIES } from "./ticketCategories";

function buildCategories(
  prices: Partial<Record<"VIP" | "PREMIUM" | "STANDARD" | "ECONOMY", number>>
): ShowTicketCategory[] {
  return (["VIP", "PREMIUM", "STANDARD", "ECONOMY"] as const).map((key) => ({
    ...DEFAULT_TICKET_CATEGORIES[key],
    price: prices[key] ?? DEFAULT_TICKET_CATEGORIES[key].price,
  }));
}

export const SHOWS: ShowItem[] = [
  // NOVA: Afterlight World Tour
  {
    id: "show-nova-1",
    eventId: "evt-nova",
    date: "2027-04-24",
    dayLabel: "Sat, 24 Apr 2027",
    startTime: "20:00 IST",
    endTime: "22:45 IST",
    venueConfigId: "venue-concert-arena",
    status: "AVAILABLE",
    maxQuantity: 6,
    bookingFeePercent: 0.08,
    availabilitySeed: 1011,
    soldRatio: 0.24,
    ticketCategories: buildCategories({
      VIP: 4999,
      PREMIUM: 2999,
      STANDARD: 1499,
      ECONOMY: 799,
    }),
  },
  {
    id: "show-nova-2",
    eventId: "evt-nova",
    date: "2027-04-25",
    dayLabel: "Sun, 25 Apr 2027",
    startTime: "19:30 IST",
    endTime: "22:15 IST",
    venueConfigId: "venue-concert-arena",
    status: "LIMITED",
    maxQuantity: 6,
    bookingFeePercent: 0.08,
    availabilitySeed: 1022,
    soldRatio: 0.56,
    ticketCategories: buildCategories({
      VIP: 5499,
      PREMIUM: 3299,
      STANDARD: 1699,
      ECONOMY: 899,
    }),
  },
  {
    id: "show-nova-3",
    eventId: "evt-nova",
    date: "2027-04-23",
    dayLabel: "Fri, 23 Apr 2027",
    startTime: "20:00 IST",
    endTime: "22:45 IST",
    venueConfigId: "venue-concert-arena",
    status: "SOLD_OUT",
    maxQuantity: 6,
    bookingFeePercent: 0.08,
    availabilitySeed: 1033,
    soldRatio: 1.0,
    ticketCategories: buildCategories({}),
  },

  // Apex Continental Finals
  {
    id: "show-apex-1",
    eventId: "evt-apex",
    date: "2027-05-08",
    dayLabel: "Sat, 08 May 2027",
    startTime: "19:45 IST",
    endTime: "22:00 IST",
    venueConfigId: "venue-sports-stadium",
    status: "AVAILABLE",
    maxQuantity: 6,
    bookingFeePercent: 0.07,
    availabilitySeed: 2011,
    soldRatio: 0.31,
    ticketCategories: buildCategories({
      VIP: 5999,
      PREMIUM: 3499,
      STANDARD: 1799,
      ECONOMY: 899,
    }),
  },
  {
    id: "show-apex-2",
    eventId: "evt-apex",
    date: "2027-05-09",
    dayLabel: "Sun, 09 May 2027",
    startTime: "17:30 IST",
    endTime: "19:45 IST",
    venueConfigId: "venue-sports-stadium",
    status: "LIMITED",
    maxQuantity: 4,
    bookingFeePercent: 0.07,
    availabilitySeed: 2022,
    soldRatio: 0.48,
    ticketCategories: buildCategories({
      VIP: 5499,
      PREMIUM: 3199,
      STANDARD: 1599,
      ECONOMY: 799,
    }),
  },

  // Solaris Sound & Art Festival
  {
    id: "show-solaris-1",
    eventId: "evt-solaris",
    date: "2027-05-15",
    dayLabel: "Sat, 15 May 2027",
    startTime: "17:00 IST",
    endTime: "21:30 IST",
    venueConfigId: "venue-concert-arena",
    status: "AVAILABLE",
    maxQuantity: 6,
    bookingFeePercent: 0.08,
    availabilitySeed: 3011,
    soldRatio: 0.22,
    ticketCategories: buildCategories({
      VIP: 4599,
      PREMIUM: 2799,
      STANDARD: 1399,
      ECONOMY: 799,
    }),
  },
  {
    id: "show-solaris-2",
    eventId: "evt-solaris",
    date: "2027-05-16",
    dayLabel: "Sun, 16 May 2027",
    startTime: "17:00 IST",
    endTime: "21:30 IST",
    venueConfigId: "venue-concert-arena",
    status: "AVAILABLE",
    maxQuantity: 6,
    bookingFeePercent: 0.08,
    availabilitySeed: 3022,
    soldRatio: 0.28,
    ticketCategories: buildCategories({
      VIP: 4599,
      PREMIUM: 2799,
      STANDARD: 1399,
      ECONOMY: 799,
    }),
  },

  // Kiran Desai: Unscripted Nights
  {
    id: "show-kiran-1",
    eventId: "evt-kiran",
    date: "2027-06-05",
    dayLabel: "Sat, 05 Jun 2027",
    startTime: "19:00 IST",
    endTime: "20:45 IST",
    venueConfigId: "venue-live-theater",
    status: "SOLD_OUT",
    maxQuantity: 4,
    bookingFeePercent: 0.06,
    availabilitySeed: 4011,
    soldRatio: 1.0,
    ticketCategories: buildCategories({
      VIP: 3499,
      PREMIUM: 2199,
      STANDARD: 1199,
      ECONOMY: 699,
    }),
  },
  {
    id: "show-kiran-2",
    eventId: "evt-kiran",
    date: "2027-06-05",
    dayLabel: "Sat, 05 Jun 2027",
    startTime: "21:30 IST",
    endTime: "23:15 IST",
    venueConfigId: "venue-live-theater",
    status: "AVAILABLE",
    maxQuantity: 4,
    bookingFeePercent: 0.06,
    availabilitySeed: 4022,
    soldRatio: 0.26,
    ticketCategories: buildCategories({
      VIP: 3499,
      PREMIUM: 2199,
      STANDARD: 1199,
      ECONOMY: 699,
    }),
  },
  {
    id: "show-kiran-3",
    eventId: "evt-kiran",
    date: "2027-06-06",
    dayLabel: "Sun, 06 Jun 2027",
    startTime: "20:00 IST",
    endTime: "21:45 IST",
    venueConfigId: "venue-live-theater",
    status: "LIMITED",
    maxQuantity: 4,
    bookingFeePercent: 0.06,
    availabilitySeed: 4033,
    soldRatio: 0.52,
    ticketCategories: buildCategories({
      VIP: 3499,
      PREMIUM: 2199,
      STANDARD: 1199,
      ECONOMY: 699,
    }),
  },

  // Pulse Symphonic Odyssey
  {
    id: "show-pulse-1",
    eventId: "evt-pulse",
    date: "2027-06-19",
    dayLabel: "Sat, 19 Jun 2027",
    startTime: "19:30 IST",
    endTime: "21:40 IST",
    venueConfigId: "venue-live-theater",
    status: "AVAILABLE",
    maxQuantity: 6,
    bookingFeePercent: 0.07,
    availabilitySeed: 5011,
    soldRatio: 0.2,
    ticketCategories: buildCategories({
      VIP: 4299,
      PREMIUM: 2699,
      STANDARD: 1499,
      ECONOMY: 799,
    }),
  },
  {
    id: "show-pulse-2",
    eventId: "evt-pulse",
    date: "2027-06-20",
    dayLabel: "Sun, 20 Jun 2027",
    startTime: "18:30 IST",
    endTime: "20:40 IST",
    venueConfigId: "venue-live-theater",
    status: "AVAILABLE",
    maxQuantity: 6,
    bookingFeePercent: 0.07,
    availabilitySeed: 5022,
    soldRatio: 0.3,
    ticketCategories: buildCategories({
      VIP: 4299,
      PREMIUM: 2699,
      STANDARD: 1499,
      ECONOMY: 799,
    }),
  },

  // Eclipse Pro Championship Night
  {
    id: "show-eclipse-1",
    eventId: "evt-eclipse",
    date: "2027-07-03",
    dayLabel: "Sat, 03 Jul 2027",
    startTime: "19:00 IST",
    endTime: "22:30 IST",
    venueConfigId: "venue-sports-stadium",
    status: "AVAILABLE",
    maxQuantity: 6,
    bookingFeePercent: 0.08,
    availabilitySeed: 6011,
    soldRatio: 0.27,
    ticketCategories: buildCategories({
      VIP: 6499,
      PREMIUM: 3599,
      STANDARD: 1899,
      ECONOMY: 999,
    }),
  },
];

export function getShowsForEvent(eventId: string): ShowItem[] {
  return SHOWS.filter((s) => s.eventId === eventId);
}

export function getShowById(showId: string): ShowItem | undefined {
  return SHOWS.find((s) => s.id === showId);
}

export function getLowestPriceForEvent(eventId: string): number {
  const eventShows = getShowsForEvent(eventId).filter(
    (s) => s.status !== "SOLD_OUT"
  );
  const all = eventShows.length > 0 ? eventShows : getShowsForEvent(eventId);
  const prices = all.flatMap((s) => s.ticketCategories.map((c) => c.price));
  return prices.length > 0 ? Math.min(...prices) : 799;
}
