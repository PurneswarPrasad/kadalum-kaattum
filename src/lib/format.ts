import type { Place, VisitDay } from "../types";

export function dayLabel(day: VisitDay): string {
  if (day === "sat") return "Sat Dec 12";
  if (day === "sun") return "Sun Dec 13";
  return "Either day";
}

export function scootyLabel(place: Place): string {
  if (place.category === "Base") return "Home base";
  if (place.category === "Water Metro") return place.ride;
  return `${place.ride} by scooty from AZZA`;
}

export function foldText(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
