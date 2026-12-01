# Smart Pet Care System: Code Guide

This guide explains how the code is organised, how the parts talk to each other and where to
make common changes. For installing and running the app, see [README.md](README.md).

---

## 1. The three parts

```
Browser  ──►  frontend/  (React website, port 5173)
                 │  /api/...  (Vite forwards these to the backend in development)
                 ▼
              backend/   (Express API, port 5000)  ──►  MongoDB  (accounts, pets, content)
                 │  photo for breed detection
                 ▼
              ai-model/  (Python FastAPI service, port 8000, two Hugging Face models)
```

| Folder | Language | What it does |
|---|---|---|
| `frontend/` | React 18 + Vite + Tailwind CSS | All pages and the user interface. Talks only to the backend. |
| `backend/` | Node.js + Express + Mongoose | Login, pets, detections, diet plans, health guide, clinics, map tile cache. The only part that uses MongoDB. |
| `ai-model/` | Python + FastAPI + PyTorch | Receives a photo, says cat / dog / not a pet and which breed. Only the backend calls it. |
| `scripts/` | Node.js | Setup, start and packaging helpers used by `npm run ...`, SETUP.bat and START.bat. |

`npm run dev` (or START.bat) starts all three together.

---

## 2. Folder tree (important files)

```
SETUP.bat / START.bat        double-click setup and start (Windows)
package.json                 root commands: setup, dev, seed, test, evaluate, package
scripts/
  setup.mjs                  one-time setup: checks, npm installs, .env files, AI setup, content
  setup-ai.mjs               creates ai-model/.venv, installs Python packages, downloads models
  run-ai.mjs                 starts the AI service (used by npm run dev)
  start-check.mjs            START.bat pre-flight: setup done? MongoDB running? ports free?
  open-when-ready.mjs        START.bat: opens the browser once the website answers
  run-evaluation.mjs         npm run evaluate (AI accuracy on your own photos)
  package.mjs                npm run package (clean zip of the committed files)
  package-vets.mjs           npm run package:vets (stand-alone Vet Locator, see that file)

frontend/
  vite.config.js             dev server, /api proxy to the backend
  src/main.jsx               entry point
  src/App.jsx                all routes (pages) and who may open them
  src/api/                   one file per backend area; http.js does fetch + cookies + errors
  src/context/AuthContext.jsx  signed-in user, login/logout (waits for a starting API: api/retry.js)
  src/pages/                 one file per page (Dashboard, PetProfile, BreedDetection, ...)
  src/components/            pieces used by the pages, grouped by feature
    vets/                    ClinicMap (MapLibre 3D), ClinicMapLite (Leaflet fallback),
                             GoogleClinicMap + google/googleMaps.js (Google mode), ClinicCard
  src/theme/                 Appearance settings: colour maths (OKLCH), WCAG contrast fixes
  src/utils/                 small helpers (pet age text, clinic merging, map support checks)

backend/
  src/server.js              connects to MongoDB, starts listening
  src/app.js                 Express app: security headers, CORS, routes, error handling
  src/config/env.js          reads and checks backend/.env (the app refuses to start if invalid)
  src/routes/                URL → controller; each file lists its endpoints at the top
  src/controllers/           request handling for each area
  src/models/                MongoDB schemas: User, Pet, Detection, DietPlan, HealthGuide,
                             BreedProfile, VetClinic
  src/middleware/            requireAuth (JWT cookie), validate (Zod), upload (photos), errors
  src/validators/            Zod rules for request bodies
  src/services/
    aiClient.js              calls the AI model service
    breedMatch.js            links an AI breed name to a breed health profile
    diet/                    diet plan maths (calculator.js) and food guidance
    email/                   Gmail emails: welcome, confirm-email link, new sign-in alert
    geo.js                   OpenStreetMap area search + OSRM routes for "Our Map"
    mapCache.js              downloads map tiles/fonts once and serves them from disk
    storage/                 saves uploaded pet photos (local disk)
  src/seed/                  loads content into MongoDB (npm run seed, npm run seed:demo)
    data/                    ALL content: healthGuides.js, vetClinics*.js, breeds/
  demo/                      photos used by the demo account
  test/                      automated tests (npm test)

ai-model/
  app/main.py                FastAPI endpoints (/health, /predict)
  app/pipeline.py            the two-model prediction logic
  app/config.py              settings and thresholds (can be changed in ai-model/.env)
  app/labels.py              breed names shown to users
  app/download_models.py     downloads the models into ai-model/models/
  evaluation/                accuracy measurement for the report
  MODEL_CARD.md              models, training data, limitations
```

---

## 3. How the main features work

