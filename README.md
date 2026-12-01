# Smart Pet Care System

A web app for cat and dog owners in Pakistan: **AI breed detection** (cat vs dog + breed from a
photo), **breed health** profiles, **diet plans**, a **health guide** and a **vet locator** for
all of Pakistan. Final Year Project, Department of CS & IT, The University of Lahore.

| Part | Technology |
|---|---|
| Website (`frontend/`) | React 18, Vite 8, Tailwind CSS, MapLibre GL and Google Maps |
| API server (`backend/`) | Node.js, Express, MongoDB (Mongoose), JWT login |
| AI model service (`ai-model/`) | Python 3.13, FastAPI, PyTorch (CPU), Hugging Face models (see [ai-model/MODEL_CARD.md](ai-model/MODEL_CARD.md)) |

How the code is organised and where to change things: **[CODE_GUIDE.md](CODE_GUIDE.md)**.

---

## Quick start (Windows)

1. Double-click **SETUP.bat** (one time). It checks for Node.js, Python 3.13 and MongoDB, offers
   to install anything missing with winget (Windows asks before each one), installs the project,
   downloads the AI models and creates the demo account. It takes 5–20 minutes the first time.
2. Double-click **START.bat** (every day). It starts MongoDB if needed, starts the app and opens
   **http://localhost:5173**. Keep its window open; close it to stop the app.
3. Sign in with **`demo@smartpetcare.test`** / **`Demo@1234`**.
4. **Admin Panel:** sign in with **`admin@smartpetcare.test`** / **`Admin@1234`**, then click
   **Admin Panel** at the bottom of the menu (see *Admin Panel* below). START.bat prints both logins.

The sections below do the same steps by hand.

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
files (`backend/.env` with a generated secret), sets up the AI environment, downloads the
models and loads the content (health guide, vet clinics, breed profiles). It takes
5–20 minutes the first time. If something is missing it says exactly what and where to
download it. Fix it and run `npm run setup` again.

Optional demo account with sample pets and diet plans:

```powershell
npm run seed:demo
```

Sign in with **`demo@smartpetcare.test`** / **`Demo@1234`**.
To include pet photos and real AI detections in the demo, see [backend/demo/README.md](backend/demo/README.md).

## 3. Run (every day)

```powershell
npm run dev
```

Open **http://localhost:5173**. This starts three parts together: `web` (website), `api`
(backend) and `ai` (AI model service, breed detection). The AI models take a few seconds to load; the line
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
| **Port already in use** (5000, 5173 or 8000) | Another program (or an old `npm run dev`) is using it. Close other terminals, or find it with `netstat -ano \| findstr :5000` and end that PID in Task Manager. You can also change `PORT` in `backend/.env` (then set `VITE_DEV_API_PROXY` in `frontend/.env` to match) or `AI_PORT` in `ai-model/.env` (then `AI_SERVICE_URL` in `backend/.env`). |
| Map shows no streets | The map tiles need internet. The clinic list, call and search still work offline. |
| Vet Locator says **"Google Maps unavailable, showing our clinic map"** | Google could not be used (no key, key not allowed for this address, daily limit reached, offline or too slow). Everything still works on our own map. See *Google Maps key* below. |
| `npm install` errors | Check the internet connection and run `npm run setup` again. |
| Forgot the demo password | Run `npm run seed:demo` to reset the demo account. |
| Forgot the admin password / admin cannot sign in | Run `npm run seed:admin --prefix backend`: it resets the admin password to `ADMIN_PASSWORD` in `backend/.env` (default `Admin@1234`). |
| Sign-up says the password is not strong enough | New passwords need 8+ characters with an uppercase letter, a lowercase letter, a digit and a special character (e.g. `!@#$%`), and no space at the start or end. The checklist under the box turns green as each rule is met. Older accounts keep signing in with their existing password. |
| Sign-in page says **"Connecting to the server…"** | The API is still starting (it usually takes a few seconds after START.bat). The page continues by itself. If it never does, check the `api` lines in the START window (MongoDB not running?). |
| **"Too many attempts"** when signing in | 20 wrong passwords in 15 minutes from this computer. Wait 15 minutes, or restart START.bat. Correct sign-ins never count. |
| No emails arrive | Emails are optional; see *Emails* below. Run `npm run email:test` in the `backend` folder: it prints the reason (for example Gmail rejected the App Password). Check the Spam folder. |

