import type { SavedDemoBooking, DemoUserProfile } from "@/store/demoAuthStore";
import type { EventItem } from "@/types/event";
import type { SeatCategoryId } from "@/types/seat";
import type { ShowItem } from "@/types/show";
import type { VenueConfiguration } from "@/types/venue";

const HOLDER_KEY_STORAGE = "eventra-holder-key";

export function getBackendBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://localhost:4000";
    }
    return "";
  }

  return process.env.NODE_ENV !== "production" ? "http://localhost:4000" : "";
}

export function getOrCreateHolderKey(): string {
  if (typeof window === "undefined") return "ssr-holder";
  try {
    const existing = window.sessionStorage.getItem(HOLDER_KEY_STORAGE);
    if (existing) return existing;
    const next = `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    window.sessionStorage.setItem(HOLDER_KEY_STORAGE, next);
    return next;
  } catch {
    return `web-${Date.now()}`;
  }
}

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: {
    code?: string;
    message?: string;
  };
}

interface BackendBookingDto {
  id: string;
  referenceCode: string;
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  venueName: string;
  city: string;
  dayLabel: string;
  startTime: string;
  seats: Array<{
    sectionName: string;
    rowLabel: string;
    seatNumber: number;
    category: string;
    price: number;
  }>;
  total: number;
  paymentStatus?: string;
  holderName: string;
  holderEmail: string;
  holderPhone: string;
  createdAt: string;
}

function mapBookingDto(dto: BackendBookingDto): SavedDemoBooking {
  return {
    id: dto.id || dto.referenceCode,
    referenceCode: dto.referenceCode,
    eventId: dto.eventId,
    eventTitle: dto.eventTitle,
    eventSlug: dto.eventSlug,
    venueName: dto.venueName,
    city: dto.city,
    dayLabel: dto.dayLabel,
    startTime: dto.startTime,
    seats: dto.seats.map((s) => ({
      sectionName: s.sectionName,
      rowLabel: s.rowLabel,
      seatNumber: s.seatNumber,
      category: s.category,
      price: s.price,
    })),
    total: dto.total,
    bookedAt: dto.createdAt || new Date().toISOString(),
    holderName: dto.holderName,
    holderEmail: dto.holderEmail,
    holderPhone: dto.holderPhone,
  };
}

async function fetchJsonWithTimeout<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = 3500
): Promise<{ status: number; payload: ApiEnvelope<T> } | null> {
  const base = getBackendBaseUrl();
  if (!base) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${base}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
      cache: "no-store",
      signal: controller.signal,
    });
    const payload = (await res.json()) as ApiEnvelope<T>;
    return { status: res.status, payload };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLiveEventWithShows(slug: string): Promise<{
  event: EventItem;
  shows: ShowItem[];
  venue: VenueConfiguration | null;
} | null> {
  const res = await fetchJsonWithTimeout<{
    event: EventItem;
    shows: ShowItem[];
    venue: VenueConfiguration | null;
  }>(`/api/events/${encodeURIComponent(slug)}`, { method: "GET" }, 2500);

  if (!res || res.status >= 400 || !res.payload.success || !res.payload.data) {
    return null;
  }
  return res.payload.data;
}

export async function fetchLiveShowVenueState(showId: string): Promise<{
  show: ShowItem;
  venue: VenueConfiguration;
  unavailableSeatIds: string[];
} | null> {
  const res = await fetchJsonWithTimeout<{
    show: ShowItem;
    venue: VenueConfiguration;
    unavailableSeatIds: string[];
  }>(`/api/shows/${encodeURIComponent(showId)}/venue`, { method: "GET" }, 3000);

  if (!res || res.status >= 400 || !res.payload.success || !res.payload.data) {
    return null;
  }
  return res.payload.data;
}

export async function holdShowSeats(
  showId: string,
  seats: Array<{
    seatId: string;
    sectionId: string;
    category: SeatCategoryId;
    price: number;
  }>,
  holderKey: string
): Promise<{ ok: boolean; conflictMessage?: string }> {
  const res = await fetchJsonWithTimeout<unknown>(
    `/api/shows/${encodeURIComponent(showId)}/holds`,
    {
      method: "POST",
      body: JSON.stringify({ seats, holderKey }),
    },
    5000
  );

  // If backend is unconfigured or offline, allow graceful local demo fallback
  if (!res) return { ok: true };

  if (res.status === 409) {
    return {
      ok: false,
      conflictMessage:
        res.payload.error?.message ||
        "One or more selected seats were just reserved by another guest.",
    };
  }
  if (res.status >= 400 || !res.payload.success) {
    return {
      ok: false,
      conflictMessage:
        res.payload.error?.message || "Unable to hold selected seats.",
    };
  }
  return { ok: true };
}

export async function confirmBackendBooking(input: {
  eventId: string;
  showId: string;
  holderKey: string;
  holderName: string;
  holderEmail: string;
  holderPhone: string;
  seats: Array<{
    seatId: string;
    sectionId: string;
    sectionName: string;
    rowLabel: string;
    seatNumber: number;
    category: SeatCategoryId;
  }>;
}): Promise<{
  booking: SavedDemoBooking | null;
  errorMessage?: string;
}> {
  const res = await fetchJsonWithTimeout<BackendBookingDto>(
    "/api/bookings",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    6500
  );

  if (!res) return { booking: null };

  if (res.status >= 400 || !res.payload.success || !res.payload.data) {
    return {
      booking: null,
      errorMessage:
        res.payload.error?.message || "Booking failed on the server.",
    };
  }

  return { booking: mapBookingDto(res.payload.data) };
}

export async function syncUserAndBookings(
  profile: Omit<DemoUserProfile, "signedInAt">
): Promise<{
  user: DemoUserProfile | null;
  bookings: SavedDemoBooking[];
} | null> {
  const upsertRes = await fetchJsonWithTimeout<DemoUserProfile>(
    "/api/users",
    {
      method: "POST",
      body: JSON.stringify(profile),
    },
    4000
  );
  if (!upsertRes || !upsertRes.payload.success) return null;

  const listRes = await fetchJsonWithTimeout<{
    user: DemoUserProfile | null;
    bookings: BackendBookingDto[];
  }>(
    `/api/users?email=${encodeURIComponent(profile.email)}`,
    { method: "GET" },
    4000
  );
  if (!listRes || !listRes.payload.success || !listRes.payload.data) {
    return { user: upsertRes.payload.data ?? null, bookings: [] };
  }

  const activeBookings = listRes.payload.data.bookings
    .filter((b) => b.paymentStatus !== "CANCELLED" && b.paymentStatus !== "REFUNDED")
    .map(mapBookingDto);

  return {
    user: listRes.payload.data.user ?? upsertRes.payload.data ?? null,
    bookings: activeBookings,
  };
}

export async function fetchUserBookings(
  email: string
): Promise<SavedDemoBooking[] | null> {
  const res = await fetchJsonWithTimeout<BackendBookingDto[]>(
    `/api/bookings?email=${encodeURIComponent(email)}`,
    { method: "GET" },
    4000
  );
  if (!res || !res.payload.success || !res.payload.data) return null;
  return res.payload.data
    .filter((b) => b.paymentStatus !== "CANCELLED" && b.paymentStatus !== "REFUNDED")
    .map(mapBookingDto);
}

export async function cancelBackendBooking(
  referenceCode: string
): Promise<boolean> {
  if (!referenceCode) return false;
  const res = await fetchJsonWithTimeout<unknown>(
    `/api/bookings/${encodeURIComponent(referenceCode)}`,
    { method: "DELETE" },
    4000
  );
  return Boolean(res?.payload.success);
}
