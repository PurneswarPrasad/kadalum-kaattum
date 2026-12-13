import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Circle, MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
import { CATEGORY_META } from "../data/categories";
import { BASE_PLACE, PLACES } from "../data/places";
import { HARBOUR_ROUTES } from "../data/waterRoutes";
import { accuracyRadius, type GeoFix } from "../lib/geo";
import { fitPlaces, flyToPlace, flyToUser } from "../lib/mapCamera";
import { createPinIcon } from "../lib/pinIcon";
import type { PanelMode, Place } from "../types";

const OSM_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

interface MapStageProps {
  places: readonly Place[];
  selectedId: string | null;
  focusToken: number;
  fitToken: number;
  baseToken: number;
  panel: PanelMode;
  userFix: GeoFix | null;
  autoFrameToken: number;
  locateToken: number;
  onSelect: (id: string) => void;
  onMap: (map: LeafletMap) => void;
  onBackgroundClick: () => void;
}

function MapBridge({ onMap }: { onMap: (map: LeafletMap) => void }) {
  const map = useMap();
  useEffect(() => {
    onMap(map);
  }, [map, onMap]);
  return null;
}

function Camera({
  places,
  focusId,
  focusToken,
  fitToken,
  baseToken,
  panel,
  userFix,
  autoFrameToken,
  locateToken,
}: {
  places: readonly Place[];
  focusId: string | null;
  focusToken: number;
  fitToken: number;
  baseToken: number;
  panel: PanelMode;
  userFix: GeoFix | null;
  autoFrameToken: number;
  locateToken: number;
}) {
  const map = useMap();
  const didFit = useRef(false);
  const skipOverview = useRef(false);
  const placesRef = useRef(places);
  const userRef = useRef(userFix);
  placesRef.current = places;
  userRef.current = userFix;

  useEffect(() => {
    if (didFit.current || skipOverview.current) return;
    const run = () => {
      if (skipOverview.current || didFit.current) return;
      if (map.getSize().x === 0) return;
      didFit.current = true;
      fitPlaces(map, PLACES, false);
    };
    run();
    if (didFit.current) return;
    const frame = window.requestAnimationFrame(run);
    return () => window.cancelAnimationFrame(frame);
  }, [map]);

  useEffect(() => {
    if (autoFrameToken === 0) return;
    const fix = userRef.current;
    if (!fix) return;
    skipOverview.current = true;
    return flyWhenReady(map, fix.lat, fix.lng);
  }, [map, autoFrameToken]);

  useEffect(() => {
    if (locateToken === 0) return;
    const fix = userRef.current;
    if (!fix) return;
    return flyWhenReady(map, fix.lat, fix.lng);
  }, [map, locateToken]);

  useEffect(() => {
    if (focusToken === 0 || !focusId) return;
    const place = PLACES.find((item) => item.id === focusId);
    if (!place) return;
    flyToPlace(map, place.lat, place.lng);
  }, [map, focusId, focusToken]);

  useEffect(() => {
    if (fitToken === 0) return;
    fitPlaces(map, placesRef.current, true);
  }, [map, fitToken]);

  useEffect(() => {
    if (baseToken === 0) return;
    flyToPlace(map, BASE_PLACE.lat, BASE_PLACE.lng);
  }, [map, baseToken]);

  useEffect(() => {
    const id = window.setTimeout(() => map.invalidateSize(), 280);
    return () => window.clearTimeout(id);
  }, [map, panel]);

  useEffect(() => {
    const onResize = () => map.invalidateSize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [map]);

  return null;
}

function flyWhenReady(map: LeafletMap, lat: number, lng: number): () => void {
  const run = () => {
    if (map.getSize().x === 0) return false;
    flyToUser(map, lat, lng);
    return true;
  };
  if (run()) return () => {};
  const frame = window.requestAnimationFrame(run);
  return () => window.cancelAnimationFrame(frame);
}

const userIcon = L.divIcon({
  className: "user-location",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  html: '<span class="user-dot" aria-hidden="true"><span class="user-dot-pulse"></span><span class="user-dot-core"></span></span>',
});

function UserLocation({ fix }: { fix: GeoFix }) {
  const map = useMap();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!map.getPane("userLocation")) {
      const pane = map.createPane("userLocation");
      pane.style.zIndex = "640";
      pane.style.pointerEvents = "none";
    }
    setReady(true);
  }, [map]);

  if (!ready) return null;

  return (
    <>
      <Circle
        center={[fix.lat, fix.lng]}
        radius={accuracyRadius(fix.accuracy)}
        pane="userLocation"
        interactive={false}
        pathOptions={{
          color: "#1a73e8",
          weight: 1,
          opacity: 0.4,
          fillColor: "#4285f4",
          fillOpacity: 0.14,
          className: "user-accuracy",
        }}
      />
      <Marker
        position={[fix.lat, fix.lng]}
        icon={userIcon}
        pane="userLocation"
        interactive={false}
        keyboard={false}
        zIndexOffset={0}
      />
    </>
  );
}

