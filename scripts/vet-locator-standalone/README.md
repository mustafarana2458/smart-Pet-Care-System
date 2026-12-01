# Smart Pet Care System: Vet Locator (standalone)

The Vet Locator from the Smart Pet Care System as a small app that runs on its own:
veterinary clinics across Pakistan on a map, with search, city filter, "Nearest to me",
area search, driving routes, Call and Directions. No login and no database: it only needs Node.js.

## Run it (Windows)

1. Unzip the folder (for example to the Desktop).
2. Double-click **SETUP.bat** (once). It installs Node.js if it is missing (Windows may ask for
   administrator permission) and the app's packages. Needs internet.
3. Double-click **START.bat**. The browser opens **http://localhost:5173** automatically.
   Keep the black window open while using the app; close it to stop.

**On a phone (same Wi-Fi):** open the "On a phone" address that START.bat prints. If Windows
asks, allow Node.js through the firewall. ("Nearest to me" needs https on phones; area search works.)

## Google Maps (optional)

If this package came with a ready `.env` file, Google Maps is already set up: nothing to do.
To add or change a key, open the file `.env` in Notepad and paste the key after `GOOGLE_MAPS_API_KEY=`, then restart
START.bat. The window then says `Google Maps: enabled`.

- **With a key:** the app opens on a Google map with Google's vet clinics (red pins) plus our
  clinics (paw pins). The toggle above the map switches to **Our Map** at any time.
- **Without a key, or if Google fails** (wrong key, daily limit reached, no internet, slower than
  5 seconds): the app shows **our own 3D map** with our 85 clinics and a short note. Nothing breaks.
- Restrict the key in Google Cloud Console to the website `http://localhost:5173/*` (plus the
  phone address) and to Maps JavaScript API, Places API (New) and Routes API; `.env.example`
  explains each setting. Nothing Google returns is stored.

## What is inside

```
SETUP.bat, START.bat   one-click setup and start
.env.example           settings template (SETUP.bat copies it to .env)
backend/               Node.js server (Express)
  server.js            starts everything, serves the website and the API
  clinicsStore.js      search, filters and distances over data/clinics.json
  data/clinics.json    our 85 clinics (OpenStreetMap imports and hand-collected entries, unverified)
  routes/, services/   Google key config, area search (OpenStreetMap), routes (OSRM), map tiles
frontend/
  dist/                the ready-built website (what the server serves)
  src/                 its source code (React), for reading or rebuilding
```

Optional: `npm run map:warm` downloads the map for Pakistan in advance (faster map, works offline).

Clinic details come from public sources and may have changed: **call before visiting**.
Map data © OpenStreetMap contributors; some clinic data © OpenStreetMap contributors (ODbL).
