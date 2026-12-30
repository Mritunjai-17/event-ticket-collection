"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, User } from "lucide-react";
import { getEventById } from "@/data/events";
import { getShowById } from "@/data/shows";
import { DEFAULT_TICKET_CATEGORIES, formatINR } from "@/data/ticketCategories";
import { VENUE_CONFIGS } from "@/data/venues";
import {
  confirmBackendBooking,
  fetchUnavailableSeatIds,
  getOrCreateHolderKey,
  holdShowSeats,
} from "@/lib/backendClient";
import {
  resolveSelectedSeatObjects,
  useBookingStore,
} from "@/store/bookingStore";
import { useDemoAuthStore } from "@/store/demoAuthStore";
import { calculateBookingTotal } from "@/utils/calculateBookingTotal";
import { PaymentPlaceholder } from "./PaymentPlaceholder";

export function BookingSummary() {
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [holdingSeats, setHoldingSeats] = useState(false);
  const [confirmingBooking, setConfirmingBooking] = useState(false);
  const [holdError, setHoldError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const bookingConfirmedRef = useRef(false);

  const selectedEventId = useBookingStore((s) => s.selectedEventId);
  const selectedShowId = useBookingStore((s) => s.selectedShowId);
  const selectedSeatIds = useBookingStore((s) => s.selectedSeatIds);
  const liveEvent = useBookingStore((s) => s.liveEvent);
  const liveShow = useBookingStore((s) => s.liveShow);
  const liveVenue = useBookingStore((s) => s.liveVenue);
  const liveUnavailableSeatIds = useBookingStore(
    (s) => s.liveUnavailableSeatIds
  );
  const setLiveUnavailableSeatIds = useBookingStore(
    (s) => s.setLiveUnavailableSeatIds
  );
  const setHeldSeats = useBookingStore((s) => s.setHeldSeats);
  const clearHeldSeats = useBookingStore((s) => s.clearHeldSeats);
  const releaseHeldSeats = useBookingStore((s) => s.releaseHeldSeats);
  const clearSelectedSeats = useBookingStore((s) => s.clearSelectedSeats);

  const user = useDemoAuthStore((s) => s.user);
  const openSignInModal = useDemoAuthStore((s) => s.openSignInModal);
  const openAccountDrawer = useDemoAuthStore((s) => s.openAccountDrawer);
  const saveDemoBooking = useDemoAuthStore((s) => s.saveDemoBooking);

  const event =
    selectedEventId && liveEvent?.id === selectedEventId
      ? liveEvent
      : selectedEventId
        ? getEventById(selectedEventId)
        : undefined;
  const show =
    selectedShowId && liveShow?.id === selectedShowId
      ? liveShow
      : selectedShowId
        ? getShowById(selectedShowId)
        : undefined;
  const venue = show
    ? liveVenue?.id === show.venueConfigId
      ? liveVenue
      : VENUE_CONFIGS[show.venueConfigId]
    : undefined;

  const selectedSeats = useMemo(
    () =>
      resolveSelectedSeatObjects(
        selectedEventId,
        selectedShowId,
        selectedSeatIds
      ),
    [
      selectedEventId,
      selectedShowId,
      selectedSeatIds,
      liveEvent,
      liveShow,
      liveUnavailableSeatIds,
    ]
  );

  useEffect(() => {
    const onPageHide = () => {
      if (!bookingConfirmedRef.current) {
        releaseHeldSeats(undefined, true);
      }
    };
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      if (!bookingConfirmedRef.current) {
        releaseHeldSeats(undefined, true);
      }
    };
  }, [releaseHeldSeats]);

  const handleProceedToPayment = async () => {
    if (!show || selectedSeats.length === 0) return;
    setHoldError(null);
    setConfirmError(null);
    setHoldingSeats(true);
    bookingConfirmedRef.current = false;
    try {
      const holderKey = getOrCreateHolderKey();
      const seatIdsToHold = selectedSeats.map((s) => s.id);
      const holdResult = await holdShowSeats(
        show.id,
        selectedSeats.map((s) => ({
          seatId: s.id,
          sectionId: s.sectionId,
          category: s.category,
          price: s.price,
        })),
        holderKey,
        10
      );
      if (!holdResult.ok) {
        setHoldError(
          holdResult.conflictMessage ||
            "Some selected seats are no longer available. Please re-select seats."
        );
        if (holdResult.isConflict) {
          const freshIds = await fetchUnavailableSeatIds(show.id);
          if (freshIds) {
            setLiveUnavailableSeatIds(freshIds);
          }
        }
        return;
      }
      setHeldSeats(show.id, seatIdsToHold);
      setPaymentOpen(true);
    } finally {
      setHoldingSeats(false);
    }
  };

  const handleClosePayment = () => {
    setPaymentOpen(false);
    if (!bookingConfirmedRef.current) {
      releaseHeldSeats();
    }
  };

  const totals = useMemo(
    () =>
      calculateBookingTotal(selectedSeats, show?.bookingFeePercent ?? 0.08),
    [selectedSeats, show?.bookingFeePercent]
  );

  if (!event || !show || selectedSeats.length === 0) {
    return (
      <div className="site-container py-20 text-center">
        <div className="mx-auto max-w-xl bg-[#FFFFFF] p-10">
          <h1 className="font-display text-[28px] font-bold text-[#191919]">
            No seats selected yet
          </h1>
          <p className="mt-2 text-[15px] text-[#767671]">
            Explore an event, pick a show timing, and select seats inside the 3D
            venue matrix to review your booking summary.
          </p>
          <Link
            href="/events"
            className="mt-6 inline-flex h-11 items-center rounded-[4px] bg-[#E85336] px-6 text-[14px] font-semibold text-white hover:bg-[#d3462b]"
          >
            Browse events
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="site-container py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DEDDD7] pb-6">
        <div>
          <p className="text-[14px] font-medium text-[#E85336]">
            Booking summary
          </p>
          <h1 className="mt-1 font-display text-[clamp(2rem,3.6vw,3rem)] leading-tight font-bold tracking-tight text-[#191919]">
            Review your selection
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-[14px]">
          <Link
            href={`/events/${event.slug}/book?show=${show.id}`}
            onClick={() => releaseHeldSeats(undefined, true)}
            className="inline-flex h-10 items-center gap-1.5 font-semibold text-[#191919] transition-colors hover:text-[#E85336]"
          >
            <ArrowLeft className="h-4 w-4" />
            Edit Seats
          </Link>
          <Link
            href={`/events/${event.slug}`}
            onClick={() => releaseHeldSeats(undefined, true)}
            className="inline-flex h-10 items-center text-[#767671] transition-colors hover:text-[#191919]"
          >
            Return to Event
          </Link>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-8 lg:col-span-7">
          <div className="grid grid-cols-1 gap-6 bg-[#FFFFFF] p-6 sm:grid-cols-12 sm:items-center">
            <img
              src={event.artwork}
              alt={`${event.title} at ${event.venueName}`}
              className="aspect-[16/10] w-full object-cover sm:col-span-5"
            />
            <div className="space-y-2 sm:col-span-7">
              <p className="text-[13px] font-medium text-[#E85336]">
                {event.category}
              </p>
              <h2 className="font-display text-[22px] font-bold text-[#191919]">
                {event.title}
              </h2>
              <p className="text-[14px] text-[#767671]">
                {show.dayLabel} &middot; {show.startTime}
              </p>
              <p className="text-[14px] text-[#767671]">
                {venue?.name ?? event.venueName}, {event.city}
              </p>
            </div>
          </div>

          <div className="bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between border-b border-[#DEDDD7] pb-3">
              <h3 className="flex items-center gap-2 font-display text-[18px] font-bold text-[#191919]">
                <User className="h-4 w-4 text-[#E85336]" />
                Attendee details
              </h3>
              <button
                type="button"
                onClick={() => openSignInModal(true)}
                className="text-[13px] font-semibold text-[#E85336] hover:underline"
              >
                {user ? "Edit" : "Sign in to auto-fill"}
              </button>
            </div>
            {user ? (
              <div className="mt-3 grid grid-cols-1 gap-4 text-[14px] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <p className="text-[12px] text-[#767671]">Name</p>
                  <p className="font-semibold break-words text-[#191919]">
                    {user.name}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] text-[#767671]">Email</p>
                  <p className="font-medium break-all text-[#191919]">
                    {user.email}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] text-[#767671]">Mobile</p>
                  <p className="font-medium break-words text-[#191919]">
                    {user.phone}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-[14px] text-[#767671]">
                Checking out as guest. Sign in to save your contact details and
                keep your demo passes stored locally.
              </p>
            )}
          </div>

          <div className="bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between border-b border-[#DEDDD7] pb-3">
              <h3 className="font-display text-[18px] font-bold text-[#191919]">
                Selected seats ({totals.quantity})
              </h3>
              <span className="text-[13px] text-[#767671]">Ticket price</span>
            </div>

            <ul className="divide-y divide-[#DEDDD7]">
              {selectedSeats.map((seat) => (
                <li
                  key={seat.id}
                  className="flex items-center justify-between py-3.5 text-[14px]"
                >
                  <div>
                    <p className="font-semibold text-[#191919]">
                      {seat.sectionName} &middot; Row {seat.rowLabel} &middot;
                      Seat {seat.seatNumber}
                    </p>
                    <p className="text-[13px] text-[#767671]">
                      {show.ticketCategories.find((c) => c.id === seat.category)
                        ?.label ??
                        DEFAULT_TICKET_CATEGORIES[seat.category]?.label ??
                        seat.category}{" "}
                      tier
                    </p>
                  </div>
                  <span className="font-semibold text-[#191919] tabular-nums">
                    {formatINR(seat.price)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="sticky top-24 space-y-5 border-t border-[#DEDDD7] pt-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12">
            <h3 className="font-display text-[22px] font-bold text-[#191919]">
              Order breakdown
            </h3>

            <div className="space-y-3 border-y border-[#DEDDD7] py-4 text-[14px]">
              <div className="flex justify-between text-[#767671]">
                <span>Tickets ({totals.quantity})</span>
                <span className="font-medium text-[#191919] tabular-nums">
                  {formatINR(totals.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#767671]">
                <span>
                  Demo booking fee ({Math.round(show.bookingFeePercent * 100)}%)
                </span>
                <span className="tabular-nums">{formatINR(totals.fees)}</span>
              </div>
              <div className="flex justify-between pt-2 text-[18px] font-bold text-[#191919]">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(totals.total)}</span>
              </div>
            </div>

            <p className="text-[13px] leading-relaxed text-[#767671]">
              Frontend demonstration only. No payment details are requested and
              no real admission tickets are issued.
            </p>

            {holdError && (
              <p className="text-[13px] font-medium text-[#B91C1C]">
                {holdError}
              </p>
            )}

            <button
              type="button"
              onClick={handleProceedToPayment}
              disabled={holdingSeats}
              className="h-12 w-full rounded-[4px] bg-[#E85336] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#d3462b] disabled:opacity-60"
            >
              {holdingSeats ? "Reserving seats..." : "Proceed to Payment"}
            </button>
          </div>
        </div>
      </div>

      <PaymentPlaceholder
        isOpen={paymentOpen}
        onClose={handleClosePayment}
        eventTitle={event.title}
        totalFormatted={formatINR(totals.total)}
        isSubmitting={confirmingBooking}
        errorMessage={confirmError}
        onSaveDemoPass={async () => {
          setConfirmError(null);
          setConfirmingBooking(true);
          try {
            const holderKey = getOrCreateHolderKey();
            const holderName = user?.name ?? "Guest Attendee";
            const holderEmail = user?.email ?? "guest@eventra.demo";
            const holderPhone = user?.phone ?? "+91-90000-00000";

            const apiResult = await confirmBackendBooking({
              eventId: event.id,
              showId: show.id,
              holderKey,
              holderName,
              holderEmail,
              holderPhone,
              seats: selectedSeats.map((s) => ({
                seatId: s.id,
                sectionId: s.sectionId,
                sectionName: s.sectionName,
                rowLabel: s.rowLabel,
                seatNumber: s.seatNumber,
                category: s.category,
                price: s.price,
              })),
            });

            if (apiResult.errorMessage) {
              setConfirmError(apiResult.errorMessage);
              if (apiResult.isConflict) {
                const freshIds = await fetchUnavailableSeatIds(show.id);
                if (freshIds) {
                  setLiveUnavailableSeatIds(freshIds);
                }
              }
              return;
            }

            bookingConfirmedRef.current = true;
            clearHeldSeats();

            if (apiResult.booking) {
              saveDemoBooking(apiResult.booking);
            } else {
              const code = `EV-${String(Date.now()).slice(-6)}`;
              saveDemoBooking({
                referenceCode: code,
                eventId: event.id,
                eventTitle: event.title,
                eventSlug: event.slug,
                venueName: venue?.name ?? event.venueName,
                city: event.city,
                dayLabel: show.dayLabel,
                startTime: show.startTime,
                seats: selectedSeats.map((s) => ({
                  sectionName: s.sectionName,
                  rowLabel: s.rowLabel,
                  seatNumber: s.seatNumber,
                  category: s.category,
                  price: s.price,
                })),
                total: totals.total,
                holderName,
                holderEmail,
                holderPhone,
              });
            }

            clearSelectedSeats();
            setPaymentOpen(false);
            openAccountDrawer(true);
          } finally {
            setConfirmingBooking(false);
          }
        }}
      />
    </div>
  );
}