function BackgroundClick({ onBackgroundClick }: { onBackgroundClick: () => void }) {
  useMapEvents({
    click: () => onBackgroundClick(),
  });
  return null;
}

function Basemap() {
  return (
    <TileLayer url={OSM_TILES} attribution={OSM_ATTR} maxZoom={19} />
  );
}

const HARBOUR_COLOR = CATEGORY_META["Water Metro"].color;

function HarbourRoutes({ places }: { places: readonly Place[] }) {
  const visible = new Set(places.map((place) => place.id));
  const routes = HARBOUR_ROUTES.filter(
    (route) => visible.has(route.fromId) && visible.has(route.toId),
  );
  if (routes.length === 0) return null;

  return (
    <>
      {routes.map((route) => (
        <Polyline
          key={`${route.id}-halo`}
          positions={route.positions as [number, number][]}
          pathOptions={{
            color: "#f7fbfe",
            weight: 6,
            opacity: 0.55,
            dashArray: "8 9",
            lineCap: "round",
            lineJoin: "round",
          }}
          interactive={false}
        />
      ))}
      {routes.map((route) => (
        <Polyline
          key={route.id}
          positions={route.positions as [number, number][]}
          pathOptions={{
            color: HARBOUR_COLOR,
            weight: 2.5,
            opacity: 0.85,
            dashArray: "8 9",
            lineCap: "round",
            lineJoin: "round",
          }}
          bubblingMouseEvents={false}
          eventHandlers={{
            click: (event) => {
              event.target.openTooltip(event.latlng);
            },
          }}
        >
          <Tooltip className="harbour-tip" sticky>
            <span className="harbour-tip-title">{route.title}</span>
            <span className="harbour-tip-meta">{route.detail}</span>
          </Tooltip>
        </Polyline>
      ))}
    </>
  );
}

function PlaceMarker({
  place,
  selected,
  onSelect,
}: {
  place: Place;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const markerRef = useRef<LeafletMarker | null>(null);
  const icon = useMemo(() => createPinIcon(place, selected), [place, selected]);
  const label = `${place.name}, ${place.category}, ${place.area}`;

  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;
    const apply = () => {
      const element = marker.getElement();
      if (!element) return;
      element.setAttribute("role", "button");
      element.setAttribute("aria-label", label);
      element.setAttribute("aria-pressed", selected ? "true" : "false");
    };
    apply();
    const frame = window.requestAnimationFrame(apply);
    return () => window.cancelAnimationFrame(frame);
  }, [icon, label, selected]);

  return (
    <Marker
      ref={markerRef}
      position={[place.lat, place.lng]}
      icon={icon}
      zIndexOffset={selected ? 1000 : place.category === "Base" ? 400 : 0}
      riseOnHover
      keyboard
      eventHandlers={{
        click: () => onSelect(place.id),
      }}
    />
  );
}

export function MapStage(props: MapStageProps) {
  return (
    <MapErrorBoundary>
      <MapCanvas {...props} />
    </MapErrorBoundary>
  );
}

function MapCanvas({
  places,
  selectedId,
  focusToken,
  fitToken,
  baseToken,
  panel,
  userFix,
  autoFrameToken,
  locateToken,
  onSelect,
  onMap,
  onBackgroundClick,
}: MapStageProps) {
  return (
    <div className="map-stage">
      <MapContainer
        center={[BASE_PLACE.lat, BASE_PLACE.lng]}
        zoom={13}
        minZoom={11}
        maxZoom={19}
        zoomControl={false}
        zoomSnap={0}
        zoomDelta={0.5}
        wheelPxPerZoomLevel={70}
        scrollWheelZoom
        touchZoom
        dragging
        doubleClickZoom
        boxZoom={false}
        attributionControl
      >
        <MapBridge onMap={onMap} />
        <BackgroundClick onBackgroundClick={onBackgroundClick} />
        <Basemap />
        <HarbourRoutes places={places} />
        <Camera
          places={places}
          focusId={selectedId}
          focusToken={focusToken}
          fitToken={fitToken}
          baseToken={baseToken}
          panel={panel}
          userFix={userFix}
          autoFrameToken={autoFrameToken}
          locateToken={locateToken}
        />
        {userFix ? <UserLocation fix={userFix} /> : null}
        {places.map((place) => (
          <PlaceMarker
            key={place.id}
            place={place}
            selected={place.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </MapContainer>
    </div>
  );
}

class MapErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="map-error" role="alert">
          <p>The map did not load. Refresh the page to try again.</p>
        </div>
      );
    }
    return this.props.children;
  }
}
