import type { EventItem } from "@/types/event";

export const EVENTS: EventItem[] = [
  {
    id: "evt-nova",
    slug: "nova-afterlight-tour",
    title: "NOVA: Afterlight World Tour",
    subtitle: "360° Spatial Audio & Kinetic Light Production",
    category: "Music",
    description:
      "Electronic visionary NOVA brings the Afterlight World Tour to Horizon Dome with a custom 25-meter central monolith, extended catwalk performance deck, and synchronized spatial lighting across the entire bowl.",
    artwork: "/images/events/nova-afterlight.png",
    venueId: "venue-concert-arena",
    venueName: "Horizon Dome",
    city: "Bengaluru",
    organizer: "Meridian Live Presents",
    duration: "2h 45m",
    ageRestriction: "16+ (Under 18 accompanied by guardian)",
    guidelines: [
      "Gates open 90 minutes prior to showtime.",
      "Mobile QR entry only; valid government ID required at gates.",
      "Professional detachable-lens cameras and flash photography are prohibited.",
    ],
    featured: true,
    theme: {
      primary: "#38BDF8",
      secondary: "#4F46E5",
      stageAccent: "#38BDF8",
    },
  },
  {
    id: "evt-apex",
    slug: "apex-continental-finals",
    title: "Apex Continental Finals 2027",
    subtitle: "Championship Title Decider Under Floodlights",
    category: "Sports",
    description:
      "Two undefeated clubs clash in the Apex Continental Finals under Sovereign Stadium's championship floodlights. Enjoy unobstructed 360-degree pitch sightlines from pitchside VIP boxes to panoramic upper tiers.",
    artwork: "/images/events/apex-finals.png",
    venueId: "venue-sports-stadium",
    venueName: "Sovereign Stadium",
    city: "Mumbai",
    organizer: "Continental Athletics Federation",
    duration: "2h 15m (incl. halftime)",
    ageRestriction: "All ages welcome",
    guidelines: [
      "No outside food, beverages, or glass containers.",
      "Clear stadium bags only (max 30cm × 30cm).",
      "Re-entry is not permitted once ticket is scanned.",
    ],
    theme: {
      primary: "#10B981",
      secondary: "#F59E0B",
      stageAccent: "#10B981",
    },
  },
  {
    id: "evt-solaris",
    slug: "solaris-sound-festival",
    title: "Solaris Sound & Art Festival",
    subtitle: "Dusk-to-Midnight Multi-Artist Arena Showcase",
    category: "Festivals",
    description:
      "Four curated live electronic and indie sets converge on a sunset-inspired arena stage, featuring live generative visualizers, dual floor pits, and elevated horizon seating.",
    artwork: "/images/events/solaris-festival.png",
    venueId: "venue-concert-arena",
    venueName: "Horizon Dome",
    city: "Goa",
    organizer: "Solaris Collective",
    duration: "4h 30m",
    ageRestriction: "18+ Only",
    guidelines: [
      "Wristband exchange begins at 16:00 at the North Concourse.",
      "Hearing protection is recommended near floor speaker arrays.",
      "Cashless RFID wristbands accepted at all venue bars.",
    ],
    theme: {
      primary: "#F97316",
      secondary: "#FB7185",
      stageAccent: "#FB7185",
    },
  },
  {
    id: "evt-kiran",
    slug: "kiran-desai-unscripted-nights",
    title: "Kiran Desai: Unscripted Nights",
    subtitle: "Intimate Arena Stand-Up & Live Crowd Recording",
    category: "Comedy",
    description:
      "An all-new 90-minute comedy special recorded live inside Lyric Grand Hall. Intimate orchestra rows and tiered balcony sightlines ensure crystal-clear acoustics from every seat.",
    artwork: "/images/events/kiran-comedy.png",
    venueId: "venue-live-theater",
    venueName: "Lyric Grand Hall",
    city: "New Delhi",
    organizer: "Stagecraft Comedy",
    duration: "1h 45m",
    ageRestriction: "18+ Content Advisory",
    guidelines: [
      "This performance is recorded live—phones must remain locked in pouches.",
      "Doors close strictly 10 minutes before showtime.",
      "No late seating during opening monologue.",
    ],
    theme: {
      primary: "#F59E0B",
      secondary: "#991B1B",
      stageAccent: "#F59E0B",
    },
  },
  {
    id: "evt-pulse",
    slug: "pulse-symphonic-odyssey",
    title: "Pulse Symphonic Odyssey",
    subtitle: "64-Piece Orchestra Meets Analog Synthesizers",
    category: "Live shows",
    description:
      "A rare fusion of orchestral film scores and analog modular synthesis performed in-the-front inside Lyric Grand Hall's acoustically tuned amphitheater.",
    artwork: "/images/events/pulse-symphony.png",
    venueId: "venue-live-theater",
    venueName: "Lyric Grand Hall",
    city: "Hyderabad",
    organizer: "Deccan Philharmonia",
    duration: "2h 10m (20m intermission)",
    ageRestriction: "8+ Welcome",
    guidelines: [
      "Smart casual attire appreciated.",
      "Silence all mobile devices prior to the overture.",
      "Intermission refreshments available on all concourse levels.",
    ],
    theme: {
      primary: "#60A5FA",
      secondary: "#D7C3A0",
      stageAccent: "#60A5FA",
    },
  },
  {
    id: "evt-eclipse",
    slug: "eclipse-pro-fight-night",
    title: "Eclipse Pro Championship Night",
    subtitle: "Five-Bout Main Card & Title Showdown",
    category: "Special events",
    description:
      "Five championship bouts under dramatic overhead stadium spotlights at Sovereign Stadium, engineered for clear 360-degree sightlines into the center arena floor.",
    artwork: "/images/events/eclipse-fight.png",
    venueId: "venue-sports-stadium",
    venueName: "Sovereign Stadium",
    city: "Pune",
    organizer: "Eclipse Combat Sports",
    duration: "3h 30m",
    ageRestriction: "16+ Recommended",
    guidelines: [
      "Undercard begins promptly at 19:00; main card at 20:30.",
      "Flash photography is strictly prohibited.",
      "No outside banners or noisemakers.",
    ],
    theme: {
      primary: "#EF4444",
      secondary: "#94A3B8",
      stageAccent: "#EF4444",
    },
  },
];

export function getEventBySlug(slug: string): EventItem | undefined {
  return EVENTS.find((e) => e.slug === slug);
}

export function getEventById(id: string): EventItem | undefined {
  return EVENTS.find((e) => e.id === id);
}