## 5. Useful commands

| Command | What it does |
|---|---|
| `SETUP.bat` / `START.bat` | Double-click setup and start (Windows) |
| `npm run setup` | One-time setup (safe to run again) |
| `npm run dev` | Start website + API + AI service |
| `npm run seed` | Reload content (health guide, vet clinics, breed profiles) after editing the files; keeps changes made in the Admin Panel |
| `npm run seed --prefix backend -- --reset` | Restore the original health and breed content (replaces Admin Panel edits, brings deleted items back) |
| `npm run seed:admin --prefix backend` | Create the admin account or reset its password from `backend/.env` |
| `npm run seed:demo` | Create / reset the demo account |
| `npm test` | Run the automated tests (API, diet calculator, content checks, themes, clinic merge) |
| `npm run evaluate` | Measure AI accuracy on your own test photos ([ai-model/evaluation/README.md](ai-model/evaluation/README.md)) |
| `npm run package` | Create a clean handover zip next to the project folder |
| `npm run email:test` (in `backend/`) | Send a test email to check the Gmail settings |

## 6. Where things are

```
frontend/          React website (pages in frontend/src/pages)
backend/           Express API
  src/seed/data/   ALL content: healthGuides.js, vetClinics*.js, breeds/ (edit, then npm run seed)
  demo/            Photos for the demo account
ai-model/          Python AI model service, MODEL_CARD.md (models, datasets, limitations)
  evaluation/      Accuracy evaluation for the report
scripts/           setup, start and packaging scripts
SETUP.bat          one-time setup (double-click)
START.bat          start the app (double-click)
CODE_GUIDE.md      how the code works and where to change things
```

- **Vet clinics:** all clinics are marked *unverified* until checked by phone. Edit
  `backend/src/seed/data/vetClinics.js`, set `verified: true` and `lastChecked`, then `npm run seed`.
- **Health and breed content:** sources are listed with every topic. After a vet has reviewed
  a topic or breed, fill in `reviewedBy` and run `npm run seed`.
- **Map:** MapLibre GL with free OpenFreeMap vector tiles (3D buildings, English labels, no API
  key). Without WebGL the app falls back to a Leaflet map (Esri tiles); see `frontend/.env.example`.
