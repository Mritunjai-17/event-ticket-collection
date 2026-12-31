"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Check,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Ticket,
  Trash2,
  User,
  X,
} from "lucide-react";
import { formatINR } from "@/data/ticketCategories";
import {
  cancelBackendBooking,
  fetchBookingByReference,
  fetchUserBookings,
  requestUserOtp,
  syncUserAndBookings,
  verifyUserOtp,
} from "@/lib/backendClient";
import { useDemoAuthStore } from "@/store/demoAuthStore";
import { OtpDigitInputs } from "./OtpDigitInputs";

const CITIES = [
  "Bengaluru",
  "Mumbai",
  "Goa",
  "New Delhi",
  "Hyderabad",
  "Pune",
];

type SignInMode = "otp-email" | "otp-verify" | "edit-profile";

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

  const [mode, setMode] = useState<SignInMode>("otp-email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [otp, setOtp] = useState("");
  const [isExistingUser, setIsExistingUser] = useState(true);
  const [expiresInMinutes, setExpiresInMinutes] = useState(10);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [passNotice, setPassNotice] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isSignInModalOpen) return;
    setError(null);
    setStatusMessage(null);
    setOtp("");

    if (user) {
      setMode("edit-profile");
      setName(user.name);
      setEmail(user.email);
      setPhone(user.phone);
      setCity(user.city || "Bengaluru");
    } else {
      setMode("otp-email");
      setName("");
      setEmail("");
      setPhone("");
      setCity("Bengaluru");
      setIsExistingUser(true);
      setCooldownSeconds(0);
    }
  }, [isSignInModalOpen, user]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (!user?.email) return;
    fetchUserBookings(user.email).then((bookings) => {
      if (bookings) hydrateBackendBookings(bookings);
    });
  }, [isAccountDrawerOpen, user?.email, hydrateBackendBookings]);

  const sendOtpRequest = async (targetEmail: string, isResend = false) => {
    setError(null);
    setStatusMessage(null);
    setSubmitting(true);
    try {
      const result = await requestUserOtp({
        email: targetEmail,
        name: name.trim() || undefined,
      });
      if (!result.ok || !result.data) {
        setError(result.errorMessage || "Unable to send verification code.");
        return;
      }

      setEmail(result.data.email);
      setIsExistingUser(result.data.isExistingUser);
      setExpiresInMinutes(result.data.expiresInMinutes || 10);
      setCooldownSeconds(result.data.cooldownSeconds || 30);
      setMode("otp-verify");
      setOtp("");
      setStatusMessage(
        isResend
          ? `A new verification code was sent to ${result.data.email}.`
          : `We sent a 6-digit code to ${result.data.email} (valid for ${result.data.expiresInMinutes || 10} min).`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailStepSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    await sendOtpRequest(cleanEmail, false);
  };

  const handleVerifyStepSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = otp.replace(/\D/g, "").slice(0, 6);
    if (cleanOtp.length !== 6) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!isExistingUser) {
      if (cleanName.length < 2) {
        setError("Please enter your full name.");
        return;
      }
      if (cleanPhone.replace(/\D/g, "").length < 8) {
        setError("Please enter a valid mobile number.");
        return;
      }
    }

    setError(null);
    setSubmitting(true);
    try {
      const result = await verifyUserOtp({
        email: email.trim(),
        otp: cleanOtp,
        ...(!isExistingUser
          ? { name: cleanName, phone: cleanPhone, city }
          : {}),
      });

      if (!result.ok || !result.user) {
        setError(result.errorMessage || "Invalid or expired verification code.");
        return;
      }

      signInDemo(result.user, result.token ?? null);
      if (result.bookings) {
        hydrateBackendBookings(result.bookings);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleProfileEditSubmit = async (e: React.FormEvent) => {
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

    setError(null);
    setSubmitting(true);
    try {
      const profile = {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        city,
      };
      const synced = await syncUserAndBookings(profile);
      if (!synced?.user) {
        setError(
          "Unable to save your profile to the server. Please try again."
        );
        return;
      }
      signInDemo(synced.user);
      if (synced.bookings) {
        hydrateBackendBookings(synced.bookings);
      }
    } finally {
      setSubmitting(false);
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080A0F]/70 p-4 backdrop-blur-[2px]"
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
              className="relative grid max-h-[92dvh] w-full max-w-3xl grid-cols-1 overflow-y-auto border border-[#DEDDD7] bg-[#FFFFFF] text-[#191919] shadow-2xl md:grid-cols-12 md:overflow-hidden"
            >
              {/* Left Architectural Brand & Step Rail */}
              <aside className="flex flex-col justify-between bg-[#15171D] p-6 text-[#F5F4EF] sm:p-8 md:col-span-5">
                <div className="space-y-6">
                  <div className="flex items-center gap-2.5 font-display text-[15px] font-bold tracking-[0.14em] text-[#F5F4EF]">
                    <span className="h-2.5 w-2.5 bg-[#E85336]" />
                    <span>EVENTRA</span>
                  </div>

                  <div>
                    <p className="text-[11px] font-medium tracking-[0.16em] text-[#E85336] uppercase">
                      {mode === "edit-profile"
                        ? "Attendee Profile"
                        : "Passwordless Access"}
                    </p>
                    <h3 className="mt-2 font-display text-[22px] leading-snug font-bold tracking-tight text-[#F5F4EF] sm:text-[24px]">
                      {mode === "edit-profile"
                        ? "Keep your pass details current."
                        : "Access your live seats & passes."}
                    </h3>
                  </div>

                  {/* Structured Step Progress */}
                  {mode !== "edit-profile" ? (
                    <ol className="grid grid-cols-2 gap-3 border-t border-white/10 pt-5 md:grid-cols-1 md:gap-4">
                      {[
                        {
                          step: "01",
                          label: "Identify email",
                          detail: "Receive a 6-digit code",
                          done: mode === "otp-verify",
                          active: mode === "otp-email",
                        },
                        {
                          step: "02",
                          label: isExistingUser
                            ? "Verify OTP"
                            : "Verify & profile",
                          detail: isExistingUser
                            ? "Confirm one-time code"
                            : "Confirm code & details",
                          done: false,
                          active: mode === "otp-verify",
                        },
                      ].map((item) => (
                        <li
                          key={item.step}
                          className="flex items-start gap-3"
                        >
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border font-mono text-[11px] font-semibold transition-colors ${
                              item.done
                                ? "border-[#E85336] bg-[#E85336] text-white"
                                : item.active
                                  ? "border-[#E85336] bg-[#E85336]/15 text-[#E85336]"
                                  : "border-white/15 text-[#B5B7BF]/70"
                            }`}
                          >
                            {item.done ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              item.step
                            )}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`text-[13px] font-semibold ${
                                item.active || item.done
                                  ? "text-[#F5F4EF]"
                                  : "text-[#B5B7BF]/70"
                              }`}
                            >
                              {item.label}
                            </p>
                            <p className="hidden text-[12px] text-[#B5B7BF]/70 md:block">
                              {item.detail}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <div className="border-t border-white/10 pt-5">
                      <div className="flex items-center gap-2.5 text-[13px] font-medium text-[#F5F4EF]">
                        <span className="flex h-5 w-5 items-center justify-center bg-[#E85336] text-white">
                          <Check className="h-3 w-3" />
                        </span>
                        <span>Email verified</span>
                      </div>
                      <p className="mt-1.5 text-[12px] text-[#B5B7BF]/80">
                        Your passes and checkout contact details stay synced
                        with MongoDB.
                      </p>
                    </div>
                  )}
                </div>

                <ul className="hidden space-y-3 border-t border-white/10 pt-5 text-[12.5px] text-[#B5B7BF] md:block">
                  <li className="flex items-center gap-2.5">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#E85336]" />
                    <span>Instant one-time email verification</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Ticket className="h-3.5 w-3.5 shrink-0 text-[#E85336]" />
                    <span>Confirmed QR passes synced across devices</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#E85336]" />
                    <span>Protected 10-minute seat locks at checkout</span>
                  </li>
                </ul>
              </aside>

              {/* Right Form Workspace */}
              <div className="relative flex flex-col justify-between bg-[#FFFFFF] p-6 sm:p-9 md:col-span-7">
                <button
                  type="button"
                  onClick={() => openSignInModal(false)}
                  aria-label="Close sign in dialog"
                  className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center text-[#767671] transition-colors hover:bg-[#F5F4EF] hover:text-[#191919]"
                >
                  <X className="h-4 w-4" />
                </button>

                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#E85336] uppercase">
                    {mode === "edit-profile"
                      ? "Account settings"
                      : mode === "otp-verify"
                        ? "Step 02 · Verification"
                        : "Step 01 · Sign in"}
                  </p>
                  <h2
                    id="demo-signin-title"
                    className="mt-1.5 pr-8 font-display text-[24px] leading-tight font-bold tracking-tight text-[#191919] sm:text-[26px]"
                  >
                    {mode === "edit-profile"
                      ? "Update attendee details"
                      : mode === "otp-verify"
                        ? isExistingUser
                          ? "Enter verification code"
                          : "Verify & complete profile"
                        : "Sign in with email OTP"}
                  </h2>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#767671]">
                    {mode === "edit-profile"
                      ? "Update your contact details for faster checkout and pass delivery."
                      : mode === "otp-verify"
                        ? statusMessage ||
                          `Enter the 6-digit code sent to ${email}.`
                        : "Enter your email address and we will send a one-time 6-digit code."}
                  </p>

                  {mode === "otp-email" && (
                    <motion.form
                      key="otp-email-form"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      onSubmit={handleEmailStepSubmit}
                      className="mt-6 space-y-5"
                    >
                      <div>
                        <label
                          htmlFor="otp-email-input"
                          className="block text-[12.5px] font-semibold tracking-wide text-[#191919]"
                        >
                          Email address
                        </label>
                        <div className="relative mt-1.5">
                          <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#767671]" />
                          <input
                            id="otp-email-input"
                            type="email"
                            autoFocus
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="aarav@example.com"
                            className="h-11 w-full border border-[#DEDDD7] bg-[#F5F4EF]/65 pr-10 pl-10 text-[14px] text-[#191919] transition-colors placeholder:text-[#767671]/70 focus:border-[#E85336] focus:bg-[#FFFFFF] focus:outline-none"
                          />
                          {/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                            email.trim()
                          ) && (
                            <span
                              aria-hidden="true"
                              className="absolute top-1/2 right-3 flex h-5 w-5 -translate-y-1/2 items-center justify-center bg-[#15171D] text-[#F5F4EF]"
                            >
                              <Check className="h-3 w-3 text-[#E85336]" />
                            </span>
                          )}
                        </div>
                      </div>

                      {error && (
                        <div
                          role="alert"
                          className="flex items-start gap-2.5 border-l-2 border-[#B91C1C] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-medium text-[#B91C1C]"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{error}</span>
                        </div>
                      )}

                      <div className="border-t border-[#DEDDD7] pt-5">
                        <p className="mb-4 text-[12px] leading-relaxed text-[#767671]">
                          New to EVENTRA? We&apos;ll prompt for your name and
                          mobile number right after sending your code.
                        </p>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="group relative inline-flex h-11 w-full items-center justify-center overflow-hidden rounded-[2px] bg-[#15171D] px-5 text-[14px] font-semibold text-[#F5F4EF] transition-transform duration-150 active:scale-[0.99] disabled:opacity-60"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 -translate-x-full bg-[#E85336] transition-transform duration-300 ease-out group-hover:translate-x-0"
                          />
                          <span className="relative z-10 inline-flex items-center gap-2">
                            <span>
                              {submitting ? "Sending OTP..." : "Send OTP"}
                            </span>
                            {!submitting && (
                              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                            )}
                          </span>
                        </button>
                      </div>
                    </motion.form>
                  )}

                  {mode === "otp-verify" && (
                    <motion.form
                      key="otp-verify-form"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      onSubmit={handleVerifyStepSubmit}
                      className="mt-5 space-y-4"
                    >
                      <div className="flex items-center justify-between gap-3 border border-[#DEDDD7] bg-[#F5F4EF]/75 px-3.5 py-2.5 text-[13px]">
                        <div className="flex min-w-0 items-center gap-2">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-[#767671]" />
                          <span className="truncate font-medium text-[#191919]">
                            {email}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMode("otp-email");
                            setOtp("");
                            setError(null);
                            setStatusMessage(null);
                            setCooldownSeconds(0);
                          }}
                          className="shrink-0 text-[12.5px] font-semibold text-[#E85336] hover:underline"
                        >
                          Change
                        </button>
                      </div>

                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <label
                            htmlFor="otp-code-input"
                            className="block text-[12.5px] font-semibold text-[#191919]"
                          >
                            6-digit verification code
                          </label>
                          <span className="text-[11.5px] text-[#767671]">
                            Expires in {expiresInMinutes}m
                          </span>
                        </div>
                        <OtpDigitInputs
                          value={otp}
                          onChange={setOtp}
                          disabled={submitting}
                          autoFocus
                        />
                      </div>

                      {!isExistingUser && (
                        <div className="space-y-3.5 border-t border-[#DEDDD7] pt-4">
                          <p className="text-[11.5px] font-semibold tracking-wider text-[#767671] uppercase">
                            Complete your attendee profile
                          </p>

                          <div>
                            <label
                              htmlFor="otp-name"
                              className="block text-[12.5px] font-medium text-[#191919]"
                            >
                              Full name
                            </label>
                            <div className="relative mt-1">
                              <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#767671]" />
                              <input
                                id="otp-name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Aarav Mehta"
                                className="h-11 w-full border border-[#DEDDD7] bg-[#F5F4EF]/65 pr-3 pl-10 text-[14px] text-[#191919] transition-colors focus:border-[#E85336] focus:bg-[#FFFFFF] focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="otp-phone"
                                className="block text-[12.5px] font-medium text-[#191919]"
                              >
                                Mobile number
                              </label>
                              <div className="relative mt-1">
                                <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#767671]" />
                                <input
                                  id="otp-phone"
                                  type="tel"
                                  value={phone}
                                  onChange={(e) => setPhone(e.target.value)}
                                  placeholder="+91 98765 43210"
                                  className="h-11 w-full border border-[#DEDDD7] bg-[#F5F4EF]/65 pr-3 pl-10 text-[14px] text-[#191919] transition-colors focus:border-[#E85336] focus:bg-[#FFFFFF] focus:outline-none"
                                />
                              </div>
                            </div>

                            <div>
                              <label
                                htmlFor="otp-city"
                                className="block text-[12.5px] font-medium text-[#191919]"
                              >
                                Preferred city
                              </label>
                              <div className="relative mt-1">
                                <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#767671]" />
                                <select
                                  id="otp-city"
                                  value={city}
                                  onChange={(e) => setCity(e.target.value)}
                                  className="h-11 w-full border border-[#DEDDD7] bg-[#F5F4EF]/65 pr-3 pl-10 text-[14px] text-[#191919] transition-colors focus:border-[#E85336] focus:bg-[#FFFFFF] focus:outline-none"
                                >
                                  {CITIES.map((c) => (
                                    <option key={c} value={c}>
                                      {c}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {error && (
                        <div
                          role="alert"
                          className="flex items-start gap-2.5 border-l-2 border-[#B91C1C] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-medium text-[#B91C1C]"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{error}</span>
                        </div>
                      )}

                      <div className="space-y-4 border-t border-[#DEDDD7] pt-4">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="text-[#767671]">
                            Didn&apos;t receive the code?
                          </span>
                          <button
                            type="button"
                            disabled={cooldownSeconds > 0 || submitting}
                            onClick={() => sendOtpRequest(email, true)}
                            className="font-semibold text-[#E85336] hover:underline disabled:cursor-not-allowed disabled:text-[#767671] disabled:no-underline"
                          >
                            {cooldownSeconds > 0
                              ? `Resend OTP in ${cooldownSeconds}s`
                              : "Resend OTP"}
                          </button>
                        </div>

                        <button
                          type="submit"
                          disabled={submitting}
                          className="group relative inline-flex h-11 w-full items-center justify-center overflow-hidden rounded-[2px] bg-[#E85336] px-5 text-[14px] font-semibold text-white transition-transform duration-150 active:scale-[0.99] disabled:opacity-60"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 -translate-x-full bg-[#15171D] transition-transform duration-300 ease-out group-hover:translate-x-0"
                          />
                          <span className="relative z-10 inline-flex items-center gap-2">
                            <span>
                              {submitting
                                ? "Verifying..."
                                : isExistingUser
                                  ? "Verify & Sign in"
                                  : "Verify & Create Account"}
                            </span>
                            {!submitting && (
                              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                            )}
                          </span>
                        </button>
                      </div>
                    </motion.form>
                  )}

                  {mode === "edit-profile" && (
                    <form
                      onSubmit={handleProfileEditSubmit}
                      className="mt-5 space-y-4"
                    >
                      <div>
                        <label
                          htmlFor="demo-name"
                          className="block text-[12.5px] font-semibold text-[#191919]"
                        >
                          Full name
                        </label>
                        <div className="relative mt-1.5">
                          <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#767671]" />
                          <input
                            id="demo-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Aarav Mehta"
                            className="h-11 w-full border border-[#DEDDD7] bg-[#F5F4EF]/65 pr-3 pl-10 text-[14px] text-[#191919] transition-colors focus:border-[#E85336] focus:bg-[#FFFFFF] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="demo-email"
                            className="block text-[12.5px] font-semibold text-[#191919]"
                          >
                            Verified email
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setMode("otp-email");
                              setEmail("");
                              setOtp("");
                              setError(null);
                              setStatusMessage(null);
                            }}
                            className="text-[12px] font-semibold text-[#E85336] hover:underline"
                          >
                            Switch email via OTP
                          </button>
                        </div>
                        <div className="relative mt-1.5">
                          <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#767671]" />
                          <input
                            id="demo-email"
                            type="email"
                            readOnly
                            value={email}
                            className="h-11 w-full cursor-not-allowed border border-[#DEDDD7] bg-[#F5F4EF] pr-3 pl-10 text-[14px] text-[#767671] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="demo-phone"
                            className="block text-[12.5px] font-semibold text-[#191919]"
                          >
                            Mobile number
                          </label>
                          <div className="relative mt-1.5">
                            <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#767671]" />
                            <input
                              id="demo-phone"
                              type="tel"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="+91 98765 43210"
                              className="h-11 w-full border border-[#DEDDD7] bg-[#F5F4EF]/65 pr-3 pl-10 text-[14px] text-[#191919] transition-colors focus:border-[#E85336] focus:bg-[#FFFFFF] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="demo-city"
                            className="block text-[12.5px] font-semibold text-[#191919]"
                          >
                            Preferred city
                          </label>
                          <div className="relative mt-1.5">
                            <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#767671]" />
                            <select
                              id="demo-city"
                              value={city}
                              onChange={(e) => setCity(e.target.value)}
                              className="h-11 w-full border border-[#DEDDD7] bg-[#F5F4EF]/65 pr-3 pl-10 text-[14px] text-[#191919] transition-colors focus:border-[#E85336] focus:bg-[#FFFFFF] focus:outline-none"
                            >
                              {CITIES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      {error && (
                        <div
                          role="alert"
                          className="flex items-start gap-2.5 border-l-2 border-[#B91C1C] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-medium text-[#B91C1C]"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{error}</span>
                        </div>
                      )}

                      <div className="border-t border-[#DEDDD7] pt-4">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="h-11 w-full rounded-[4px] bg-[#E85336] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#d3462b] disabled:opacity-60"
                        >
                          {submitting ? "Saving..." : "Save details"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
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
              aria-label="Member profile and saved passes"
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
                      Sign in with email OTP to auto-fill checkout and view your
                      saved passes.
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

                {/* Saved Passes */}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-display text-[15px] font-bold text-[#191919]">
                      Saved Passes ({savedTickets.length})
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
                        Select seats for any event and confirm a booking at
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
                                {pass.referenceCode} &middot; CONFIRMED PASS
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
                                if (!res.ok && !res.notFound) {
                                  setPassNotice(
                                    res.errorMessage ||
                                      "Could not cancel pass on server."
                                  );
                                  return;
                                }
                                removeDemoBooking(pass.id);
                              }}
                              aria-label="Cancel saved pass"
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
