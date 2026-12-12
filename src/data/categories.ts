import type { Category, CategoryFilter } from "../types";

export interface CategoryMeta {
  id: Category;
  /** Full verified category name. */
  name: Category;
  /** Short label used on chips and pins. */
  short: string;
  letter: string;
  color: string;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  Base: {
    id: "Base",
    name: "Base",
    short: "Base",
    letter: "",
    color: "#9A3412",
  },
  "Heritage & sights": {
    id: "Heritage & sights",
    name: "Heritage & sights",
    short: "Heritage",
    letter: "H",
    color: "#1D4E89",
  },
  "Traditional breakfast": {
    id: "Traditional breakfast",
    name: "Traditional breakfast",
    short: "Breakfast",
    letter: "B",
    color: "#8A4B08",
  },
  "Traditional meals": {
    id: "Traditional meals",
    name: "Traditional meals",
    short: "Meals",
    letter: "M",
    color: "#9F1239",
  },
  "Toddy shops": {
    id: "Toddy shops",
    name: "Toddy shops",
    short: "Toddy",
    letter: "T",
    color: "#3F6212",
  },
  "Cafes & lassi": {
    id: "Cafes & lassi",
    name: "Cafes & lassi",
    short: "Cafes",
    letter: "C",
    color: "#74365A",
  },
  "Restaurants & seafood": {
    id: "Restaurants & seafood",
    name: "Restaurants & seafood",
    short: "Seafood & Dining",
    letter: "S",
    color: "#0F5F78",
  },
  "Water Metro": {
    id: "Water Metro",
    name: "Water Metro",
    short: "Water Metro",
    letter: "",
    color: "#0369A1",
  },
};

export const CATEGORY_ORDER: readonly Category[] = [
  "Base",
  "Heritage & sights",
  "Traditional breakfast",
  "Traditional meals",
  "Toddy shops",
  "Cafes & lassi",
  "Restaurants & seafood",
  "Water Metro",
];

export const FILTER_CHIPS: readonly { id: CategoryFilter; label: string }[] = [
  { id: "All", label: "All" },
  { id: "Base", label: "Base" },
  { id: "Heritage & sights", label: "Heritage" },
  { id: "Traditional breakfast", label: "Breakfast" },
  { id: "Traditional meals", label: "Meals" },
  { id: "Toddy shops", label: "Toddy" },
  { id: "Cafes & lassi", label: "Cafes" },
  { id: "Restaurants & seafood", label: "Seafood & Dining" },
  { id: "Water Metro", label: "Water Metro" },
];
