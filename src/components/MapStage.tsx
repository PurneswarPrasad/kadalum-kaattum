import { Component, useEffect, useMemo, useRef, type ReactNode } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
import { BASE_PLACE, PLACES } from "../data/places";
import { fitPlaces, flyToPlace } from "../lib/mapCamera";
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
}: {
  places: readonly Place[];
  focusId: string | null;
  focusToken: number;
  fitToken: number;
  baseToken: number;
  panel: PanelMode;
}) {
  const map = useMap();
  const didFit = useRef(false);
  const placesRef = useRef(places);
  placesRef.current = places;

  useEffect(() => {
    if (didFit.current) return;
    const run = () => {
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
        <Camera
          places={places}
          focusId={selectedId}
          focusToken={focusToken}
          fitToken={fitToken}
          baseToken={baseToken}
          panel={panel}
        />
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
