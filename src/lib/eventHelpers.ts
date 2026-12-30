import { getLowestPriceForEvent, getShowsForEvent } from "@/data/shows";
import type { LiveEventWithSummary } from "@/lib/backendClient";
import type { ShowItem } from "@/types/show";

export function getEventShows(event: LiveEventWithSummary): ShowItem[] {
  if (Array.isArray(event.shows) && event.shows.length > 0) {
    return event.shows;
  }
  return getShowsForEvent(event.id);
}

export function getEventFirstOpenShow(
  event: LiveEventWithSummary
): ShowItem | undefined {
  const shows = getEventShows(event);
  return shows.find((s) => s.status !== "SOLD_OUT") ?? shows[0];
}

export function getEventStartingPrice(event: LiveEventWithSummary): number {
  if (
    typeof event.startingPrice === "number" &&
    Number.isFinite(event.startingPrice) &&
    event.startingPrice > 0
  ) {
    return event.startingPrice;
  }

  const shows = getEventShows(event);
  const prices = shows.flatMap((s) =>
    Array.isArray(s.ticketCategories)
      ? s.ticketCategories
          .map((c) => Number(c.price))
          .filter((p) => Number.isFinite(p) && p > 0)
      : []
  );

  if (prices.length > 0) {
    return Math.min(...prices);
  }

  return getLowestPriceForEvent(event.id);
}
