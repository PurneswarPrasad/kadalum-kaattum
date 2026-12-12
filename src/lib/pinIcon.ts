import L from "leaflet";
import { CATEGORY_META } from "../data/categories";
import type { Place } from "../types";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function teardrop(color: string, glyph: string, width: number, height: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 36 46" aria-hidden="true">
    <path fill="${color}" stroke="#ffffff" stroke-width="2" d="M18 44.2c.4-.6 4.6-7.2 8.2-12.2C30.6 26.4 33 22.2 33 17.6 33 9.4 26.2 2.8 18 2.8S3 9.4 3 17.6c0 4.6 2.4 8.8 6.8 14.4 3.6 5 7.8 11.6 8.2 12.2z"/>
    ${glyph}
  </svg>`;
}

const BOAT_GLYPH = `<g fill="#ffffff">
    <path d="M18.7 12.1 23.6 18.4h-4.9V12.1z"/>
    <path d="M17.35 11.5h1.3V19.7h-1.3z"/>
    <path d="M10.4 19.6h15.2c.3 0 .5.3.4.6l-1.6 3.2a1.9 1.9 0 0 1-1.7 1H13.3a1.9 1.9 0 0 1-1.7-1l-1.6-3.2c-.1-.3.1-.6.4-.6z"/>
  </g>`;

function glyphFor(place: Place, color: string): { markup: string; width: number; height: number } {
  if (place.category === "Water Metro") {
    return { markup: teardrop(color, BOAT_GLYPH, 34, 44), width: 34, height: 44 };
  }
  if (place.category === "Base") {
    const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="54" viewBox="0 0 44 54" aria-hidden="true">
      <path fill="${color}" stroke="#ffffff" stroke-width="2.25" d="M22 52c.5-.7 5.4-8.4 9.6-14.2C37 30.8 40 25.6 40 20.4 40 10.6 31.8 3.2 22 3.2S4 10.6 4 20.4c0 5.2 3 10.4 8.4 17.4C16.6 43.6 21.5 51.3 22 52z"/>
      <path fill="#ffffff" d="M22 14.2 13.6 21v9.2h5.1v-4.6h6.6V30.2H30.4V21z"/>
    </svg>`;
    return { markup, width: 44, height: 54 };
  }
  const letter = CATEGORY_META[place.category].letter;
  const markup = teardrop(
    color,
    `<text x="18" y="19" text-anchor="middle" dominant-baseline="middle" fill="#ffffff" font-family="Outfit, system-ui, sans-serif" font-size="13" font-weight="700">${letter}</text>`,
    34,
    44,
  );
  return { markup, width: 34, height: 44 };
}

export function createPinIcon(place: Place, selected: boolean): L.DivIcon {
  const meta = CATEGORY_META[place.category];
  const home = place.category === "Base";
  const { markup, width, height } = glyphFor(place, meta.color);
  const html = `<div class="pin${selected ? " is-selected" : ""}${home ? " is-home" : ""}">
    <span class="pin-label">${escapeHtml(place.name)}</span>
    ${markup}
  </div>`;
  return L.divIcon({
    className: "pin-wrap",
    html,
    iconSize: [width, height],
    iconAnchor: [width / 2, height - 2],
  });
}
