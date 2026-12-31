"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface DemoUserProfile {
  id?: string;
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
  authToken: string | null;
  savedTickets: SavedDemoBooking[];
  isSignInModalOpen: boolean;
  isAccountDrawerOpen: boolean;

  signInDemo: (
    profile: Omit<DemoUserProfile, "signedInAt"> & { signedInAt?: string },
    token?: string | null
  ) => void;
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
      authToken: null,
      savedTickets: [],
      isSignInModalOpen: false,
      isAccountDrawerOpen: false,

      signInDemo: (profile, token) =>
        set((state) => ({
          user: {
            ...profile,
            signedInAt: profile.signedInAt || new Date().toISOString(),
          },
          authToken: token !== undefined ? token : state.authToken,
          isSignInModalOpen: false,
        })),

      signOutDemo: () =>
        set({
          user: null,
          authToken: null,
          savedTickets: [],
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
        set({ savedTickets: bookings });
      },

      removeDemoBooking: (id) =>
        set((state) => ({
          savedTickets: state.savedTickets.filter((b) => b.id !== id),
        })),
    }),
    {
      name: "eventra-demo-account",
      version: 2,
      storage: createJSONStorage(() => localStorage),
      migrate: (persistedState) => {
        const state = (persistedState ?? {}) as Partial<DemoAuthState>;
        return {
          user: state.user ?? null,
          authToken: state.authToken ?? null,
          savedTickets: [],
        };
      },
      partialize: (state) => ({
        user: state.user,
        authToken: state.authToken,
      }),
    }
  )
);
