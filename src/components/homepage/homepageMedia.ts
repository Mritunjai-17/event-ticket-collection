import type { EventCategory } from "@/types/event";

export interface HomepageEventMedia {
  src: string;
  alt: string;
  aspect: "16:9" | "4:3";
}

export const HOMEPAGE_MEDIA_BY_EVENT_ID: Record<string, HomepageEventMedia> = {
  "evt-nova": {
    src: "/images/homepage/nova-afterlight.jpg",
    alt: "NOVA Afterlight World Tour inside Horizon Dome with towering cobalt and violet kinetic monolith stage and cheering arena audience",
    aspect: "16:9",
  },
  "evt-apex": {
    src: "/images/homepage/apex-finals.jpg",
    alt: "Apex Continental Finals 2027 football match under bright white stadium floodlights inside packed Sovereign Stadium",
    aspect: "16:9",
  },
  "evt-solaris": {
    src: "/images/homepage/solaris-festival.jpg",
    alt: "Solaris Sound and Art Festival coastal open-air stage washed in warm dusk orange and coral lighting with crowd",
    aspect: "16:9",
  },
  "evt-kiran": {
    src: "/images/homepage/kiran-comedy.jpg",
    alt: "Kiran Desai Unscripted Nights intimate stand-up comedy theater stage lit by a warm overhead spotlight on a standing microphone",
    aspect: "4:3",
  },
  "evt-pulse": {
    src: "/images/homepage/pulse-symphony.jpg",
    alt: "Pulse Symphonic Odyssey 64-piece orchestra paired with patched analog modular synthesizers inside an acoustic hardwood concert hall",
    aspect: "4:3",
  },
  "evt-eclipse": {
    src: "/images/homepage/eclipse-fight.jpg",
    alt: "Eclipse Pro Championship Night championship boxing ring illuminated by dramatic overhead spotlights inside Sovereign Stadium",
    aspect: "4:3",
  },
};

export interface CategoryShowcaseItem {
  category: EventCategory;
  label: string;
  tagline: string;
  imageSrc: string;
  imageAlt: string;
}

export const HOMEPAGE_CATEGORIES: CategoryShowcaseItem[] = [
  {
    category: "Music",
    label: "Music",
    tagline: "Arena headliners & electronic productions",
    imageSrc: "/images/homepage/nova-afterlight.jpg",
    imageAlt: "Arena concert lighting and audience for Music events",
  },
  {
    category: "Sports",
    label: "Sports",
    tagline: "Championship football under floodlights",
    imageSrc: "/images/homepage/apex-finals.jpg",
    imageAlt: "Football stadium pitch under floodlights for Sports events",
  },
  {
    category: "Festivals",
    label: "Festivals",
    tagline: "Dusk-to-midnight outdoor multi-artist showcases",
    imageSrc: "/images/homepage/solaris-festival.jpg",
    imageAlt: "Outdoor dusk music festival stage for Festivals",
  },
  {
    category: "Comedy",
    label: "Comedy",
    tagline: "Live specials in intimate grand halls",
    imageSrc: "/images/homepage/kiran-comedy.jpg",
    imageAlt: "Theater comedy spotlight and microphone for Comedy events",
  },
  {
    category: "Live shows",
    label: "Live shows",
    tagline: "Orchestral ensembles & theatrical staging",
    imageSrc: "/images/homepage/pulse-symphony.jpg",
    imageAlt: "Symphony orchestra and modular synthesizers for Live shows",
  },
  {
    category: "Special events",
    label: "Special events",
    tagline: "Main-card title bouts & marquee nights",
    imageSrc: "/images/homepage/eclipse-fight.jpg",
    imageAlt: "Spotlight boxing ring inside darkened arena for Special events",
  },
];

export const HERO_FEATURED_IDS = ["evt-nova", "evt-apex", "evt-solaris"] as const;

export const FEATURED_VENUE_PREVIEWS = {
  overview: {
    src: "/images/featured/venue-3d-overview.png",
    alt: "Interactive 3D exterior stadium visualization at Horizon Dome showing architectural piers and live stage",
  },
  matrix: {
    src: "/images/featured/venue-3d-matrix.png",
    alt: "Color-coded interactive 3D stadium seating matrix with selectable sections and availability",
  },
};
