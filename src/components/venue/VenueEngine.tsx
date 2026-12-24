"use client";

import type { GraphicsQuality } from "@/types/booking";
import type { EventTheme } from "@/types/event";
import type { GeneratedSectionSummary, SeatData } from "@/types/seat";
import type { ShowTicketCategory } from "@/types/show";
import type { VenueConfiguration } from "@/types/venue";
import { FieldConfiguration } from "./FieldConfiguration";
import { InstancedSeats } from "./InstancedSeats";
import { LiveAudience } from "./LiveAudience";
import { SeatingTiers } from "./SeatingTiers";
import { StadiumGeometry } from "./StadiumGeometry";
import { StageConfiguration } from "./StageConfiguration";
import { VenueLighting } from "./VenueLighting";

interface VenueEngineProps {
  venue: VenueConfiguration;
  theme: EventTheme;
  seats: SeatData[];
  sections: GeneratedSectionSummary[];
  categories: ShowTicketCategory[];
  quality: GraphicsQuality;
}

export function VenueEngine({
  venue,
  theme,
  seats,
  sections,
  categories,
  quality,
}: VenueEngineProps) {
  return (
    <group name={`venue-engine-${venue.id}`}>
      <VenueLighting venue={venue} theme={theme} quality={quality} />
      <StadiumGeometry venue={venue} />
      <SeatingTiers
        venue={venue}
        sections={sections}
        categories={categories}
      />
      <InstancedSeats seats={seats} categories={categories} />
      <LiveAudience venue={venue} sections={sections} theme={theme} />
      <StageConfiguration venue={venue} theme={theme} />
      <FieldConfiguration venue={venue} theme={theme} />
    </group>
  );
}
