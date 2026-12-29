export type EventCategory =
  | "Music"
  | "Festivals"
  | "Sports"
  | "Comedy"
  | "Live shows"
  | "Special events";

export interface EventTheme {
  primary: string;
  secondary: string;
  stageAccent: string;
}

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: EventCategory;
  description: string;
  artwork: string;
  venueId: string;
  venueName: string;
  city: string;
  organizer: string;
  duration: string;
  ageRestriction: string;
  guidelines: string[];
  featured?: boolean;
  theme: EventTheme;
}
