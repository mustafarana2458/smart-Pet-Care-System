# Smart Pet Care System

A web app for cat and dog owners in Pakistan: **AI breed detection** (cat vs dog + breed from a
photo), **breed health** profiles, **diet plans**, a **health guide** and a **vet locator** for
Lahore. Final Year Project, Department of CS & IT, The University of Lahore.

| Part | Technology |
|---|---|
| Website | React 18, Vite 8, Tailwind CSS, Leaflet maps |
| API server | Node.js, Express, MongoDB (Mongoose), JWT login |
| AI service | Python 3.13, FastAPI, PyTorch (CPU), Hugging Face models (see [ai-service/MODEL_CARD.md](ai-service/MODEL_CARD.md)) |

---

## 1. Install these first (Windows, one time)

| Software | Download | Notes |
|---|---|---|
| **Node.js 22 LTS** (or 20.19+) | https://nodejs.org/en/download | Default options |
| **MongoDB Community Server** | https://www.mongodb.com/try/download/community | Windows MSI. Keep **"Install MongoD as a Service"** ticked |
| **Python 3.13** | https://www.python.org/downloads/ | Tick **"Add python.exe to PATH"**; keep the **py launcher** |
| Git (optional) | https://git-scm.com/download/win | Only needed for `npm run package` |

About **3 GB** of free disk space is needed (Python packages ~1 GB, AI models ~0.5 GB).
An internet connection is needed for setup only.

## 2. Set up (one time)

Open **PowerShell** in the project folder and run:

```powershell
npm run setup
```

This checks Node.js, MongoDB and Python, installs all packages, creates the configuration
files (`server/.env` with a generated secret), sets up the AI environment, downloads the
models and loads the content (health guide, vet clinics, breed profiles). It takes
5–20 minutes the first time. If something is missing it says exactly what and where to
download it. Fix it and run `npm run setup` again.

Optional demo account with sample pets and diet plans:

```powershell
npm run seed:demo
```

Sign in with **`demo@smartpetcare.test`** / **`Demo@1234`**.
To include pet photos and real AI detections in the demo, see [server/demo/README.md](server/demo/README.md).

## 3. Run (every day)

```powershell
npm run dev
```

Open **http://localhost:5173**. This starts three parts together: `web` (website), `api`
(server) and `ai` (breed detection). The AI models take a few seconds to load; the line
`[ai] Models ready.` means detection is available. Stop everything with **Ctrl + C**.

**On a phone (same Wi-Fi):** open the `Network:` address that `npm run dev` prints, e.g.
`http://192.168.1.5:5173`. Allow Node.js through the Windows firewall if asked.
"Nearest to me" in the Vet Locator needs location access, which phone browsers only allow
on https or on the laptop itself; search by area still works on the phone.

## 4. Troubleshooting

| Problem | Fix |
|---|---|
| `Could not connect to MongoDB` / setup says MongoDB is not running | Open **Services** (Win + R → `services.msc`) → **MongoDB** → **Start**, or in an *Administrator* PowerShell: `net start MongoDB`. If it is not listed, install MongoDB (step 1). |
| Breed Detection says **"The AI service is not running"** | Check the `ai` lines in the `npm run dev` window. If it says the AI service is not set up: `npm run setup:ai`. If it is still loading, wait for `[ai] Models ready.` and click **Check again**. |
| `Python 3.13 not found` | Install Python 3.13 (step 1), open a **new** PowerShell window, run `npm run setup` again. |
| **Port already in use** (5000, 5173 or 8000) | Another program (or an old `npm run dev`) is using it. Close other terminals, or find it with `netstat -ano \| findstr :5000` and end that PID in Task Manager. You can also change `PORT` in `server/.env` (then set `VITE_DEV_API_PROXY` in `client/.env` to match) or `AI_PORT` in `ai-service/.env` (then `AI_SERVICE_URL` in `server/.env`). |
| Map shows no streets | The map tiles need internet. The clinic list, call and search still work offline. |
| Vet Locator says **"Google Maps unavailable, showing our clinic map"** | Google could not be used (no key, key not allowed for this address, daily limit reached, offline or too slow). Everything still works on our own map. See *Google Maps key* below. |
| `npm install` errors | Check the internet connection and run `npm run setup` again. |
| Forgot the demo password | Run `npm run seed:demo` to reset the demo account. |

