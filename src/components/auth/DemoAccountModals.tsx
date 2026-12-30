"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, Ticket, Trash2, User, X } from "lucide-react";
import { formatINR } from "@/data/ticketCategories";
import {
  cancelBackendBooking,
  fetchBookingByReference,
  fetchUserBookings,
  syncUserAndBookings,
} from "@/lib/backendClient";
import { useDemoAuthStore } from "@/store/demoAuthStore";

const CITIES = [
  "Bengaluru",
  "Mumbai",
  "Goa",
  "New Delhi",
  "Hyderabad",
  "Pune",
];

export function DemoAccountModals() {
  const user = useDemoAuthStore((s) => s.user);
  const savedTickets = useDemoAuthStore((s) => s.savedTickets);
  const isSignInModalOpen = useDemoAuthStore((s) => s.isSignInModalOpen);
  const isAccountDrawerOpen = useDemoAuthStore((s) => s.isAccountDrawerOpen);
  const openSignInModal = useDemoAuthStore((s) => s.openSignInModal);
  const openAccountDrawer = useDemoAuthStore((s) => s.openAccountDrawer);
  const signInDemo = useDemoAuthStore((s) => s.signInDemo);
  const signOutDemo = useDemoAuthStore((s) => s.signOutDemo);
  const saveDemoBooking = useDemoAuthStore((s) => s.saveDemoBooking);
  const hydrateBackendBookings = useDemoAuthStore(
    (s) => s.hydrateBackendBookings
  );
  const removeDemoBooking = useDemoAuthStore((s) => s.removeDemoBooking);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [error, setError] = useState<string | null>(null);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [passNotice, setPassNotice] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isSignInModalOpen && user) {
      setName(user.name);
      setEmail(user.email);
      setPhone(user.phone);
      setCity(user.city);
      setError(null);
    } else if (isSignInModalOpen && !user) {
      setError(null);
    }
  }, [isSignInModalOpen, user]);

  useEffect(() => {
    if (isAccountDrawerOpen && user?.email) {
      fetchUserBookings(user.email).then((bookings) => {
        if (bookings) hydrateBackendBookings(bookings);
      });
    }
  }, [isAccountDrawerOpen, user?.email, hydrateBackendBookings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (cleanPhone.replace(/\D/g, "").length < 8) {
      setError("Please enter a valid mobile number.");
      return;
    }

    const profile = {
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      city,
    };
    signInDemo(profile);

    const synced = await syncUserAndBookings(profile);
    if (synced?.user) {
      signInDemo(synced.user);
    }
    if (synced?.bookings) {
      hydrateBackendBookings(synced.bookings);
    }
  };

  const handleLookupByReference = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = lookupCode.trim().toUpperCase();
    if (!code) return;
    setPassNotice(null);
    setLookupBusy(true);
    try {
      const found = await fetchBookingByReference(code);
      if (!found) {
        setPassNotice(`No active pass found for code "${code}".`);
        return;
      }
      saveDemoBooking(found);
      setLookupCode("");
      setPassNotice(`Loaded pass ${found.referenceCode}.`);
    } finally {
      setLookupBusy(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <>
      {/* Sign-In / Profile Details Modal */}
      <AnimatePresence>
        {isSignInModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
            onClick={() => openSignInModal(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="demo-signin-title"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md border border-[#DEDDD7] bg-[#FFFFFF] p-7 text-[#191919] shadow-2xl"
            >
              <button
                type="button"
                onClick={() => openSignInModal(false)}
                aria-label="Close sign in dialog"
                className="absolute top-4 right-4 p-1.5 text-[#767671] transition-colors hover:text-[#191919]"
              >
                <X className="h-4 w-4" />
              </button>

              <p className="text-[12px] font-medium tracking-wider text-[#E85336] uppercase">
                EVENTRA Member Access
              </p>
              <h2
                id="demo-signin-title"
                className="mt-1 font-display text-[24px] leading-tight font-bold text-[#191919]"
              >
                {user ? "Update attendee details" : "Sign in to save tickets"}
              </h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#767671]">
                Keep your contact info ready at checkout and store your demo
                booking passes locally in this browser.
              </p>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="demo-name"
                    className="block text-[13px] font-medium text-[#191919]"
                  >
                    Full name
                  </label>
                  <input
                    id="demo-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Mehta"
                    className="mt-1 h-11 w-full border border-[#DEDDD7] bg-[#F5F4EF]/60 px-3 text-[14px] text-[#191919] focus:border-[#E85336] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="demo-email"
                    className="block text-[13px] font-medium text-[#191919]"
                  >
                    Email address
                  </label>
                  <input
                    id="demo-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aarav@example.com"
                    className="mt-1 h-11 w-full border border-[#DEDDD7] bg-[#F5F4EF]/60 px-3 text-[14px] text-[#191919] focus:border-[#E85336] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="demo-phone"
                      className="block text-[13px] font-medium text-[#191919]"
                    >
                      Mobile number
                    </label>
                    <input
                      id="demo-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="mt-1 h-11 w-full border border-[#DEDDD7] bg-[#F5F4EF]/60 px-3 text-[14px] text-[#191919] focus:border-[#E85336] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="demo-city"
                      className="block text-[13px] font-medium text-[#191919]"
                    >
                      Preferred city
                    </label>
                    <select
                      id="demo-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="mt-1 h-11 w-full border border-[#DEDDD7] bg-[#F5F4EF]/60 px-3 text-[14px] text-[#191919] focus:border-[#E85336] focus:outline-none"
                    >
                      {CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {error && (
                  <p className="text-[13px] font-medium text-[#E85336]">
                    {error}
                  </p>
                )}

                <p className="text-[12px] leading-relaxed text-[#767671]">
                  Frontend demonstration profile only. Stored in local browser
                  storage without passwords or external authentication servers.
                </p>

                <button
                  type="submit"
                  className="h-11 w-full rounded-[4px] bg-[#E85336] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#d3462b]"
                >
                  {user ? "Save details" : "Continue"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Account & Saved Demo Tickets Slide-Over Drawer */}
      <AnimatePresence>
        {isAccountDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-black/45"
            onClick={() => openAccountDrawer(false)}
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Member profile and saved demo tickets"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col bg-[#F5F4EF] text-[#191919] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#DEDDD7] bg-[#FFFFFF] px-6 py-4">
                <div className="flex items-center gap-2.5">
                  <User className="h-4 w-4 text-[#E85336]" />
                  <h2 className="font-display text-[18px] font-bold">
                    Your Account &amp; Passes
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => openAccountDrawer(false)}
                  aria-label="Close account drawer"
                  className="p-1.5 text-[#767671] hover:text-[#191919]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto p-6">
                {/* Profile Card */}
                {user ? (
                  <div className="border border-[#DEDDD7] bg-[#FFFFFF] p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-[17px] font-bold text-[#191919]">
                          {user.name}
                        </p>
                        <p className="mt-0.5 text-[13px] text-[#767671]">
                          {user.email}
                        </p>
                        <p className="text-[13px] text-[#767671]">
                          {user.phone} &middot; {user.city}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          openAccountDrawer(false);
                          openSignInModal(true);
                        }}
                        className="text-[13px] font-semibold text-[#E85336] hover:underline"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="mt-4 border-t border-[#DEDDD7] pt-3">
                      <button
                        type="button"
                        onClick={signOutDemo}
                        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#767671] hover:text-[#191919]"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="border border-[#DEDDD7] bg-[#FFFFFF] p-5">
                    <p className="text-[14px] text-[#767671]">
                      Sign in with your contact info to auto-fill checkout and
                      save local passes.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        openAccountDrawer(false);
                        openSignInModal(true);
                      }}
                      className="mt-3 h-10 rounded-[4px] bg-[#E85336] px-4 text-[13px] font-semibold text-white hover:bg-[#d3462b]"
                    >
                      Sign in
                    </button>
                  </div>
                )}

                {/* Saved Demo Passes */}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-display text-[15px] font-bold text-[#191919]">
                      Saved Demo Passes ({savedTickets.length})
                    </h3>
                  </div>

                  <form
                    onSubmit={handleLookupByReference}
                    className="mb-3 flex gap-2"
                  >
                    <input
                      type="text"
                      value={lookupCode}
                      onChange={(e) => setLookupCode(e.target.value)}
                      placeholder="Find pass by code (e.g. EV-...)"
                      aria-label="Find pass by reference code"
                      className="h-9 flex-1 border border-[#DEDDD7] bg-[#FFFFFF] px-3 text-[12.5px] text-[#191919] focus:border-[#E85336] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={lookupBusy || !lookupCode.trim()}
                      className="h-9 border border-[#DEDDD7] bg-[#FFFFFF] px-3 text-[12px] font-semibold text-[#191919] hover:border-[#191919] disabled:opacity-50"
                    >
                      {lookupBusy ? "Finding..." : "Lookup"}
                    </button>
                  </form>

                  {passNotice && (
                    <p className="mb-3 text-[12.5px] font-medium text-[#E85336]">
                      {passNotice}
                    </p>
                  )}

                  {savedTickets.length === 0 ? (
                    <div className="border border-dashed border-[#DEDDD7] bg-[#FFFFFF]/60 p-6 text-center">
                      <Ticket className="mx-auto h-5 w-5 text-[#767671]" />
                      <p className="mt-2 text-[14px] font-medium text-[#191919]">
                        No saved passes yet
                      </p>
                      <p className="mt-1 text-[13px] text-[#767671]">
                        Select seats for any event and confirm a demo booking at
                        checkout to store your pass here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {savedTickets.map((pass) => (
                        <div
                          key={pass.id}
                          className="border border-[#DEDDD7] bg-[#FFFFFF] p-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="font-mono text-[11px] font-semibold text-[#E85336]">
                                {pass.referenceCode} &middot; DEMO PASS
                              </span>
                              <h4 className="mt-0.5 font-display text-[16px] font-bold text-[#191919]">
                                {pass.eventTitle}
                              </h4>
                              <p className="text-[12.5px] text-[#767671]">
                                {pass.dayLabel} &middot; {pass.startTime}
                              </p>
                              <p className="text-[12.5px] text-[#767671]">
                                {pass.venueName}, {pass.city}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                setPassNotice(null);
                                const res = await cancelBackendBooking(
                                  pass.referenceCode
                                );
                                if (!res.ok && !res.offline) {
                                  setPassNotice(
                                    res.errorMessage ||
                                      "Could not cancel pass on server."
                                  );
                                  return;
                                }
                                removeDemoBooking(pass.id);
                              }}
                              aria-label="Delete saved demo pass"
                              className="p-1 text-[#767671] hover:text-[#E85336]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="mt-3 border-t border-[#DEDDD7] pt-2.5 text-[12.5px]">
                            <p className="font-medium text-[#191919]">
                              Seats:{" "}
                              {pass.seats
                                .map(
                                  (s) =>
                                    `${s.sectionName} (${s.rowLabel}-${s.seatNumber})`
                                )
                                .join(", ")}
                            </p>
                            <div className="mt-2 flex items-center justify-between">
                              <span className="font-semibold text-[#191919]">
                                Total: {formatINR(pass.total)}
                              </span>
                              <Link
                                href={`/events/${pass.eventSlug}`}
                                onClick={() => openAccountDrawer(false)}
                                className="font-semibold text-[#E85336] hover:underline"
                              >
                                View event
                              </Link>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>,
    document.body
  );
}
