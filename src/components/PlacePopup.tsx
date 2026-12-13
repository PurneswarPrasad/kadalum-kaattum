import { useLayoutEffect, useRef } from "react";
import { CATEGORY_META } from "../data/categories";
import { AlertBadge, CategoryPill, DayBadge } from "./Badges";
import { scootyLabel } from "../lib/format";
import type { Place } from "../types";

interface PlacePopupProps {
  place: Place;
  index: number;
  total: number;
  distance: string | null;
  onClose: () => void;
  onStep: (delta: number) => void;
}

export function PlacePopup({ place, index, total, distance, onClose, onStep }: PlacePopupProps) {
  const ref = useRef<HTMLElement>(null);
  const canStep = total > 1;

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const apply = () => {
      document.documentElement.style.setProperty("--popup-h", `${element.offsetHeight}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(element);
    return () => {
      observer.disconnect();
      document.documentElement.style.setProperty("--popup-h", "0px");
    };
  }, [place.id]);

  return (
    <article
      ref={ref}
      className="popup"
      role="dialog"
      aria-labelledby="popup-title"
    >
      <div className="popup-top">
        <h2 id="popup-title" className="popup-title">
          {place.name}
        </h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>

      <div className="popup-body">
        <div className="popup-pills">
          <CategoryPill category={place.category} />
        </div>
        <p className="popup-area">{place.area}</p>
        {distance ? <p className="popup-distance">{distance} from you</p> : null}
        <p className="popup-ride">{scootyLabel(place)}</p>
        <div className="popup-badges">
          <DayBadge day={place.day} />
          {place.alert ? <AlertBadge>{place.alert}</AlertBadge> : null}
        </div>
        <p className="popup-hours">
          <span>Hours</span>
          {place.hours}
        </p>
        <p className="popup-note">
          <span>Order, see, know</span>
          {place.note}
        </p>
      </div>
      <div className="popup-actions">
        <div className="popup-links">
          <a
            className="directions"
            href={place.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Directions in Google Maps
            <ExternalIcon />
          </a>
          {place.scheduleUrl ? (
            <a
              className="schedule-link"
              href={place.scheduleUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: CATEGORY_META[place.category].color }}
            >
              Live boat schedule
              <ExternalIcon />
            </a>
          ) : null}
        </div>
        <div className="popup-nav">
          <button
            type="button"
            className="step-btn"
            onClick={() => onStep(-1)}
            disabled={!canStep}
          >
            ‹ Previous
          </button>
          <p className="popup-index">
            {index + 1} of {total}
          </p>
          <button
            type="button"
            className="step-btn"
            onClick={() => onStep(1)}
            disabled={!canStep}
          >
            Next ›
          </button>
        </div>
      </div>
    </article>
  );
}

function ExternalIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M4 12 12 4M7 4h5v5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