## 5. Useful commands

| Command | What it does |
|---|---|
| `npm run setup` | One-time setup (safe to run again) |
| `npm run dev` | Start website + API + AI service |
| `npm run seed` | Reload content (health guide, vet clinics, breed profiles) after editing it |
| `npm run seed:demo` | Create / reset the demo account |
| `npm test` | Run the automated tests (API, diet calculator, content checks) |
| `npm run evaluate` | Measure AI accuracy on your own test photos ([ai-service/evaluation/README.md](ai-service/evaluation/README.md)) |
| `npm run package` | Create a clean handover zip next to the project folder |

## 6. Where things are

```
client/            React website (pages in client/src/pages)
server/            Express API
  src/seed/data/   ALL content: healthGuides.js, vetClinics.js, breeds/ (edit, then npm run seed)
  demo/            Optional demo photos
ai-service/        Python AI service, MODEL_CARD.md (models, datasets, limitations)
  evaluation/      Accuracy evaluation for the report
scripts/           setup, run and packaging scripts
```

- **Vet clinics:** all clinics are marked *unverified* until checked by phone. Edit
  `server/src/seed/data/vetClinics.js`, set `verified: true` and `lastChecked`, then `npm run seed`.
- **Health and breed content:** sources are listed with every topic. After a vet has reviewed
  a topic or breed, fill in `reviewedBy` and run `npm run seed`.
- **Map:** MapLibre GL with free OpenFreeMap vector tiles (3D buildings, English labels, no API
  key). Without WebGL the app falls back to a Leaflet map (Esri tiles); see `client/.env.example`.
- **Vet Locator map modes:** a toggle above the map switches between **Google Map** (Google's vet
  clinics with red pins + our clinics with paw pins, Google area search and routes) and
  **Our Map** (MapLibre 3D map with our clinics, OpenStreetMap area search, OSRM routes).
  Google Map is used when a key is set; if it fails for any reason the page switches to Our
  Map by itself. Nothing Google returns is stored (Google's terms do not allow it).
- **Configuration:** `server/.env`, `ai-service/.env`, `client/.env` (created by setup; the
  `.env.example` files explain every setting). Never share or commit `.env` files.

## 7. Google Maps key (Vet Locator)

The Vet Locator works without Google (it then shows our own clinic map). To add Google Maps:

1. In [Google Cloud Console](https://console.cloud.google.com/google/maps-apis) create (or use) an
   API key with these APIs enabled: **Maps JavaScript API**, **Places API (New)**, **Routes API**.
2. Put it in `server/.env`: `GOOGLE_MAPS_API_KEY=AIza...` (the older name `GOOGLE_PLACES_API_KEY`
   also works). Restart `npm run dev`. The API window prints `Google Maps: enabled`
   (or `disabled` when no key is set).
3. **Restrict the key** (Credentials → the key). The key reaches users' browsers by design, so
   the restriction is what protects it:
   - *Application restrictions* → **Websites**: add `http://localhost:5173/*`, and for phone testing
     the `Network:` address, e.g. `http://192.168.1.5:5173/*`. Add your live site later, e.g.
     `https://yourapp.example.com/*`.
   - *API restrictions* → **Restrict key**: Maps JavaScript API, Places API (New), Routes API.
4. To change the key, replace the value in `server/.env` and restart. To turn Google off, leave it empty.

**How the fallback works:** the page loads Google for up to 5 seconds. If there is no key, the
key is rejected for this address, the daily limit is reached, Google is slower than 5 seconds,
or there is no internet, the page shows our own map with the note *"Google Maps unavailable,
showing our clinic map"*. A free/demo key pauses at its daily limit (no charges); the page then
falls back until the next day. Google results are never saved, so each city or area you open
uses one Google request; "Search this area" on the map searches only when you press it.

**Testing the fallback** (development only): open `/vets?gmaps=offline`, `?gmaps=timeout`,
`?gmaps=quota` or `?gmaps=auth`.

---

*All health, breed and diet information is general guidance and not a substitute for a veterinarian.*
