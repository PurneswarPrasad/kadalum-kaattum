import { useLayoutEffect, useRef } from "react";
import { CATEGORY_META, FILTER_CHIPS } from "../data/categories";
import type { CategoryFilter, DayFilter, PanelMode } from "../types";

interface TopBarProps {
  query: string;
  category: CategoryFilter;
  day: DayFilter;
  panel: PanelMode;
  count: number;
  nearMe: boolean;
  onQuery: (query: string) => void;
  onCategory: (category: CategoryFilter) => void;
  onDay: (day: DayFilter) => void;
  onNearMe: () => void;
  onTogglePanel: () => void;
}

const DAYS: { id: DayFilter; label: string }[] = [
  { id: "all", label: "Both days" },
  { id: "sat", label: "Sat Dec 12" },
  { id: "sun", label: "Sun Dec 13" },
];

export function TopBar({
  query,
  category,
  day,
  panel,
  count,
  nearMe,
  onQuery,
  onCategory,
  onDay,
  onNearMe,
  onTogglePanel,
}: TopBarProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const open = panel !== "closed";

  useLayoutEffect(() => {
    const element = barRef.current;
    if (!element) return;
    const apply = () => {
      const height = Math.ceil(element.getBoundingClientRect().height);
      document.documentElement.style.setProperty("--topbar-space", `${height + 8}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <header className="topbar" ref={barRef}>
      <div className="topbar-card">
        <div className="brand-row">
          <BrandMark />
          <div className="brand-copy">
            <h1 className="brand-name">Kadalum Kaattum</h1>
            <p className="brand-sub">30h scooty · Kochi</p>
          </div>
          <button
            type="button"
            className="list-toggle"
            aria-expanded={open}
            aria-controls="place-panel"
            onClick={onTogglePanel}
          >
            {open ? "Hide list" : "Places"}
            {open ? null : <span className="count-badge">{count}</span>}
          </button>
        </div>

        <form
          role="search"
          className="search"
          onSubmit={(event) => {
            event.preventDefault();
            event.currentTarget.querySelector("input")?.blur();
          }}
        >
          <SearchIcon />
          <label className="sr-only" htmlFor="place-search">
            Search by place, area, or dish
          </label>
          <input
            id="place-search"
            type="search"
            enterKeyHint="search"
            placeholder="Search place, area, or dish"
            value={query}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(event) => onQuery(event.target.value)}
          />
          {query ? (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear search"
              onClick={() => onQuery("")}
            >
              ×
            </button>
          ) : null}
        </form>

        <div className="chips" role="toolbar" aria-label="Categories">
          <button
            type="button"
            className="chip chip-near"
            aria-pressed={nearMe}
            title="Sort stops from closest to farthest"
            onClick={onNearMe}
          >
            <span className="chip-dot chip-dot-near" />
            Near me
          </button>
          {FILTER_CHIPS.map((chip) => {
            const pressed = category === chip.id;
            const color = chip.id === "All" ? "#0F6E6B" : CATEGORY_META[chip.id].color;
            return (
              <button
                key={chip.id}
                type="button"
                className="chip"
                aria-pressed={pressed}
                title={chip.id === "All" ? "All categories" : chip.id}
                onClick={() => onCategory(chip.id)}
              >
                <span className="chip-dot" style={{ backgroundColor: color }} />
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className="day-toggle" role="radiogroup" aria-label="Trip day">
          {DAYS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={day === option.id}
              onClick={() => onDay(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="13" fill="#0F6E6B" />
      <path
        d="M7 26c3.2-3.6 6.2-3.6 9.2 0s6 3.6 9.2 0 6-3.6 9.2 0"
        fill="none"
        stroke="#F4EFE6"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M20 8.2c3.4 0 5.8 2.6 5.8 6 0 4-3.6 7.8-5.8 10-2.2-2.2-5.8-6-5.8-10 0-3.4 2.4-6 5.8-6z"
        fill="#FFFDF8"
      />
      <circle cx="20" cy="13.8" r="2" fill="#0F6E6B" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="8" cy="8" r="5.2" fill="none" stroke="#57534E" strokeWidth="1.7" />
      <path d="M12.2 12.2 16 16" stroke="#57534E" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
