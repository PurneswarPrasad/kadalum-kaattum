/** Dashed harbour crossings drawn while both terminals are on the map. */
export interface HarbourRoute {
  id: string;
  fromId: string;
  toId: string;
  title: string;
  detail: string;
  /** [lat, lng] points that stay on the water. */
  positions: readonly (readonly [number, number])[];
}

/**
 * Fort Kochi ↔ High Court is OSM way 1275386264, the mapped Water Metro
 * track between the two stop positions.
 * Mattancherry ↔ High Court leaves stop node 13460897564, stays in the
 * channel west of Willingdon Island, then joins that same harbour approach.
 */
export const HARBOUR_ROUTES: readonly HarbourRoute[] = [
  {
    id: "fort-kochi-high-court",
    fromId: "wm-fortkochi",
    toId: "wm-highcourt",
    title: "Fort Kochi ↔ High Court",
    detail: "~20–23 min · ₹40",
    positions: [
      [9.968459, 76.243082],
      [9.968949, 76.243283],
      [9.973232, 76.253591],
      [9.981889, 76.269579],
      [9.983553, 76.272158],
      [9.9838611, 76.272697],
    ],
  },
  {
    id: "mattancherry-high-court",
    fromId: "wm-mattancherry",
    toId: "wm-highcourt",
    title: "Mattancherry ↔ High Court",
    detail: "~25–28 min · ₹40",
    positions: [
      [9.9590536, 76.2608391],
      [9.960311, 76.2631],
      [9.9632, 76.2622],
      [9.9656, 76.2582],
      [9.9684, 76.2546],
      [9.9716, 76.2568],
      [9.9768, 76.2645],
      [9.981889, 76.269579],
      [9.983553, 76.272158],
      [9.9838611, 76.272697],
    ],
  },
];
