import { PLACES } from "./places";
import type { PlanStop } from "../types";

/** The weekend this scooty plan is written for. */
export const TRIP_START = "Saturday 12 December 2026";
export const TRIP_END = "Sunday 13 December 2026";

/** Suggested scooty order for Sat 12 Dec and Sun 13 Dec, back by 6:00 PM. */
export const PLAN_STOPS: readonly PlanStop[] = [
  {
    time: "10:45 AM",
    day: "sat",
    placeId: "stfrancis",
    title: "St. Francis Church",
    detail: "Not open tomorrow.",
    status: "Shuts 1 PM · closed Sun",
    statusTone: "warning",
  },
  {
    time: "11:30 AM",
    day: "sat",
    placeId: "santacruz",
    title: "Santa Cruz Basilica",
    detail: "Shuts 1–3 PM",
  },
  {
    time: "12:15 PM",
    day: "sat",
    placeId: "kayees",
    title: "Biryani at Kayees Rahmathulla Cafe",
    detail: "Go early; mutton can run out by 1 PM. Nooriya is the backup.",
  },
  {
    time: "1:30 PM",
    day: "sat",
    placeId: "palace",
    title: "Mattancherry Palace and Jew Town lanes",
    detail: "Open until 5 PM. Synagogue is shut today. Coffee at Mocha Art Café.",
  },
  {
    time: "3:45 PM",
    day: "sat",
    placeId: "ipm",
    title: "Indo-Portuguese Museum",
    detail: "Last chance.",
    status: "Open till 6 PM · closed Sun",
  },
  {
    time: "5:00 PM",
    day: "sat",
    placeId: "kathakali",
    title: "Fishing nets, then Kathakali make-up",
    detail: "Sunset about 6:05 PM. Show 6–7 PM, ₹600; it competes with the sunset. The harbour hop below is the alternative.",
  },
  {
    time: "6:05 PM",
    day: "sat",
    placeId: "wm-fortkochi",
    title: "Optional: Water Metro sunset harbour hop",
    detail:
      "Park the scooty at AZZA or in Fort Kochi. AC electric boat to High Court on Marine Drive and back around sunset. Buy a QR ticket in the Kochi1 app. No scooty on board.",
    status: "Optional · instead of the show",
    statusTone: "info",
  },
  {
    time: "7:30 PM",
    day: "sat",
    placeId: "fusion",
    title: "Seafood dinner at Fusion Bay",
    detail: "Open 1–10 PM. Seagull is the waterside alternative.",
  },
  {
    time: "8:00 AM",
    day: "sun",
    placeId: "srikrishna",
    title: "Breakfast at Sri Krishna Café",
    detail: "Or Vijaya Lakshmi Bhavan from 7 AM. Rawal Lassi Joint is open until noon.",
  },
  {
    time: "10:00 AM",
    day: "sun",
    placeId: "synagogue",
    title: "Paradesi Synagogue",
    detail: "Closed yesterday. Barefoot inside.",
    status: "Open 10 AM–6 PM",
  },
  {
    time: "11:00 AM",
    day: "sun",
    placeId: "marine",
    title: "Ride to Ernakulam, Marine Drive walk",
    detail: "About 25 min each way",
  },
  {
    time: "12:15 PM",
    day: "sun",
    placeId: "grand",
    title: "Kerala meals at Grand Pavilion",
    detail: "Listed 12–3:30 PM.",
  },
  {
    time: "2:15 PM",
    day: "sun",
    placeId: "nettoor",
    title: "Toddy and fish at Nettoor Toddy Shop",
    detail: "Open until 8 PM. Cash only. Go easy on the toddy; you are riding.",
  },
  {
    time: "4:30 PM",
    day: "sun",
    placeId: "kashi",
    title: "Ride back, coffee and cake",
    detail: "Kashi Art Cafe or Pandhal Café & Deli",
  },
  {
    time: "5:45 PM",
    day: "sun",
    placeId: "azza",
    title: "Back at AZZA with the scooty",
    detail: "Leave for COK around 7:30 PM; about 39 km, usually 1 to 1.5 hours by cab.",
    status: "6:00 PM stop",
    statusTone: "warning",
  }
];

export const PLAN_LATE_NOTE =
  "If a day runs late: Saturday, drop the museum or the Kathakali show; Sunday, skip the Marine Drive walk and the last coffee.";

export const PLAN_SOURCE_NOTE =
  "Hours and coordinates come from the verified Kochi place directory. Grand Pavilion and Mullapanthal hours come from Zomato and other listings. Ride times are estimates from road routing plus a traffic allowance. Water Metro jetties are the OpenStreetMap stop positions; check the live boat schedule before you go.";

const known = new Set(PLACES.map((place) => place.id));
for (const stop of PLAN_STOPS) {
  if (!known.has(stop.placeId)) {
    throw new Error(`Plan stop has no place: ${stop.placeId}`);
  }
}
