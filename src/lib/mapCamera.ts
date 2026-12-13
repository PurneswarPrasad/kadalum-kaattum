import L from "leaflet";
import type { Place } from "../types";

function motionDuration(seconds: number): number {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : seconds;
}

function topBarSpace(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--topbar-space");
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : 150;
}

function drawerWidth(): number {
  const mobile = window.matchMedia("(max-width: 959px)").matches;
  if (mobile) return 0;
  const mode = document.querySelector(".sheet")?.getAttribute("data-mode");
  return mode && mode !== "closed" ? 396 : 0;
}

/** Pan so the pin sits in the map area that is not covered by the card or the drawer. */
export function flyToPlace(map: L.Map, lat: number, lng: number): void {
  const zoom = Math.min(18, Math.max(map.getZoom(), 16));
  const size = map.getSize();
  const mobile = window.matchMedia("(max-width: 959px)").matches;
  const topBar = topBarSpace();
  const drawerW = drawerWidth();

  let desiredX: number;
  let desiredY: number;
  if (mobile) {
    const popupH = 250;
    desiredX = size.x / 2;
    desiredY = topBar + Math.max(48, (size.y - topBar - popupH) / 2);
  } else {
    const popupW = 400;
    const span = Math.max(80, size.x - drawerW - popupW);
    desiredX = popupW + span / 2;
    desiredY = Math.max(topBar + 40, size.y * 0.46);
  }

  desiredX = Math.max(32, Math.min(size.x - drawerW - 32, desiredX));
  desiredY = Math.max(topBar + 24, Math.min(size.y - 48, desiredY));

  const pinPoint = map.project(L.latLng(lat, lng), zoom);
  const centerPoint = pinPoint
    .add(L.point(size.x / 2, size.y / 2))
    .subtract(L.point(desiredX, desiredY));
  map.flyTo(map.unproject(centerPoint, zoom), zoom, {
    duration: motionDuration(0.7),
    easeLinearity: 0.25,
  });
}

/** Center the visible map on the rider at street zoom, clear of the sheet and drawer. */
export function flyToUser(map: L.Map, lat: number, lng: number): void {
  const zoom = 15;
  const size = map.getSize();
  if (size.x === 0 || size.y === 0) return;

  const mobile = window.matchMedia("(max-width: 959px)").matches;
  const topBar = topBarSpace();
  const drawerW = drawerWidth();
  const mode = document.querySelector(".sheet")?.getAttribute("data-mode");

  let desiredX: number;
  let desiredY: number;
  if (mobile) {
    const covered =
      mode === "half" ? Math.round(window.innerHeight * 0.42) : mode === "full" ? Math.round(size.y * 0.55) : 24;
    desiredX = size.x / 2;
    desiredY = topBar + Math.max(48, (size.y - topBar - covered) / 2);
  } else {
    desiredX = Math.max(80, (size.x - drawerW) / 2);
    desiredY = Math.max(topBar + 24, size.y * 0.48);
  }

  desiredX = Math.max(32, Math.min(size.x - drawerW - 32, desiredX));
  desiredY = Math.max(topBar + 24, Math.min(size.y - 48, desiredY));

  const point = map.project(L.latLng(lat, lng), zoom);
  const centerPoint = point.add(L.point(size.x / 2, size.y / 2)).subtract(L.point(desiredX, desiredY));
  map.flyTo(map.unproject(centerPoint, zoom), zoom, {
    duration: motionDuration(0.85),
    easeLinearity: 0.25,
  });
}

export function fitPlaces(map: L.Map, places: readonly Place[], animate: boolean): void {
  if (places.length === 0 || map.getSize().x === 0) return;
  const only = places.length === 1 ? places[0] : undefined;
  if (only) {
    flyToPlace(map, only.lat, only.lng);
    return;
  }

  const mobile = window.matchMedia("(max-width: 959px)").matches;
  const mode = document.querySelector(".sheet")?.getAttribute("data-mode");
  const padTop = Math.max(24, topBarSpace() + 12);
  const padRight = !mobile && mode !== "closed" ? 420 : 188;
  const padBottom =
    mobile && mode === "half" ? Math.round(window.innerHeight * 0.42) + 16 : 48;
  const bounds = L.latLngBounds(places.map((place) => [place.lat, place.lng]));
  map.fitBounds(bounds, {
    paddingTopLeft: L.point(22, padTop),
    paddingBottomRight: L.point(padRight, padBottom),
    maxZoom: 16,
    animate: animate && motionDuration(1) > 0,
  });
}
