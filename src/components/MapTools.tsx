import type { Map as LeafletMap } from "leaflet";

interface MapToolsProps {
  map: LeafletMap | null;
  canFit: boolean;
  onFit: () => void;
  onBase: () => void;
}

export function MapTools({ map, canFit, onFit, onBase }: MapToolsProps) {
  return (
    <div className="map-tools">
      <div className="zoom-stack">
        <button
          type="button"
          aria-label="Zoom in"
          disabled={!map}
          onClick={() => map?.zoomIn()}
        >
          +
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          disabled={!map}
          onClick={() => map?.zoomOut()}
        >
          −
        </button>
      </div>
      <button type="button" className="tool-pill" onClick={onFit} disabled={!canFit || !map}>
        <FitIcon />
        <span className="tool-full">Fit all pins</span>
        <span className="tool-short">Fit</span>
      </button>
      <button type="button" className="tool-pill" onClick={onBase} disabled={!map}>
        <HomeIcon />
        <span className="tool-full">Base (AZZA)</span>
        <span className="tool-short">AZZA</span>
      </button>
    </div>
  );
}

function FitIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M2.5 6V3.5H5M11 3.5H13.5V6M13.5 10v2.5H11M5 12.5H2.5V10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M2.5 7.2 8 2.8l5.5 4.4V13a.8.8 0 0 1-.8.8H9.2V9.6H6.8V13.8H3.3a.8.8 0 0 1-.8-.8V7.2z"
        fill="currentColor"
      />
    </svg>
  );
}
