import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { CATEGORY_META, CATEGORY_ORDER } from "../data/categories";
import { PLAN_LATE_NOTE, PLAN_SOURCE_NOTE, PLAN_STOPS } from "../data/plan";
import { placeById } from "../data/places";
import { AskMark } from "./AskKochi";
import { AlertBadge, DayBadge, StatusBadge } from "./Badges";
import type { PanelMode, PanelTab, Place, PlanStop } from "../types";

interface PlacePanelProps {
  places: readonly Place[];
  selectedId: string | null;
  tab: PanelTab;
  panel: PanelMode;
  filtersActive: boolean;
  nearMe: boolean;
  distances: ReadonlyMap<string, string> | null;
  onTab: (tab: PanelTab) => void;
  onPanel: (panel: PanelMode) => void;
  onSelect: (id: string) => void;
  onPlanStop: (stop: PlanStop) => void;
  onReset: () => void;
  askOpen: boolean;
  onAsk: () => void;
}

export function PlacePanel({
  places,
  selectedId,
  tab,
  panel,
  filtersActive,
  nearMe,
  distances,
  onTab,
  onPanel,
  onSelect,
  onPlanStop,
  onReset,
  askOpen,
  onAsk,
}: PlacePanelProps) {
  const sheetRef = useRef<HTMLElement>(null);
  const drag = useRef<{
    pointerId: number;
    startY: number;
    startTranslate: number;
  } | null>(null);

  useEffect(() => {
    if (!selectedId || panel === "closed" || tab !== "places") return;
    document.getElementById(`place-row-${selectedId}`)?.scrollIntoView({ block: "nearest" });
  }, [selectedId, panel, tab]);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    sheet.style.transform = "";
    if (panel === "closed") sheet.setAttribute("inert", "");
    else sheet.removeAttribute("inert");
  }, [panel]);

  function sheetHeight(): number {
    return sheetRef.current?.getBoundingClientRect().height ?? 0;
  }

  function translateFor(mode: PanelMode, height: number): number {
    if (mode === "full") return 0;
    if (mode === "closed") return height;
    return Math.max(0, height - window.innerHeight * 0.42);
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!window.matchMedia("(max-width: 959px)").matches) return;
    const sheet = sheetRef.current;
    if (!sheet) return;
    const transform = getComputedStyle(sheet).transform;
    const matrix = transform && transform !== "none" ? new DOMMatrix(transform) : null;
    drag.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startTranslate: matrix ? matrix.m42 : translateFor(panel, sheetHeight()),
    };
    sheet.classList.add("is-dragging");
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const current = drag.current;
    const sheet = sheetRef.current;
    if (!current || !sheet || event.pointerId !== current.pointerId) return;
    const height = sheetHeight();
    const next = Math.min(height, Math.max(0, current.startTranslate + (event.clientY - current.startY)));
    sheet.style.transform = `translate3d(0, ${next}px, 0)`;
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const current = drag.current;
    const sheet = sheetRef.current;
    drag.current = null;
    if (!current || !sheet || event.pointerId !== current.pointerId) return;
    sheet.classList.remove("is-dragging");
    const height = sheetHeight();
    const match = /translate3d\(0px?,\s*([-\d.]+)px/.exec(sheet.style.transform);
    const y = match ? Number(match[1]) : current.startTranslate;
    const dy = event.clientY - current.startY;
    sheet.style.transform = "";

    const halfY = Math.max(0, height - window.innerHeight * 0.42);
    const snaps: { mode: PanelMode; y: number }[] = [
      { mode: "full", y: 0 },
      { mode: "half", y: halfY },
      { mode: "closed", y: height },
    ];
    let nearest: PanelMode = "half";
    let best = Number.POSITIVE_INFINITY;
    for (const snap of snaps) {
      const distance = Math.abs(snap.y - y);
      if (distance < best) {
        best = distance;
        nearest = snap.mode;
      }
    }

    const order: PanelMode[] = ["full", "half", "closed"];
    const index = order.indexOf(panel);
    let next = nearest;
    if (Math.abs(dy) >= 36 && Math.abs(dy) < 120) {
      next = order[Math.min(order.length - 1, Math.max(0, index + (dy > 0 ? 1 : -1)))] ?? nearest;
    }
    onPanel(next);
  }

  const saturday = PLAN_STOPS.filter((stop) => stop.day === "sat");
  const sunday = PLAN_STOPS.filter((stop) => stop.day === "sun");

  return (
    <aside
      id="place-panel"
      ref={sheetRef}
      className="sheet"
      data-mode={panel}
      aria-hidden={panel === "closed"}
    >
      <div
        className="sheet-handle"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <span />
      </div>

      <div className="sheet-header">
        <div className="sheet-tabs-row">
          <div className="tabs" role="tablist" aria-label="Trip panel">
            <button
              type="button"
              role="tab"
              id="tab-places"
              aria-selected={tab === "places"}
              aria-controls="panel-places"
              onClick={() => onTab("places")}
            >
              Places
            </button>
            <button
              type="button"
              role="tab"
              id="tab-plan"
              aria-selected={tab === "plan"}
              aria-controls="panel-plan"
              onClick={() => onTab("plan")}
            >
              30h Plan
            </button>
          </div>
          <button
            type="button"
            id="ask-kochi-sheet"
            className="icon-btn ask-sheet-btn"
            aria-label="Ask Kochi"
            aria-expanded={askOpen}
            aria-controls="ask-kochi"
            onClick={onAsk}
          >
            <AskMark />
          </button>
          <button
            type="button"
            className="sheet-expand"
            aria-label={panel === "full" ? "Show half the list" : "Expand the list"}
            onClick={() => onPanel(panel === "full" ? "half" : "full")}
          >
            {panel === "full" ? "↓" : "↑"}
          </button>
          <button
            type="button"
            className="icon-btn sheet-close"
            aria-label="Hide list"
            onClick={() => onPanel("closed")}
          >
            ×
          </button>
        </div>
      </div>

      <div className="sheet-body">
        {tab === "places" ? (
          <div role="tabpanel" id="panel-places" aria-labelledby="tab-places">
            <div className="panel-lead">
              <p aria-live="polite">
                {places.length} {places.length === 1 ? "place" : "places"} on the map
                {nearMe ? " · closest first" : ""}
              </p>
              {filtersActive ? (
                <button type="button" className="text-btn" onClick={onReset}>
                  Reset filters
                </button>
              ) : null}
            </div>
            {places.length === 0 ? (
              <div className="empty">
                <p>Nothing matches that search.</p>
                <button type="button" onClick={onReset}>
                  Clear filters
                </button>
              </div>
            ) : nearMe ? (
              <ul className="place-list">
                {places.map((place) => (
                  <li key={place.id}>
                    <PlaceRow
                      place={place}
                      selected={place.id === selectedId}
                      distance={distances?.get(place.id) ?? null}
                      onSelect={onSelect}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              CATEGORY_ORDER.map((category) => {
                const items = places.filter((place) => place.category === category);
                if (items.length === 0) return null;
                const meta = CATEGORY_META[category];
                return (
                  <section key={category} className="cat-block">
                    <h3 style={{ color: meta.color }}>
                      <span className="swatch" style={{ backgroundColor: meta.color }} />
                      {meta.name}
                      <span className="cat-count">{items.length}</span>
                    </h3>
                    <ul className="place-list">
                      {items.map((place) => (
                        <li key={place.id}>
                          <PlaceRow
                            place={place}
                            selected={place.id === selectedId}
                            distance={distances?.get(place.id) ?? null}
                            onSelect={onSelect}
                          />
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })
            )}
          </div>
        ) : (
          <div role="tabpanel" id="panel-plan" aria-labelledby="tab-plan">
            <p className="plan-intro">
              Suggested scooty flow for Saturday 12 Dec and Sunday 13 Dec. Sunday has a 6:00 PM
              hard stop before the 11:00 PM COK flight. Tap a stop to open it on the map.
            </p>
            <PlanDay
              heading="Saturday · 12 Dec"
              kicker="Churches before they close, then the palace, the nets, an optional sunset boat, and dinner."
              stops={saturday}
              selectedId={selectedId}
              distances={distances}
              onPlanStop={onPlanStop}
            />
            <PlanDay
              heading="Sunday · 13 Dec"
              kicker="Synagogue, Marine Drive, toddy at Nettoor, then back at AZZA by 6:00 PM. Leave for the airport around 7:30 PM."
              stops={sunday}
              selectedId={selectedId}
              distances={distances}
              onPlanStop={onPlanStop}
            />
            <p className="plan-note">{PLAN_LATE_NOTE}</p>
            <p className="plan-source">{PLAN_SOURCE_NOTE}</p>
            <p className="plan-source">Map tiles © OpenStreetMap contributors.</p>
          </div>
        )}
      </div>
    </aside>
  );
}

function PlaceRow({
  place,
  selected,
  distance,
  onSelect,
}: {
  place: Place;
  selected: boolean;
  distance: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      id={`place-row-${place.id}`}
      className="place-row"
      aria-current={selected ? "true" : undefined}
      onClick={() => onSelect(place.id)}
    >
      <span className="place-copy">
        <span className="place-name-row">
          <span className="place-name">{place.name}</span>
          {distance ? <span className="place-distance">{distance}</span> : null}
        </span>
        <span className="place-meta">
          {place.category === "Base" ? place.area : `${place.area} · ${place.ride}`}
        </span>
        <span className="place-tags">
          <DayBadge day={place.day} />
          {place.alert ? <AlertBadge>{place.alert}</AlertBadge> : null}
        </span>
      </span>
    </button>
  );
}

function PlanDay({
  heading,
  kicker,
  stops,
  selectedId,
  distances,
  onPlanStop,
}: {
  heading: string;
  kicker: string;
  stops: readonly PlanStop[];
  selectedId: string | null;
  distances: ReadonlyMap<string, string> | null;
  onPlanStop: (stop: PlanStop) => void;
}) {
  return (
    <section className="plan-day">
      <h3>{heading}</h3>
      <p className="plan-kicker">{kicker}</p>
      <ol className="plan-list">
        {stops.map((stop) => {
          const place = placeById(stop.placeId);
          const selected = stop.placeId === selectedId;
          const tone =
            stop.statusTone ??
            (stop.status && /closed|stop/i.test(stop.status) ? "warning" : "info");
          return (
            <li key={`${stop.day}-${stop.time}`}>
              <button
                type="button"
                className={`plan-stop${selected ? " is-selected" : ""}`}
                onClick={() => onPlanStop(stop)}
              >
                <span className="plan-time">{stop.time}</span>
                <span className="plan-title">{stop.title}</span>
                {place ? (
                  <span className="plan-meta">
                    {place.area}
                    {distances?.get(place.id) ? ` · ${distances.get(place.id)}` : ""}
                  </span>
                ) : null}
                {stop.status ? <StatusBadge tone={tone}>{stop.status}</StatusBadge> : null}
                <span className="plan-detail">{stop.detail}</span>
              </button>
              {place?.scheduleUrl ? (
                <a
                  className="plan-schedule"
                  href={place.scheduleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: CATEGORY_META[place.category].color }}
                >
                  Live boat schedule
                </a>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