### Login
`SignIn.jsx` → `api/auth.js` → `POST /api/auth/login` → `auth.controller.js` checks the bcrypt
password hash and sets an **httpOnly cookie** with a JWT (the browser's JavaScript cannot read it).
Every protected route runs `middleware/requireAuth.js`, which reads that cookie.
On page load `AuthContext` calls `GET /api/auth/me` to restore the session.

Startup reliability (`api/retry.js`): only a **401** means "signed out". If the API is still
starting (502/503/504 from the dev proxy, or no connection), the session check repeats for up to
a minute ("Connecting to the server…") and sign-in / sign-up repeat for up to 15 seconds, so the
first attempt after START.bat works. The forms read the values from the input boxes on submit,
so browser autofill works on the first click. `scripts/open-when-ready.mjs` opens the browser
only when the API answers too. Login is limited to 20 **failed** attempts per 15 minutes per IP
(`routes/auth.routes.js`); successful sign-ins are not counted.

### Emails and email confirmation
`services/email/`: `mailer.js` (Nodemailer + Gmail SMTP from `SMTP_USER` / `SMTP_PASS`; never
throws, logs one `[email]` warning on failure, skips `.test` addresses), `templates.js` (HTML +
text emails), `device.js` (browser/device from the User-Agent), `accountEmails.js` (tokens and
the three account emails). The auth controller sends emails **after** answering the browser, so
Gmail can never slow down or break sign-up and sign-in.
- Sign-up → welcome email + confirmation link. The link carries a random token; only its SHA-256
  hash is stored on the user (`emailVerifyTokenHash`, `emailVerifyExpires` = 24 h).
- `VerifyEmail.jsx` (`/verify-email?token=`) → `POST /api/auth/verify-email` sets `emailVerified`.
- `VerifyEmailBanner.jsx` shows on signed-in pages until confirmed (hidden when email is off);
  **Resend link** → `POST /api/auth/verify-email/resend` (one per minute per account).
- Every successful sign-in → "New sign-in" email with date, time (`APP_TIMEZONE`) and device.
- Test the Gmail settings: `npm run email:test` in `backend/`.
Tests: the `account emails and sign-in reliability` section of `backend/test/api.test.js`,
`backend/test/emailDevice.test.js` and `frontend/src/api/retry.test.js`.

### AI breed detection
`BreedDetection.jsx` uploads the photo → `POST /api/detections` → `services/aiClient.js` sends it
to the AI service → `ai-model/app/pipeline.py`:
1. **ConvNeXt-Tiny** (ImageNet) decides cat / dog / not a pet and ranks the dog breeds.
2. For cats, a **ViT model trained on Oxford-IIIT Pets** ranks 12 cat breeds.
3. Thresholds in `app/config.py`: below `PET_THRESHOLD` (0.25) = "not a cat or dog";
   below `LOW_CONFIDENCE_THRESHOLD` (0.40) = shown as a low-confidence / mixed result.

The result is saved as a `Detection` and can be applied to a pet or used to create one.

### Diet plan
`DietPlan.jsx` → `POST /api/diet-plans` → `services/diet/calculator.js`:
resting energy **RER = 70 × weight(kg)^0.75**, multiplied by a factor for life stage, neutering and
activity (`constants.js`, based on AAHA/AAFP guidelines). The result is saved per pet and printable.
Tests: `backend/test/dietCalculator.test.js`.

### Health guide and breed profiles
Content lives in `backend/src/seed/data/` (`healthGuides.js`, `breeds/`) and is loaded into
MongoDB with `npm run seed`. Pages: `HealthGuide.jsx`, `HealthTopic.jsx`, `Breeds.jsx`,
`BreedProfile.jsx`. Seasonal alerts are chosen by the current month.

### Vet Locator (Google Map and Our Map)
`VetLocator.jsx` has two map modes:
- **Google Map** (`GoogleClinicMap.jsx`, `google/googleMaps.js`): the browser loads Google Maps
  with the key from `GET /api/geo/google-config`, searches Google's vet clinics and shows ours
  on the same map. Nothing from Google is stored (Google's terms).
- **Our Map** (`ClinicMap.jsx`): MapLibre 3D map; tiles come through the backend cache
  (`/api/map/tiles`). Without WebGL, `ClinicMapLite.jsx` (Leaflet) is used instead.

If Google has no key, rejects the key, is over its daily limit, is offline or takes longer than
5 seconds (`GOOGLE_TIMEOUT_MS`), the page switches to Our Map automatically.
Our clinics come from `GET /api/clinics` (MongoDB, loaded from `seed/data/vetClinics*.js`).

### Appearance (themes)
`Settings.jsx` → `theme/ThemeContext.jsx` → `theme/applyTheme.js` writes CSS colour variables.
`palette.js` builds every colour from the chosen accent in OKLCH and raises contrast until it
meets WCAG AA. Tailwind colour names point at these variables (`tailwind.config.js`).
Saved in the user's account and in the browser (`localStorage`).

---

## 4. Configuration (.env files)

SETUP creates them from the `.env.example` files (it never overwrites an existing one).
Every setting is explained in the example files.

| File | Main settings |
|---|---|
| `backend/.env` | `MONGO_URI`, `JWT_SECRET`, `PORT`, `CLIENT_URL`, `GOOGLE_MAPS_API_KEY`, `AI_SERVICE_URL`, `AI_SERVICE_TOKEN`, `SMTP_USER` / `SMTP_PASS` (optional Gmail emails) |
| `ai-model/.env` | `AI_PORT`, `AI_SERVICE_TOKEN` (same as backend), thresholds |
| `frontend/.env` | `VITE_DEV_API_PROXY` and map options |

Never share or commit `.env` files: they contain the login secret, the Google key and the Gmail App Password.

---

## 5. Common changes

| I want to... | Do this |
|---|---|
| Add or edit a vet clinic | Edit `backend/src/seed/data/vetClinics.js` (Lahore) or `vetClinicsPakistan.js`, then `npm run seed` |
| Add a health topic | Add an entry in `backend/src/seed/data/healthGuides.js` (copy an existing one), then `npm run seed` |
| Edit a breed profile | `backend/src/seed/data/breeds/` (dogsFull, dogsShort, cats, ...), then `npm run seed` |
| Change AI thresholds | Set `PET_THRESHOLD` / `LOW_CONFIDENCE_THRESHOLD` in `ai-model/.env`, restart |
| Change the Google key | `GOOGLE_MAPS_API_KEY` in `backend/.env`, restart |
| Add a page | Create it in `frontend/src/pages/`, add a `<Route>` in `App.jsx` and a link in `Sidebar.jsx` |
| Add an API endpoint | Route in `backend/src/routes/`, handler in `controllers/`, Zod rules in `validators/` |
| Reset the demo account | `npm run seed:demo` |
| Run the tests | `npm test` (backend API + diet maths + content checks, frontend theme + clinic merge) |
