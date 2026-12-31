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

export interface LiveEventWithSummary extends EventItem {
  shows?: ShowItem[];
  startingPrice?: number;
}

export async function fetchLiveEvents(filters?: {
  category?: string;
  city?: string;
  featured?: boolean;
  query?: string;
}): Promise<LiveEventWithSummary[] | null> {
  const params = new URLSearchParams();
  if (filters?.category && filters.category !== "All events") {
    params.set("category", filters.category);
  }
  if (filters?.city && filters.city !== "All Cities") {
    params.set("city", filters.city);
  }
  if (typeof filters?.featured === "boolean") {
    params.set("featured", String(filters.featured));
  }
  if (filters?.query?.trim()) {
    params.set("query", filters.query.trim());
  }

  const qs = params.toString();
  const path = qs ? `/api/events?${qs}` : "/api/events";
  const res = await fetchJsonWithTimeout<LiveEventWithSummary[]>(
    path,
    { method: "GET" },
    3500
  );

  if (
    !res ||
    res.status >= 400 ||
    !res.payload.success ||
    !Array.isArray(res.payload.data)
  ) {
    return null;
  }
  return res.payload.data;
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

export async function fetchUnavailableSeatIds(
  showId: string
): Promise<string[] | null> {
  const res = await fetchJsonWithTimeout<{ seatIds: string[] }>(
    `/api/shows/${encodeURIComponent(showId)}/unavailable-seats`,
    { method: "GET" },
    3000
  );

  if (
    !res ||
    res.status >= 400 ||
    !res.payload.success ||
    !Array.isArray(res.payload.data?.seatIds)
  ) {
    return null;
  }
  return res.payload.data.seatIds;
}

export async function holdShowSeats(
  showId: string,
  seats: Array<{
    seatId: string;
    sectionId: string;
    category: SeatCategoryId;
    price: number;
  }>,
  holderKey: string,
  holdMinutes?: number
): Promise<{ ok: boolean; isConflict?: boolean; conflictMessage?: string }> {
  const res = await fetchJsonWithTimeout<unknown>(
    `/api/shows/${encodeURIComponent(showId)}/holds`,
    {
      method: "POST",
      body: JSON.stringify({
        seats,
        holderKey,
        ...(typeof holdMinutes === "number" ? { holdMinutes } : {}),
      }),
    },
    5000
  );

  // Do not fake success if the booking server is offline or blocked
  if (!res) {
    return {
      ok: false,
      conflictMessage:
        "Unable to reach the booking server. Please check your connection and try again.",
    };
  }

  if (res.status === 409) {
    return {
      ok: false,
      isConflict: true,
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

export async function releaseShowSeats(
  showId: string,
  seatIds: string[],
  holderKey: string,
  options?: { keepalive?: boolean }
): Promise<boolean> {
  if (!showId || seatIds.length === 0 || !holderKey) return false;

  const base = getBackendBaseUrl();
  if (!base) return false;

  const url = `${base}/api/shows/${encodeURIComponent(showId)}/holds`;
  const body = JSON.stringify({ seatIds, holderKey });

  if (options?.keepalive) {
    try {
      const res = await fetch(url, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  const res = await fetchJsonWithTimeout<unknown>(
    `/api/shows/${encodeURIComponent(showId)}/holds`,
    {
      method: "DELETE",
      body,
    },
    3500
  );
  return Boolean(res?.payload.success);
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
    price: number;
  }>;
}): Promise<{
  booking: SavedDemoBooking | null;
  isConflict?: boolean;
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

  if (!res) {
    return {
      booking: null,
      errorMessage:
        "Unable to reach the booking server. Please check your connection and try again.",
    };
  }

  if (res.status >= 400 || !res.payload.success || !res.payload.data) {
    return {
      booking: null,
      isConflict: res.status === 409,
      errorMessage:
        res.payload.error?.message || "Booking failed on the server.",
    };
  }

  return { booking: mapBookingDto(res.payload.data) };
}

export async function fetchBookingByReference(
  referenceCode: string
): Promise<SavedDemoBooking | null> {
  const clean = referenceCode.trim();
  if (!clean) return null;
  const res = await fetchJsonWithTimeout<BackendBookingDto>(
    `/api/bookings/${encodeURIComponent(clean)}`,
    { method: "GET" },
    4000
  );
  if (!res || res.status >= 400 || !res.payload.success || !res.payload.data) {
    return null;
  }
  if (
    res.payload.data.paymentStatus === "CANCELLED" ||
    res.payload.data.paymentStatus === "REFUNDED"
  ) {
    return null;
  }
  return mapBookingDto(res.payload.data);
}

export interface OtpRequestResult {
  ok: boolean;
  data?: {
    sent: boolean;
    email: string;
    expiresInMinutes: number;
    cooldownSeconds: number;
    isExistingUser: boolean;
  };
  errorMessage?: string;
}

export interface OtpVerifyResult {
  ok: boolean;
  user?: DemoUserProfile;
  bookings?: SavedDemoBooking[];
  token?: string;
  errorMessage?: string;
}

export async function requestUserOtp(input: {
  email: string;
  name?: string;
}): Promise<OtpRequestResult> {
  const res = await fetchJsonWithTimeout<{
    sent: boolean;
    email: string;
    expiresInMinutes: number;
    cooldownSeconds: number;
    isExistingUser: boolean;
  }>(
    "/api/users/otp/request",
    {
      method: "POST",
      body: JSON.stringify({
        email: input.email.trim(),
        ...(input.name?.trim() ? { name: input.name.trim() } : {}),
      }),
    },
    12000
  );

  if (!res) {
    return {
      ok: false,
      errorMessage:
        "Unable to reach the verification server. Please try again.",
    };
  }

  if (res.status >= 400 || !res.payload.success || !res.payload.data) {
    return {
      ok: false,
      errorMessage:
        res.payload.error?.message || "Unable to send verification code.",
    };
  }

  return { ok: true, data: res.payload.data };
}

export async function verifyUserOtp(input: {
  email: string;
  otp: string;
  name?: string;
  phone?: string;
  city?: string;
}): Promise<OtpVerifyResult> {
  const res = await fetchJsonWithTimeout<{
    user: DemoUserProfile;
    bookings: BackendBookingDto[];
    token: string;
  }>(
    "/api/users/otp/verify",
    {
      method: "POST",
      body: JSON.stringify({
        email: input.email.trim(),
        otp: input.otp.trim(),
        ...(input.name?.trim() ? { name: input.name.trim() } : {}),
        ...(input.phone?.trim() ? { phone: input.phone.trim() } : {}),
        ...(input.city?.trim() ? { city: input.city.trim() } : {}),
      }),
    },
    10000
  );

  if (!res) {
    return {
      ok: false,
      errorMessage:
        "Unable to reach the verification server. Please try again.",
    };
  }

  if (res.status >= 400 || !res.payload.success || !res.payload.data) {
    return {
      ok: false,
      errorMessage:
        res.payload.error?.message || "Invalid or expired verification code.",
    };
  }

  const activeBookings = (res.payload.data.bookings ?? [])
    .filter(
      (b) => b.paymentStatus !== "CANCELLED" && b.paymentStatus !== "REFUNDED"
    )
    .map(mapBookingDto);

  return {
    ok: true,
    user: res.payload.data.user,
    bookings: activeBookings,
    token: res.payload.data.token,
  };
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
): Promise<{
  ok: boolean;
  offline?: boolean;
  notFound?: boolean;
  errorMessage?: string;
}> {
  if (!referenceCode) return { ok: false };
  const res = await fetchJsonWithTimeout<unknown>(
    `/api/bookings/${encodeURIComponent(referenceCode)}`,
    { method: "DELETE" },
    4000
  );
  if (!res) return { ok: false, offline: true };
  if (res.status === 404) {
    return { ok: false, notFound: true };
  }
  if (res.status >= 400 || !res.payload.success) {
    return {
      ok: false,
      errorMessage:
        res.payload.error?.message || "Unable to cancel booking on server.",
    };
  }
  return { ok: true };
}
