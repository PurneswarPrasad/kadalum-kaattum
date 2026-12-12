import { CATEGORY_META } from "../data/categories";
import { dayLabel } from "../lib/format";
import type { Category, VisitDay } from "../types";

export function DayBadge({ day }: { day: VisitDay }) {
  return <span className={`badge day day-${day}`}>{dayLabel(day)}</span>;
}

export function AlertBadge({ children }: { children: string }) {
  return <span className="badge alert">{children}</span>;
}

export function StatusBadge({
  children,
  tone,
}: {
  children: string;
  tone: "warning" | "info";
}) {
  return <span className={`badge ${tone === "warning" ? "alert" : "info"}`}>{children}</span>;
}

export function CategoryPill({ category }: { category: Category }) {
  const meta = CATEGORY_META[category];
  return (
    <span className="pill" style={{ backgroundColor: meta.color }}>
      {meta.name}
    </span>
  );
}
