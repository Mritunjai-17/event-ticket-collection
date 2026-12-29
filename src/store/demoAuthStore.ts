"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface DemoUserProfile {
  name: string;
  email: string;
  phone: string;
  city: string;
  signedInAt: string;
}

export interface SavedDemoSeat {
  sectionName: string;
  rowLabel: string;
  seatNumber: number;
  category: string;
  price: number;
}

export interface SavedDemoBooking {
  id: string;
  referenceCode: string;
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  venueName: string;
  city: string;
  dayLabel: string;
  startTime: string;
  seats: SavedDemoSeat[];
  total: number;
  bookedAt: string;
  holderName: string;
  holderEmail: string;
  holderPhone: string;
}

interface DemoAuthState {
  user: DemoUserProfile | null;
  savedTickets: SavedDemoBooking[];
  isSignInModalOpen: boolean;
  isAccountDrawerOpen: boolean;

  signInDemo: (profile: Omit<DemoUserProfile, "signedInAt">) => void;
  signOutDemo: () => void;
  openSignInModal: (open: boolean) => void;
  openAccountDrawer: (open: boolean) => void;
  saveDemoBooking: (booking: Omit<SavedDemoBooking, "id" | "bookedAt"> & { id?: string; bookedAt?: string }) => SavedDemoBooking;
  hydrateBackendBookings: (bookings: SavedDemoBooking[]) => void;
  removeDemoBooking: (id: string) => void;
}

export const useDemoAuthStore = create<DemoAuthState>()(
  persist(
    (set) => ({
      user: null,
      savedTickets: [],
      isSignInModalOpen: false,
      isAccountDrawerOpen: false,

      signInDemo: (profile) =>
        set({
          user: {
            ...profile,
            signedInAt: new Date().toISOString(),
          },
          isSignInModalOpen: false,
        }),

      signOutDemo: () =>
        set({
          user: null,
          isAccountDrawerOpen: false,
        }),

      openSignInModal: (isSignInModalOpen) => set({ isSignInModalOpen }),
      openAccountDrawer: (isAccountDrawerOpen) => set({ isAccountDrawerOpen }),

      saveDemoBooking: (booking) => {
        const record: SavedDemoBooking = {
          ...booking,
          id: booking.id || `bkg-${Date.now()}`,
          bookedAt: booking.bookedAt || new Date().toISOString(),
        };
        set((state) => ({
          savedTickets: [
            record,
            ...state.savedTickets.filter(
              (b) => b.referenceCode !== record.referenceCode
            ),
          ],
        }));
        return record;
      },

      hydrateBackendBookings: (bookings) => {
        set((state) => {
          const map = new Map<string, SavedDemoBooking>();
          for (const b of bookings) {
            map.set(b.referenceCode, b);
          }
          for (const local of state.savedTickets) {
            if (!map.has(local.referenceCode)) {
              map.set(local.referenceCode, local);
            }
          }
          return { savedTickets: Array.from(map.values()) };
        });
      },

      removeDemoBooking: (id) =>
        set((state) => ({
          savedTickets: state.savedTickets.filter((b) => b.id !== id),
        })),
    }),
    {
      name: "eventra-demo-account",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        savedTickets: state.savedTickets,
      }),
    }
  )
);
