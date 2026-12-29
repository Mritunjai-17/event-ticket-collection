import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#DEDDD7] bg-[#F5F4EF] py-12 md:py-16">
      <div className="site-container flex flex-col justify-between gap-8 md:flex-row md:items-end">
        <div className="space-y-2">
          <div className="flex items-center gap-2 font-display text-[15px] font-bold tracking-[0.14em] text-[#191919]">
            <span className="h-2 w-2 bg-[#E85336]" />
            <span>EVENTRA</span>
          </div>
          <p className="max-w-md text-[14px] leading-relaxed text-[#767671]">
            Editorial event discovery and spatial 3D venue seating. Frontend
            demonstration experience.
          </p>
        </div>

        <div className="flex flex-col items-start gap-4 md:items-end">
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-x-8 gap-y-2 text-[14px] font-medium text-[#767671]"
          >
            <Link href="/" className="transition-colors hover:text-[#191919]">
              Home
            </Link>
            <Link
              href="/events"
              className="transition-colors hover:text-[#191919]"
            >
              Explore events
            </Link>
            <Link
              href="/events/nova-afterlight-tour"
              className="transition-colors hover:text-[#191919]"
            >
              Featured show
            </Link>
            <Link
              href="/checkout"
              className="transition-colors hover:text-[#191919]"
            >
              Selection
            </Link>
          </nav>
          <p className="text-[13px] text-[#767671]">
            &copy; 2027 EVENTRA. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
