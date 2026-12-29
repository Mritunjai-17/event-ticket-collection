"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { getEventById } from "@/data/events";
import { getShowById } from "@/data/shows";
import { VENUE_CONFIGS } from "@/data/venues";
import type { SeatCategoryId, SeatData } from "@/types/seat";
import type { ShowItem } from "@/types/show";
import { generateCanonicalSeats } from "@/utils/generateSeats";

interface BookingStoreState {
  selectedEventId: string | null;
  selectedShowId: string | null;
  ticketQuantity: number;
  selectedSeatIds: string[];
  liveShow: ShowItem | null;
  liveUnavailableSeatIds: string[];
  categoryFilter: SeatCategoryId | null;
  maxPriceFilter: number | null;
  sectionFilter: string | null;
  selectionNotice: string | null;

  selectEventAndShow: (eventId: string, showId: string) => void;
  setLiveVenueData: (show: ShowItem | null, unavailableSeatIds: string[]) => void;
  setTicketQuantity: (qty: number) => void;
  toggleSeatSelection: (seat: SeatData) => void;
  applyAdjacentSelection: (seats: SeatData[]) => void;
  clearSelectedSeats: () => void;
  setCategoryFilter: (cat: SeatCategoryId | null) => void;
  setMaxPriceFilter: (price: number | null) => void;
  setSectionFilter: (sectionId: string | null) => void;
  clearNotice: () => void;
}

export const useBookingStore = create<BookingStoreState>()(
  persist(
    (set, get) => ({
      selectedEventId: null,
      selectedShowId: null,
      ticketQuantity: 2,
      selectedSeatIds: [],
      liveShow: null,
      liveUnavailableSeatIds: [],
      categoryFilter: null,
      maxPriceFilter: null,
      sectionFilter: null,
      selectionNotice: null,

      selectEventAndShow: (eventId, showId) => {
        const state = get();
        const showChanged = state.selectedShowId !== showId;
        const eventChanged = state.selectedEventId !== eventId;
        const show =
          state.liveShow?.id === showId ? state.liveShow : getShowById(showId);
        const maxQty = show?.maxQuantity ?? 6;

        set({
          selectedEventId: eventId,
          selectedShowId: showId,
          ticketQuantity: Math.min(state.ticketQuantity, maxQty),
          selectedSeatIds:
            showChanged || eventChanged ? [] : state.selectedSeatIds,
          liveShow: showChanged || eventChanged ? null : state.liveShow,
          liveUnavailableSeatIds:
            showChanged || eventChanged ? [] : state.liveUnavailableSeatIds,
          categoryFilter:
            showChanged || eventChanged ? null : state.categoryFilter,
          maxPriceFilter:
            showChanged || eventChanged ? null : state.maxPriceFilter,
          sectionFilter:
            showChanged || eventChanged ? null : state.sectionFilter,
          selectionNotice: null,
        });
      },

      setLiveVenueData: (liveShow, liveUnavailableSeatIds) => {
        const blocked = new Set(liveUnavailableSeatIds);
        set((state) => ({
          liveShow,
          liveUnavailableSeatIds,
          selectedSeatIds: state.selectedSeatIds.filter((id) => !blocked.has(id)),
        }));
      },

      setTicketQuantity: (qty) => {
        const state = get();
        const show = state.selectedShowId
          ? state.liveShow?.id === state.selectedShowId
            ? state.liveShow
            : getShowById(state.selectedShowId)
          : undefined;
        const maxQty = show?.maxQuantity ?? 6;
        const clamped = Math.max(1, Math.min(maxQty, qty));

        const trimmedSeats =
          state.selectedSeatIds.length > clamped
            ? state.selectedSeatIds.slice(0, clamped)
            : state.selectedSeatIds;

        set({
          ticketQuantity: clamped,
          selectedSeatIds: trimmedSeats,
          selectionNotice:
            state.selectedSeatIds.length > clamped
              ? `Trimmed selection to ${clamped} ticket${clamped > 1 ? "s" : ""}.`
              : null,
        });
      },

      toggleSeatSelection: (seat) => {
        const state = get();
        if (seat.availability !== "AVAILABLE") {
          set({ selectionNotice: "This seat is unavailable." });
          return;
        }

        const exists = state.selectedSeatIds.includes(seat.id);
        if (exists) {
          set({
            selectedSeatIds: state.selectedSeatIds.filter(
              (id) => id !== seat.id
            ),
            selectionNotice: null,
          });
          return;
        }

        if (state.selectedSeatIds.length >= state.ticketQuantity) {
          set({
            selectionNotice: `Ticket limit reached (${state.ticketQuantity}). Deselect a seat or increase quantity.`,
          });
          return;
        }

        set({
          selectedSeatIds: [...state.selectedSeatIds, seat.id],
          selectionNotice: null,
        });
      },

      applyAdjacentSelection: (seats) => {
        set({
          selectedSeatIds: seats.map((s) => s.id),
          selectionNotice: `Selected ${seats.length} adjacent seats in ${seats[0]?.sectionName ?? "section"}, Row ${seats[0]?.rowLabel ?? ""}.`,
        });
      },

      clearSelectedSeats: () =>
        set({
          selectedSeatIds: [],
          selectionNotice: null,
        }),

      setCategoryFilter: (cat) => set({ categoryFilter: cat }),
      setMaxPriceFilter: (price) => set({ maxPriceFilter: price }),
      setSectionFilter: (sectionId) => set({ sectionFilter: sectionId }),
      clearNotice: () => set({ selectionNotice: null }),
    }),
    {
      name: "eventra-booking-v1",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        selectedEventId: state.selectedEventId,
        selectedShowId: state.selectedShowId,
        ticketQuantity: state.ticketQuantity,
        selectedSeatIds: state.selectedSeatIds,
      }),
    }
  )
);

/**
 * Resolves canonical seat objects for the active show from `selectedSeatIds`.
 */
export function resolveSelectedSeatObjects(
  eventId: string | null,
  showId: string | null,
  seatIds: string[]
): SeatData[] {
  if (!eventId || !showId || seatIds.length === 0) return [];
  const state = useBookingStore.getState();
  const event = getEventById(eventId);
  const show =
    state.liveShow?.id === showId ? state.liveShow : getShowById(showId);
  if (!event || !show || show.eventId !== event.id) return [];
  const venue = VENUE_CONFIGS[show.venueConfigId];
  if (!venue) return [];

  const canonical = generateCanonicalSeats(
    venue,
    show,
    state.liveUnavailableSeatIds
  );
  return seatIds
    .map((id) => canonical.seatMap[id])
    .filter((s): s is SeatData => Boolean(s && s.availability === "AVAILABLE"));
}
