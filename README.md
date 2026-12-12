# Kadalum Kaattum

A mobile-first map for a 30-hour scooty trip around Kochi: Fort Kochi, Mattancherry, Ernakulam, Maradu / Nettoor, and Udayamperoor. The base is **AZZA Heritage Home**, near Mattancherry Palace.

The map is Leaflet with OpenStreetMap tiles, so it does not need an API key.

## Scripts

```bash
npm install
npm run dev        # local map at http://localhost:5173
npm run typecheck
npm run build      # writes dist/
```

## Deploy on Vercel

Import the repository. Vercel detects Vite: build command `npm run build`, output `dist`. No environment variables.

## Data

`src/data/places.ts` is the 27 verified stops: coordinates, opening hours, weekend warnings, notes, and Google Maps links. `src/data/plan.ts` is the Saturday 12 December and Sunday 13 December scooty flow, with a 6:00 PM Sunday stop before the evening COK flight.
