import type { CategoryFilter, DayFilter, Place } from "../types";
import { foldText } from "./format";

export function filterPlaces(
  places: readonly Place[],
  query: string,
  category: CategoryFilter,
  day: DayFilter,
): Place[] {
  const needle = foldText(query.trim());
  return places.filter((place) => {
    if (category !== "All" && place.category !== category) return false;
    if (
      place.category !== "Base" &&
      day !== "all" &&
      place.day !== day &&
      place.day !== "either"
    ) {
      return false;
    }
    if (!needle) return true;
    const haystack = foldText(
      [place.name, place.area, place.category, place.note, place.hours, place.alert ?? ""].join(
        " ",
      ),
    );
    return haystack.includes(needle);
  });
}
