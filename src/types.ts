export type Category =
  | "Base"
  | "Heritage & sights"
  | "Traditional breakfast"
  | "Traditional meals"
  | "Toddy shops"
  | "Cafes & lassi"
  | "Restaurants & seafood"
  | "Water Metro";

export type VisitDay = "sat" | "sun" | "either";

export type DayFilter = "all" | "sat" | "sun";

export type CategoryFilter = "All" | Category;

export type PanelMode = "closed" | "half" | "full";

export type PanelTab = "places" | "plan";

export interface Place {
  id: string;
  name: string;
  category: Category;
  area: string;
  lat: number;
  lng: number;
  ride: string;
  hours: string;
  note: string;
  day: VisitDay;
  alert?: string;
  mapsUrl: string;
  /** Official live page, when the place has one. */
  scheduleUrl?: string;
}

export interface PlanStop {
  time: string;
  day: "sat" | "sun";
  placeId: string;
  title: string;
  detail: string;
  status?: string;
  statusTone?: "warning" | "info";
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatResponse {
  reply: string;
  model: string;
  mentionedPlaceIds: string[];
}

/** Live GPS fix sent to Ask Kochi. Degrees, WGS84. */
export interface UserLocation {
  lat: number;
  lng: number;
}
