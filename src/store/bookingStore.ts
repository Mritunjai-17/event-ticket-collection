"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { getEventById } from "@/data/events";
import { getShowById } from "@/data/shows";
import { VENUE_CONFIGS } from "@/data/venues";
import { getOrCreateHolderKey, releaseShowSeats } from "@/lib/backendClient";
import type { EventItem } from "@/types/event";
import type { SeatCategoryId, SeatData } from "@/types/seat";
import type { ShowItem } from "@/types/show";
import type { VenueConfiguration } from "@/types/venue";
import { generateCanonicalSeats } from "@/utils/generateSeats";

interface BookingStoreState {
  selectedEventId: string | null;
  selectedShowId: string | null;
  ticketQuantity: number;
  selectedSeatIds: string[];
  heldShowId: string | null;
  heldSeatIds: string[];
  liveEvent: EventItem | null;
  liveShow: ShowItem | null;
  liveVenue: VenueConfiguration | null;
  liveUnavailableSeatIds: string[];
  categoryFilter: SeatCategoryId | null;
  maxPriceFilter: number | null;
  sectionFilter: string | null;
  selectionNotice: string | null;

  selectEventAndShow: (
    eventId: string,
    showId: string,
    event?: EventItem | null
  ) => void;
  setLiveEventData: (event: EventItem | null) => void;
  setLiveVenueData: (
    show: ShowItem | null,
    venue: VenueConfiguration | null,
    unavailableSeatIds: string[]
  ) => void;
  setLiveUnavailableSeatIds: (unavailableSeatIds: string[]) => void;
  setHeldSeats: (showId: string, seatIds: string[]) => void;
  clearHeldSeats: () => void;
  releaseHeldSeats: (seatIds?: string[], keepalive?: boolean) => void;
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
      heldShowId: null,
      heldSeatIds: [],
      liveEvent: null,
      liveShow: null,
      liveVenue: null,
      liveUnavailableSeatIds: [],
      categoryFilter: null,
      maxPriceFilter: null,
      sectionFilter: null,
      selectionNotice: null,

      selectEventAndShow: (eventId, showId, event) => {
        const state = get();
        const showChanged = state.selectedShowId !== showId;
        const eventChanged = state.selectedEventId !== eventId;
        if (
          (showChanged || eventChanged) &&
          state.heldShowId &&
          state.heldSeatIds.length > 0
        ) {
          void releaseShowSeats(
            state.heldShowId,
            state.heldSeatIds,
            getOrCreateHolderKey()
          );
        }

        const show =
          state.liveShow?.id === showId ? state.liveShow : getShowById(showId);
        const maxQty = show?.maxQuantity ?? 6;

        set({
          selectedEventId: eventId,
          selectedShowId: showId,
          ticketQuantity: Math.min(state.ticketQuantity, maxQty),
          selectedSeatIds:
            showChanged || eventChanged ? [] : state.selectedSeatIds,
          heldShowId: showChanged || eventChanged ? null : state.heldShowId,
          heldSeatIds: showChanged || eventChanged ? [] : state.heldSeatIds,
          liveEvent:
            event ??
            (eventChanged
              ? null
              : state.liveEvent?.id === eventId
                ? state.liveEvent
                : null),
          liveShow: showChanged || eventChanged ? null : state.liveShow,
          liveVenue: showChanged || eventChanged ? null : state.liveVenue,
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

      setLiveEventData: (liveEvent) => set({ liveEvent }),

      setLiveVenueData: (liveShow, liveVenue, liveUnavailableSeatIds) => {
        const blocked = new Set(liveUnavailableSeatIds);
        set((state) => ({
          liveShow,
          liveVenue,
          liveUnavailableSeatIds,
          selectedSeatIds: state.selectedSeatIds.filter((id) => !blocked.has(id)),
        }));
      },

      setLiveUnavailableSeatIds: (liveUnavailableSeatIds) => {
        const blocked = new Set(liveUnavailableSeatIds);
        set((state) => {
          const prev = state.liveUnavailableSeatIds;
          const sameIds =
            prev.length === liveUnavailableSeatIds.length &&
            prev.every((id, idx) => id === liveUnavailableSeatIds[idx]);
          const nextSelected = state.selectedSeatIds.filter(
            (id) => !blocked.has(id)
          );
          if (sameIds && nextSelected.length === state.selectedSeatIds.length) {
            return state;
          }
          return {
            liveUnavailableSeatIds,
            selectedSeatIds: nextSelected,
          };
        });
      },

      setHeldSeats: (showId, seatIds) =>
        set({
          heldShowId: seatIds.length > 0 ? showId : null,
          heldSeatIds: [...seatIds],
        }),

      clearHeldSeats: () => set({ heldShowId: null, heldSeatIds: [] }),

      releaseHeldSeats: (seatIds, keepalive = false) => {
        const state = get();
        if (!state.heldShowId || state.heldSeatIds.length === 0) return;
        const targets = seatIds
          ? state.heldSeatIds.filter((id) => seatIds.includes(id))
          : state.heldSeatIds;
        if (targets.length === 0) return;

        const targetSet = new Set(targets);
        const remaining = state.heldSeatIds.filter((id) => !targetSet.has(id));
        void releaseShowSeats(
          state.heldShowId,
          targets,
          getOrCreateHolderKey(),
          { keepalive }
        );
        set({
          heldShowId: remaining.length > 0 ? state.heldShowId : null,
          heldSeatIds: remaining,
        });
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

        if (state.heldSeatIds.length > 0) {
          const kept = new Set(trimmedSeats);
          const released = state.heldSeatIds.filter((id) => !kept.has(id));
          if (released.length > 0) {
            state.releaseHeldSeats(released);
          }
        }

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
          if (state.heldShowId && state.heldSeatIds.includes(seat.id)) {
            state.releaseHeldSeats([seat.id]);
          }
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
        const state = get();
        const nextIds = new Set(seats.map((s) => s.id));
        const released = state.heldSeatIds.filter((id) => !nextIds.has(id));
        if (released.length > 0) {
          state.releaseHeldSeats(released);
        }
        set({
          selectedSeatIds: seats.map((s) => s.id),
          selectionNotice: `Selected ${seats.length} adjacent seats in ${seats[0]?.sectionName ?? "section"}, Row ${seats[0]?.rowLabel ?? ""}.`,
        });
      },

      clearSelectedSeats: () => {
        const state = get();
        if (state.heldShowId && state.heldSeatIds.length > 0) {
          state.releaseHeldSeats();
        }
        set({
          selectedSeatIds: [],
          selectionNotice: null,
        });
      },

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
        heldShowId: state.heldShowId,
        heldSeatIds: state.heldSeatIds,
        liveEvent: state.liveEvent,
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
  const event =
    state.liveEvent?.id === eventId ? state.liveEvent : getEventById(eventId);
  const show =
    state.liveShow?.id === showId ? state.liveShow : getShowById(showId);
  if (!event || !show || show.eventId !== event.id) return [];
  const venue =
    state.liveVenue?.id === show.venueConfigId
      ? state.liveVenue
      : VENUE_CONFIGS[show.venueConfigId];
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