- **Vet Locator map modes:** a toggle above the map switches between **Google Map** (Google's vet
  clinics with red pins + our clinics with paw pins, Google area search and routes) and
  **Our Map** (MapLibre 3D map with our clinics, OpenStreetMap area search, OSRM routes).
  Google Map is used when a key is set; if it fails for any reason the page switches to Our
  Map by itself. Nothing Google returns is stored (Google's terms do not allow it).
- **Configuration:** `backend/.env`, `ai-model/.env`, `frontend/.env` (created by setup; the
  `.env.example` files explain every setting). Never share or commit `.env` files.

## 7. Google Maps key (Vet Locator)

The Vet Locator works without Google (it then shows our own clinic map). To add Google Maps:

1. In [Google Cloud Console](https://console.cloud.google.com/google/maps-apis) create (or use) an
   API key with these APIs enabled: **Maps JavaScript API**, **Places API (New)**, **Routes API**.
2. Put it in `backend/.env`: `GOOGLE_MAPS_API_KEY=AIza...` (the older name `GOOGLE_PLACES_API_KEY`
   also works). Restart `npm run dev`. The API window prints `Google Maps: enabled`
   (or `disabled` when no key is set).
3. **Restrict the key** (Credentials → the key). The key reaches users' browsers by design, so
   the restriction is what protects it:
   - *Application restrictions* → **Websites**: add `http://localhost:5173/*`, and for phone testing
     the `Network:` address, e.g. `http://192.168.1.5:5173/*`. Add your live site later, e.g.
     `https://yourapp.example.com/*`.
   - *API restrictions* → **Restrict key**: Maps JavaScript API, Places API (New), Routes API.
4. To change the key, replace the value in `backend/.env` and restart. To turn Google off, leave it empty.

**How the fallback works:** the page loads Google for up to 5 seconds. If there is no key, the
key is rejected for this address, the daily limit is reached, Google is slower than 5 seconds,
or there is no internet, the page shows our own map with the note *"Google Maps unavailable,
showing our clinic map"*. A free/demo key pauses at its daily limit (no charges); the page then
falls back until the next day. Google results are never saved, so each city or area you open
uses one Google request; "Search this area" on the map searches only when you press it.

**Testing the fallback** (development only): open `/vets?gmaps=offline`, `?gmaps=timeout`,
`?gmaps=quota` or `?gmaps=auth`.

## 8. Emails (Gmail)

The app can send three emails, all in the app's style and signed *Smart Pet Care System*:

| When | Email |
|---|---|
| Sign-up | **Welcome** email, plus a **Confirm your email** link (works once, for 24 hours) |
| Every sign-in | **New sign-in to your Smart Pet Care System account**, with date, time (Pakistan time) and browser/device |
| On request | A fresh confirmation link: the reminder at the top of the app has **Resend link** (one per minute) |

Confirmation is *soft*: until the email is confirmed, signed-in pages show a reminder, but
nothing is blocked. **Emails are optional and off until you set them up.** Without them, or if
Gmail fails (wrong password, no internet), sign-up and sign-in work exactly the same; the API
window prints one `[email] ...` warning and the reminder is hidden.

**Set up (about 5 minutes):**

1. Choose the Gmail account that will send the emails. Turn on **2-Step Verification** for it
   (Google Account → Security).
2. Open <https://myaccount.google.com/apppasswords>, create an App Password (name it e.g.
   *Smart Pet Care System*) and copy the 16-letter password. This is **not** the normal Gmail
   password, and spaces in it do not matter.
3. In `backend/.env` set:
   ```
   SMTP_USER=yourname@gmail.com
   SMTP_PASS=abcdefghijklmnop
   ```
4. Restart START.bat (or `npm run dev`). Check it works: in the `backend` folder run
   `npm run email:test`. It sends a test email to the `SMTP_USER` address and prints
   `✔ Sent` (look in Spam too the first time).

**Notes**
- Links in emails point to `CLIENT_URL` (default `http://localhost:5173`), so they open on the
  computer running the app. For a live site set `APP_URL=https://yourapp.example.com`.
- Never share or commit `backend/.env`: the App Password gives access to sending mail from that
  Gmail account. To revoke it, delete it on the App passwords page.
- Gmail allows about 500 emails a day from a normal account, which is plenty for this app.
- No emails are sent to test addresses ending in `.test`, `.example`, `.invalid`, `.localhost`
  or to `example.com`, so the demo account never causes bounce emails.

---

*All health, breed and diet information is general guidance and not a substitute for a veterinarian.*

## 9. Admin Panel

For the administrator (report FR-12 to FR-15). Sign in with the admin account and click
**Admin Panel** at the bottom of the menu. Ordinary users never see the link, and the server
refuses every admin request from them (`403`), so typing `/admin` does not help either.

| Login | Email | Password |
|---|---|---|
| Admin (demo) | `admin@smartpetcare.test` | `Admin@1234` |

| Tab | What the admin can do |
|---|---|
| **Overview** | System reports: number of users, pets, AI detections, diet plans, breed profiles and health topics, and the last 30 days |
| **Users** | Search by name, email or phone; view an account (pets, detections, diet plans); delete an account with all its data (admin accounts cannot be deleted) |
| **Breeds** | Edit any breed health profile (overview, weight and life span, health issues and their linked Health Guide topic, care, diet notes, sources, reviewer); delete outdated profiles |
| **Health Guide** | Edit any health topic (title, summary, category, severity, symptoms, prevention and the other lists, Pakistan note, sources, reviewer); remove outdated topics |
| **Diet Rules** | Edit the diet calculator's values (energy factors for dogs and cats, treat %, water per kcal, weight warning). Each save is a new version; **Restore** brings back any earlier version or the original values. New diet plans use the newest version; saved plans keep theirs. |

Every form has **Cancel** (it asks before discarding changes) and shows problems next to the field.

**Admin account.** `npm run seed` (part of SETUP.bat) creates it and START.bat checks it on every
start, both using `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` from `backend/.env` (defaults
above). **Before going live, set your own email and a strong password there** and run
`npm run seed:admin --prefix backend` (anyone with the default password could otherwise sign in
as admin). An ordinary account is never turned into an admin; there is one admin account.

**Edits are kept.** Content changed or deleted in the Admin Panel is marked as such, and
`npm run seed` leaves it alone. Deleting only hides an item, so nothing is lost: to bring back the
original health and breed content (and undo all Admin Panel edits and deletes), run
`npm run seed --prefix backend -- --reset`.
