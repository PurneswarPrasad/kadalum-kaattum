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

Import the repository. Vercel detects Vite: build command `npm run build`, output `dist`. The map is static. `api/chat.ts` is a separate Vercel Function and must not be rewritten to `index.html`.

Set `OPENROUTER_API_KEY` on the server for Ask Kochi. Do not put that key in client code or in a `VITE_` variable.

## Ask Kochi

The floating Ask Kochi button opens a guide for this weekend's scooty trip. The browser posts to `/api/chat`. The function reads the key on the server, calls OpenRouter, and answers from `src/data/places.ts` and `src/data/plan.ts`. `npm run dev` serves that same function locally. The production build bundles the handler and the trip data into `server/trip.js`, which is what the Vercel function loads.

## Data

`src/data/places.ts` is the 30 verified stops: AZZA, 26 scooty places, and the Mattancherry, Fort Kochi, and High Court Water Metro jetties. Coordinates, opening hours, weekend warnings, notes, and Google Maps links are in that file. `src/data/plan.ts` is the Saturday 12 December and Sunday 13 December flow, including an optional sunset harbour hop, with a 6:00 PM Sunday stop before the evening COK flight.
