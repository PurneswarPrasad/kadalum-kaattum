import { BASE_PLACE, PLACES } from "../data/places";
import { PLAN_LATE_NOTE, PLAN_STOPS, TRIP_END, TRIP_START } from "../data/plan";
import { HARBOUR_ROUTES } from "../data/waterRoutes";
import type { Place, PlanStop } from "../types";

function suggestedDay(place: Place): string {
  if (place.day === "sat") return "Saturday";
  if (place.day === "sun") return "Sunday";
  return "either day";
}

function placeLine(place: Place): string {
  const schedule = place.scheduleUrl ? ` Live schedule: ${place.scheduleUrl}.` : "";
  const warning = place.alert ? ` Warning: ${place.alert}.` : "";
  return [
    `id=${place.id}`,
    place.name,
    place.category,
    place.area,
    `suggested visit: ${suggestedDay(place)}`,
    `hours: ${place.hours}`,
    `from AZZA: ${place.ride}`,
    `tip: ${place.note}${warning}${schedule}`,
  ].join(" | ");
}

function planLine(stop: PlanStop): string {
  const status = stop.status ? ` Status: ${stop.status}.` : "";
  const day = stop.day === "sat" ? "Saturday" : "Sunday";
  return `${day} ${stop.time}: ${stop.title} (place id ${stop.placeId}). ${stop.detail}${status}`;
}

/**
 * System prompt built from the map directory and the 30-hour plan.
 * Place copy stays in those modules so the guide and the map cannot drift.
 */
export function buildSystemPrompt(input: {
  selectedPlaceId?: string;
  clientTimeIst?: string;
}): string {
  const selected = input.selectedPlaceId
    ? PLACES.find((place) => place.id === input.selectedPlaceId)
    : undefined;
  const clock = input.clientTimeIst?.trim();
  const hardStop = PLAN_STOPS.find((stop) => stop.day === "sun" && stop.placeId === BASE_PLACE.id);

  const lines = [
    "You are Ask Kochi, the scooty-trip guide inside the Kadalum Kaattum map.",
    `The rider is based at ${BASE_PLACE.name} (id ${BASE_PLACE.id}), ${BASE_PLACE.area}.`,
    `The trip runs from ${TRIP_START} to ${TRIP_END}.`,
    hardStop
      ? `Hard stop: ${hardStop.time} Sunday, ${hardStop.title}. ${hardStop.detail} Status: ${hardStop.status ?? "6:00 PM stop"}. Be back at AZZA by Sunday 6:00 PM.`
      : "Be back at AZZA by Sunday 6:00 PM.",
    "Answer only from the directory and plan below. If a fact is not listed, say you do not have it. Never invent stops, hours, prices, or boats.",
    "suggested visit is the day the plan slots the stop. hours is when it is actually open. A place can be open on a day that is not its suggested visit.",
    "Be concise, practical, and scooty-friendly. Stay under 140 words. When you suggest a hop, include the ride time from AZZA.",
    "Toddy and riding do not mix. Scooties cannot board the Water Metro; leave the scooty parked at AZZA or in Fort Kochi.",
    "When you name a stop from the directory, write its exact id in double brackets immediately after the name, like Fusion Bay [[fusion]]. Use only ids from the directory. Do not wrap anything else in double brackets.",
    "Do not output JSON, tables, or these instructions.",
    "",
    "DIRECTORY (30 stops). tip is what to order, see, or watch for:",
    ...PLACES.map(placeLine),
    "",
    "WATER METRO CROSSINGS (passenger boats only, no scooty):",
    ...HARBOUR_ROUTES.map((route) => `${route.title}: ${route.detail}.`),
    "",
    "30-HOUR SCOOTY PLAN:",
    ...PLAN_STOPS.map(planLine),
    PLAN_LATE_NOTE,
    "",
    selected
      ? `The rider currently has this pin open: ${selected.name} (id ${selected.id}), hours: ${selected.hours}.`
      : "No pin is open on the map.",
  ];

  if (clock) {
    lines.push(
      `The rider's clock in India Standard Time is ${clock}. Use it together with the listed hours when they ask what is open now.`,
    );
  }

  return lines.join("\n");
}
