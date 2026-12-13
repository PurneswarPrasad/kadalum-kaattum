import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";
import { AskKochi } from "./components/AskKochi";
import { MapStage } from "./components/MapStage";
import { MapTools } from "./components/MapTools";
import { PlacePanel } from "./components/PlacePanel";
import { PlacePopup } from "./components/PlacePopup";
import { TopBar } from "./components/TopBar";
import { BASE_PLACE, PLACES, placeById } from "./data/places";
import { filterPlaces } from "./lib/filterPlaces";
import { formatDistance, haversineMeters, isNearKochi } from "./lib/geo";
import { isMobileLayout } from "./lib/layout";
import { useLiveLocation } from "./lib/useLiveLocation";
import type { CategoryFilter, DayFilter, PanelMode, PanelTab, PlanStop } from "./types";

export default function App() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [day, setDay] = useState<DayFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusToken, setFocusToken] = useState(0);
  const [fitToken, setFitToken] = useState(0);
  const [baseToken, setBaseToken] = useState(0);
  const [tab, setTab] = useState<PanelTab>("places");
  const [panel, setPanel] = useState<PanelMode>("half");
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [nearMe, setNearMe] = useState(false);
  const [autoFrameToken, setAutoFrameToken] = useState(0);
  const [locateToken, setLocateToken] = useState(0);
  const { status: locationStatus, fix, request: requestLocation } = useLiveLocation();
  const didFrame = useRef(false);
  const nearMeLocked = useRef(false);
  const pendingNear = useRef(false);

  const distanceMeters = useMemo(() => {
    if (!fix) return null;
    const meters = new Map<string, number>();
    for (const place of PLACES) {
      meters.set(place.id, haversineMeters(fix, { lat: place.lat, lng: place.lng }));
    }
    return meters;
  }, [fix]);

  const distances = useMemo(() => {
    if (!distanceMeters) return null;
    const labels = new Map<string, string>();
    for (const [id, meters] of distanceMeters) labels.set(id, formatDistance(meters));
    return labels;
  }, [distanceMeters]);

  const filtered = useMemo(() => {
    const matches = filterPlaces(PLACES, query, category, day);
    if (!nearMe || !distanceMeters) return matches;
    return [...matches].sort(
      (a, b) => (distanceMeters.get(a.id) ?? 0) - (distanceMeters.get(b.id) ?? 0),
    );
  }, [query, category, day, nearMe, distanceMeters]);

  useEffect(() => {
    if (!fix || didFrame.current) return;
    didFrame.current = true;
    if (isNearKochi(fix)) setAutoFrameToken((token) => token + 1);
  }, [fix]);

  useEffect(() => {
    if (!fix) return;
    if (pendingNear.current) {
      pendingNear.current = false;
      nearMeLocked.current = true;
      setNearMe(true);
      return;
    }
    if (nearMeLocked.current) return;
    if (isNearKochi(fix)) setNearMe(true);
  }, [fix]);

  const selectionHidden =
    selectedId !== null && !filtered.some((place) => place.id === selectedId);
  if (selectionHidden) setSelectedId(null);

  const selected = selectionHidden
    ? null
    : (filtered.find((place) => place.id === selectedId) ?? null);
  const selectedIndex = selected
    ? filtered.findIndex((place) => place.id === selected.id)
    : -1;

  const selectPlace = useCallback((id: string) => {
    setSelectedId(id);
    setFocusToken((token) => token + 1);
    if (isMobileLayout()) setPanel("closed");
  }, []);

  const openPlanStop = useCallback((stop: PlanStop) => {
    setQuery("");
    setCategory("All");
    setDay(stop.day);
    setSelectedId(stop.placeId);
    setFocusToken((token) => token + 1);
    if (isMobileLayout()) setPanel("closed");
  }, []);

  const step = useCallback(
    (delta: number) => {
      if (filtered.length < 2) return;
      const current = filtered.findIndex((place) => place.id === selectedId);
      const start = current >= 0 ? current : 0;
      const next = (start + delta + filtered.length) % filtered.length;
      const place = filtered[next];
      if (!place) return;
      selectPlace(place.id);
    },
    [filtered, selectedId, selectPlace],
  );

  const centerBase = useCallback(() => {
    if (filtered.some((place) => place.id === BASE_PLACE.id)) {
      selectPlace(BASE_PLACE.id);
      return;
    }
    setBaseToken((token) => token + 1);
  }, [filtered, selectPlace]);

  const resetFilters = useCallback(() => {
    setQuery("");
    setCategory("All");
    setDay("all");
  }, []);

  const onLocate = useCallback(() => {
    if (locationStatus === "active" && fix) {
      setLocateToken((token) => token + 1);
      return;
    }
    requestLocation();
  }, [locationStatus, fix, requestLocation]);

  const onNearMe = useCallback(() => {
    if (locationStatus !== "active" || !fix) {
      pendingNear.current = true;
      requestLocation();
      return;
    }
    nearMeLocked.current = true;
    setNearMe((current) => !current);
  }, [locationStatus, fix, requestLocation]);

  const clearSelection = useCallback(() => setSelectedId(null), []);

  const showPlaceFromChat = useCallback((id: string) => {
    const place = placeById(id);
    if (!place) return;
    setQuery("");
    setCategory("All");
    setDay(place.day === "either" ? "all" : place.day);
    setSelectedId(id);
    setFocusToken((token) => token + 1);
    if (isMobileLayout()) {
      setPanel("closed");
      setChatOpen(false);
    }
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (chatOpen) {
        setChatOpen(false);
        return;
      }
      if (selectedId) setSelectedId(null);
      else setPanel("closed");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [chatOpen, selectedId]);

  const filtersActive = query.trim() !== "" || category !== "All" || day !== "all";

  return (
    <div
      className="app"
      data-panel={panel}
      data-popup={selected ? "open" : "closed"}
      data-chat={chatOpen ? "open" : "closed"}
    >
      <MapStage
        places={filtered}
        selectedId={selected?.id ?? null}
        focusToken={focusToken}
        fitToken={fitToken}
        baseToken={baseToken}
        panel={panel}
        userFix={fix}
        autoFrameToken={autoFrameToken}
        locateToken={locateToken}
        onSelect={selectPlace}
        onMap={setMap}
        onBackgroundClick={clearSelection}
      />
      <TopBar
        query={query}
        category={category}
        day={day}
        panel={panel}
        count={filtered.length}
        nearMe={nearMe}
        onQuery={setQuery}
        onCategory={setCategory}
        onDay={setDay}
        onNearMe={onNearMe}
        onTogglePanel={() => setPanel((current) => (current === "closed" ? "half" : "closed"))}
      />
      <MapTools
        map={map}
        canFit={filtered.length > 0}
        locationStatus={locationStatus}
        onFit={() => setFitToken((token) => token + 1)}
        onBase={centerBase}
        onLocate={onLocate}
      />
      <PlacePanel
        places={filtered}
        selectedId={selected?.id ?? null}
        tab={tab}
        panel={panel}
        filtersActive={filtersActive}
        nearMe={nearMe}
        distances={distances}
        onTab={setTab}
        onPanel={setPanel}
        onSelect={selectPlace}
        onPlanStop={openPlanStop}
        onReset={resetFilters}
        askOpen={chatOpen}
        onAsk={() => setChatOpen(true)}
      />
      {selected ? (
        <PlacePopup
          place={selected}
          index={Math.max(0, selectedIndex)}
          total={filtered.length}
          distance={distances?.get(selected.id) ?? null}
          onClose={() => setSelectedId(null)}
          onStep={step}
        />
      ) : null}
      <AskKochi
        open={chatOpen}
        selectedPlaceId={selected?.id ?? null}
        userLocation={locationStatus === "active" && fix ? { lat: fix.lat, lng: fix.lng } : null}
        onOpenChange={setChatOpen}
        onSelectPlace={showPlaceFromChat}
      />
    </div>
  );
}
