"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Menu, Search, User, X } from "lucide-react";
import { DemoAccountModals } from "@/components/auth/DemoAccountModals";
import { useBookingStore } from "@/store/bookingStore";
import { useDemoAuthStore } from "@/store/demoAuthStore";

const NAV_CATEGORIES = [
  { label: "Music", href: "/events?category=Music", value: "Music" },
  { label: "Sports", href: "/events?category=Sports", value: "Sports" },
  { label: "Comedy", href: "/events?category=Comedy", value: "Comedy" },
  { label: "Festivals", href: "/events?category=Festivals", value: "Festivals" },
  { label: "Live shows", href: "/events?category=Live+shows", value: "Live shows" },
];

export function SiteNavbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("All Cities");

  const selectedSeatIds = useBookingStore((s) => s.selectedSeatIds);
  const selectedEventId = useBookingStore((s) => s.selectedEventId);
  const selectedShowId = useBookingStore((s) => s.selectedShowId);

  const user = useDemoAuthStore((s) => s.user);
  const savedTicketsCount = useDemoAuthStore((s) => s.savedTickets.length);
  const openSignInModal = useDemoAuthStore((s) => s.openSignInModal);
  const openAccountDrawer = useDemoAuthStore((s) => s.openAccountDrawer);

  const hasSelection =
    selectedSeatIds.length > 0 && selectedEventId && selectedShowId;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (city !== "All Cities") params.set("city", city);
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(`/events${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#DEDDD7] bg-[#F5F4EF]/95 backdrop-blur-sm">
      <div className="site-container flex h-[72px] items-center justify-between gap-6">
        <div className="flex items-center gap-8 lg:gap-10">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2.5 font-display text-[17px] font-bold tracking-[0.12em] text-[#191919] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85336]"
          >
            <span className="h-2.5 w-2.5 bg-[#E85336]" />
            <span>EVENTRA</span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-[14px] font-medium text-[#767671] lg:flex"
          >
            <Link
              href="/events"
              className={`py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85336] ${
                pathname === "/events"
                  ? "font-semibold text-[#191919]"
                  : "text-[#191919] hover:text-[#E85336]"
              }`}
            >
              Explore events
            </Link>
            {NAV_CATEGORIES.map((cat) => (
              <Link
                key={cat.label}
                href={cat.href}
                className="py-1 transition-colors hover:text-[#191919] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85336]"
              >
                {cat.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-4 sm:gap-5">
          <label className="hidden items-center md:flex">
            <span className="sr-only">City selector</span>
            <select
              value={city}
              onChange={(e) => {
                const nextCity = e.target.value;
                setCity(nextCity);
                const params = new URLSearchParams();
                if (nextCity !== "All Cities") params.set("city", nextCity);
                router.push(
                  `/events${params.toString() ? `?${params.toString()}` : ""}`
                );
              }}
              className="h-10 border-b border-[#DEDDD7] bg-transparent pr-2 text-[14px] font-medium text-[#191919] focus:border-[#E85336] focus:outline-none"
            >
              <option value="All Cities">All cities</option>
              <option value="Bengaluru">Bengaluru</option>
              <option value="Mumbai">Mumbai</option>
              <option value="Goa">Goa</option>
              <option value="New Delhi">New Delhi</option>
              <option value="Hyderabad">Hyderabad</option>
              <option value="Pune">Pune</option>
            </select>
          </label>

          {searchOpen ? (
            <form
              onSubmit={handleSearchSubmit}
              className="hidden items-center gap-2 sm:flex"
            >
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search events or venues..."
                autoFocus
                className="h-10 w-48 border-b border-[#191919] bg-transparent text-[14px] text-[#191919] placeholder:text-[#767671] focus:border-[#E85336] focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 px-2 text-[14px] font-semibold text-[#E85336]"
              >
                Go
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="inline-flex h-10 w-8 items-center justify-center text-[#767671] hover:text-[#191919]"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search events"
              className="hidden h-10 items-center gap-1.5 text-[14px] font-medium text-[#767671] transition-colors hover:text-[#191919] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85336] sm:inline-flex"
            >
              <Search className="h-4 w-4" />
              <span className="hidden xl:inline">Search</span>
            </button>
          )}

          <Link
            href={hasSelection ? "/checkout" : "/events"}
            className={`inline-flex h-10 items-center text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E85336] ${
              hasSelection
                ? "rounded-[4px] bg-[#E85336] px-4 text-white hover:bg-[#d3462b]"
                : "text-[#191919] hover:text-[#E85336]"
            }`}
          >
            {hasSelection
              ? `Selection (${selectedSeatIds.length})`
              : "Selection"}
          </Link>

          {user ? (
            <button
              type="button"
              onClick={() => openAccountDrawer(true)}
              aria-label="Open member account and saved passes"
              className="group hidden h-9 items-center gap-2 rounded-[2px] border border-[#DEDDD7] bg-[#FFFFFF] pr-3 pl-1.5 text-[13px] font-semibold text-[#191919] transition-all duration-200 hover:border-[#15171D] active:scale-[0.98] sm:inline-flex"
            >
              <span className="relative flex h-6 w-6 items-center justify-center bg-[#15171D] font-display text-[11px] font-bold text-[#F5F4EF] transition-colors duration-200 group-hover:bg-[#E85336]">
                {user.name.trim().charAt(0).toUpperCase() || "M"}
              </span>
              <span className="max-w-[90px] truncate">
                {user.name.split(" ")[0]}
              </span>
              {savedTicketsCount > 0 && (
                <span className="bg-[#F5F4EF] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#E85336]">
                  {savedTicketsCount}
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openSignInModal(true)}
              className="group relative hidden h-9 items-center overflow-hidden rounded-[2px] bg-[#15171D] px-4 text-[13px] font-semibold text-[#F5F4EF] transition-transform duration-150 active:scale-[0.98] sm:inline-flex"
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 -translate-x-full bg-[#E85336] transition-transform duration-300 ease-out group-hover:translate-x-0"
              />
              <span className="relative z-10 inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 bg-[#E85336] transition-colors duration-300 group-hover:bg-[#FFFFFF]" />
                <span>Sign in</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#B5B7BF] transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-white" />
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center text-[#191919] lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#DEDDD7] bg-[#F5F4EF] py-5 lg:hidden">
          <div className="site-container space-y-5">
            <form onSubmit={handleSearchSubmit} className="flex gap-3">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search events or cities..."
                className="min-h-[44px] flex-1 border-b border-[#DEDDD7] bg-transparent py-2 text-[15px] text-[#191919] focus:border-[#E85336] focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-[4px] bg-[#E85336] px-5 text-[14px] font-semibold text-white"
              >
                Search
              </button>
            </form>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
              <Link
                href="/events"
                onClick={() => setMobileOpen(false)}
                className="py-2 font-semibold text-[#191919]"
              >
                Explore events
              </Link>
              {NAV_CATEGORIES.map((cat) => (
                <Link
                  key={cat.label}
                  href={cat.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-2 text-[#767671] hover:text-[#191919]"
                >
                  {cat.label}
                </Link>
              ))}
            </div>
            <div className="border-t border-[#DEDDD7] pt-3">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAccountDrawer(true);
                  }}
                  className="inline-flex h-10 items-center gap-2 text-[14px] font-semibold text-[#191919]"
                >
                  <User className="h-4 w-4 text-[#E85336]" />
                  <span>
                    {user.name} ({savedTicketsCount} passes)
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openSignInModal(true);
                  }}
                  className="inline-flex h-10 items-center rounded-[4px] bg-[#191919] px-4 text-[13.5px] font-semibold text-white"
                >
                  Sign in to save tickets
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <DemoAccountModals />
    </header>
  );
}
