# Smart Pet Care System: Project Guide

A short guide to what the app does, how to run it and how each part works.
Final Year Project, Department of CS & IT, The University of Lahore.

---

## 1. Overview

Smart Pet Care System is a web app for cat and dog owners in Pakistan. It works on computers and phones.

| Module | What the user can do |
|---|---|
| **Login and dashboard** | Create an account and sign in. New passwords need at least 8 characters with an uppercase and a lowercase letter, a digit and a special character. The dashboard shows your pets, recent AI detections and diet plans. |
| **Account emails** | A welcome email and an email confirmation link on sign-up, and a "new sign-in" alert (date, time, browser and device) every time the account is signed in to. |
| **Pet profiles** | Add, edit and delete pets: name, cat or dog, breed, gender, age, weight, neutered or not, activity level, notes and a photo. |
| **AI breed detection** | Upload a photo. The app says if it is a cat or a dog and which breed it most likely is (top 3 with confidence). The result can be saved to a pet. |
| **Health guidance** | 32 health topics (diseases, parasites, skin, emergencies, vaccination, care), seasonal alerts and 133 breed health profiles. |
| **Diet plan** | Daily calories, food grams, meals per day, water and treats for each pet, saved per pet and printable. |
| **Vet locator** | Find vet clinics across Pakistan on a map: search by city or area, nearest to me, call, and directions. |
| **Admin Panel** | For the administrator only: system reports, search and delete users, edit or delete breed profiles and health topics, and change the diet rules (with version history and restore). |
| **Appearance** | Choose an accent colour (9 presets or your own), a theme (Light, Dark, Darker, Accent dark, Accent light, System), background tint and font size. Colours are checked automatically for readable contrast (WCAG AA). |

---

## 2. How to run on Windows

### First time: SETUP.bat

Double-click **SETUP.bat** in the project folder. It:

1. Checks for **Node.js**, **Python 3.13** and **MongoDB Community Server**. If one is missing, it offers to install it with winget (Windows asks before each one).
2. Installs the website and server packages (npm).
3. Keeps the ready **backend\.env** file as it is (it is never overwritten) and creates the other settings files.
4. Creates the Python environment for the AI (about 1 GB) and downloads the two AI models (about 450 MB).
5. Loads the health guide, breed profiles and vet clinics into MongoDB, and creates the demo account with sample pets.

It takes **5 to 20 minutes** the first time, depending on the internet speed. It needs an internet connection and about **3 GB** of free disk space. It is safe to run again.

### Every day: START.bat

Double-click **START.bat**. It checks that MongoDB is running (and starts it if needed), starts the website, the server and the AI service together, and opens **http://localhost:5173** in the browser. Keep its window open while using the app; close it to stop the app.

**Demo login:** `demo@smartpetcare.test` / `Demo@1234`

**Admin login:** `admin@smartpetcare.test` / `Admin@1234` (opens the **Admin Panel**; see section 9). START.bat prints both logins.

### Common problems

| Problem | Fix |
|---|---|
| "MongoDB is not running" | Press Win + R, type `services.msc`, find **MongoDB** and click **Start**. Then run START.bat again. |
| "Port 5000 or 5173 is already in use" | The app is probably already open in another window. Use that window, or close it and run START.bat again. |
| Breed Detection says "The AI service is not running" | The AI takes a few seconds to load after START.bat. Wait for `[ai] Models ready.` in the window, then click **Check again**. If it never appears, run SETUP.bat again. |
| Vet Locator shows "Google Maps unavailable, showing our clinic map" | Google could not be reached (no internet, or the key is not allowed for this address). The app keeps working on our own clinic map. |
| The sign-in page says "Connecting to the server…" | The server is still starting. Wait a few seconds; the page continues by itself. |
| No emails arrive | Emails are switched off until a Gmail account is added (see *Account emails* below). Everything else works without them. |

---

## 3. Tech stack and architecture

| Part | Folder | Technology |
|---|---|---|
| Website | `frontend/` | React 18, Vite, Tailwind CSS, MapLibre GL, Google Maps JavaScript API |
| Server (API) | `backend/` | Node.js, Express, Mongoose, JWT login in an httpOnly cookie, Zod validation, Nodemailer (Gmail emails) |
| Database | (installed service) | MongoDB Community Server |
| AI service | `ai-model/` | Python 3.13, FastAPI, PyTorch (CPU), Hugging Face Transformers |

```
   Browser (phone or computer)
              |
              v
   React frontend  (port 5173)
              |   /api requests
              v
   Node.js / Express backend  (port 5000) ------> MongoDB
              |                                   (users, pets, detections, diet plans,
              |   pet photo                        health topics, breed profiles, clinics)
              v
   Python FastAPI AI service  (port 8000)
   ConvNeXt-Tiny + ViT-Base models
```

The browser only talks to the backend. Only the backend talks to MongoDB and to the AI service.

---

## 4. AI breed detection

### The two models

No new model was trained. Two public, pre-trained models are combined:

| Model | Trained on | Used for |
|---|---|---|
| **ConvNeXt-Tiny** (`facebook/convnext-tiny-224`) | ImageNet-1k: 1.28 million images, 1,000 classes, including 118 dog breeds and 5 cat classes | Cat, dog or "not a pet", and the **dog breed** |
| **ViT-Base** (`deyakovleva/vit-base-oxford-iiit-pets`) | Fine-tuned on the Oxford-IIIT Pet dataset (37 breeds, 7,349 images) | The **cat breed** (12 cat breeds) |

### How one detection works

1. The user uploads a photo on the Breed Detection page. The backend sends it to the AI service.
2. The photo is turned upright (using the camera rotation data) and resized to 224 × 224.
3. ConvNeXt-Tiny scores all 1,000 classes. The dog score is the sum of the 118 dog breeds plus dog look-alikes (wolf, coyote, dingo, dhole). The cat score is the sum of the 5 cat classes.
4. If dog + cat is below **0.25**, the answer is "not a cat or dog".
5. If the dog score is higher, the top 3 dog breeds are returned.
6. If the cat score is higher, the ViT-Base model runs and returns the top 3 of its 12 cat breeds.
7. A **"possibly a mixed or local breed"** warning is shown when the top breed is below **40%** confidence, when a dog mostly looks like the dingo/wolf type (typical of desi dogs), or when at least **70%** of a cat's score comes from coat-pattern classes such as tabby (typical of ordinary house cats).
8. The result is saved. It can be applied to an existing pet or used to create a new pet, and it links to that breed's health profile.

**Speed** (CPU only, measured on the development laptop): about **45 ms** per dog photo and about **170 ms** per cat photo (cats run both models). Loading the models when the app starts takes a few seconds.

### Known limits

- **Mixed and desi breeds** are not separate classes. They are matched to the closest known breed and shown with the warning.
- **Similar-looking breeds** can be confused, for example Siberian Husky, Husky (Eskimo Dog) and Alaskan Malamute. The top 3 list shows the close alternatives.
- Only 118 dog breeds and 12 cat breeds are covered. One pet per photo works best; hidden or upside-down pets may be rejected.

Full details, the threshold tests and references: **[ai-model/MODEL_CARD.md](ai-model/MODEL_CARD.md)**.

---

## 5. Health guidance and breed profiles

**Health guide: 32 topics** in 7 groups: infectious diseases (8, for example rabies, parvo, distemper, cat flu), parasites (4), skin (3), emergencies (4, for example heat stroke and poisoning), conditions (5), vaccination schedules for dogs and cats (2) and everyday care (6). Each topic lists symptoms, causes, prevention, vet care, first aid, urgent signs, a note for Pakistan, whether it can spread to people, and its sources. **Seasonal alerts** (for example heat stroke in summer) are shown by month.

**Breed profiles: 133 breeds.** 22 full profiles (15 dogs, 7 cats), 73 short profiles (67 dogs, 6 cats) and 38 basic dog profiles, so every breed the AI can return has a profile. Profiles cover typical weight, life span, common health problems, care and diet notes.

**Sources used:** Merck Veterinary Manual, Cornell Feline Health Center, WSAVA vaccination and nutrition guidelines, American Veterinary Medical Association, International Cat Care, Companion Animal Parasite Council (CAPC), ESCCAP, ASPCA Animal Poison Control, WHO and CDC fact sheets; for breeds also *Breed Predispositions to Disease in Dogs and Cats* (Gough, Thomas, O'Neill), UC Davis Veterinary Genetics Laboratory, Orthopedic Foundation for Animals, University of Cambridge (BOAS), American Kennel Club and The Cat Fanciers' Association.

Every health, breed health and diet screen (and the diet printout) shows: *"This information is for general awareness and does not constitute veterinary diagnosis or treatment."* with a **Find a vet** button.

---

## 6. Diet plan

The daily energy need is calculated in two steps:

- **RER** (resting energy requirement) = **70 × (body weight in kg)^0.75** kcal per day
- **Daily energy** = RER × **life-stage factor**

| Life stage | Dog factor | Cat factor |
|---|---|---|
| Puppy under 4 months / kitten | 3.0 | 2.5 |
| Puppy from 4 months until adult size | 2.0 | – |
| Adult, neutered, normal activity | 1.6 | 1.2 |
| Adult, not neutered, normal activity | 1.8 | 1.4 |
| Adult, low activity | 1.4 | 1.0 |
| Adult, active | 2.0 | 1.4 (neutered) / 1.6 (not neutered) |
| Adult, working dog | 3.0 | – |
| Senior (normal activity) | 1.4 | 1.2 |

Dogs are puppies until 10 to 18 months depending on adult size, and seniors in the last quarter of their expected life span. Cats are kittens until 1 year and seniors from 10 years. Sources: WSAVA, AAHA 2021 nutrition guidelines and AAHA/AAFP life stage guidelines.

**Worked example:** an adult, neutered dog of **20 kg** with normal activity.

- RER = 70 × 20^0.75 = 70 × 9.46 = **662 kcal/day**
- Daily energy = 662 × 1.6 = **1,059 kcal/day**
- Dry food (3,500 kcal per kg if the label value is not entered) = 1,059 ÷ 3,500 × 1,000 = **about 303 g per day**, split into 2 meals
- Treats: at most 10% of daily energy (about 106 kcal). Water: about 1 ml per kcal (about 1.1 litres)

The numbers above are the original **diet rules**. The administrator can change the factors, the treat limit, the water amount and the weight warning in **Admin Panel → Diet Rules**. Each change is saved as a new version, any earlier version can be restored, and every saved plan keeps the rules it was made with.

---

## 7. Vet locator

The Vet Locator has two map modes, with a switch above the map:

- **Google Map:** a Google map that shows **Google's vet clinics** for the chosen area together with **our own clinics** (paw pins). Users can search an area, see details and get directions.
- **Our Map:** a 3D MapLibre map with **our stored clinics**, area search and directions.

**Automatic fallback:** if Google cannot be used (no internet, Google takes longer than 5 seconds, or the key is refused), the page switches to **Our Map** by itself and shows *"Google Maps unavailable, showing our clinic map"*. The page never shows an empty map or an error page. Nothing returned by Google is saved.

**Our clinic data:** 85 clinics in 31 cities, stored in MongoDB: 13 Lahore clinics collected by hand, 14 clinics in other cities taken from the clinics' own websites, and 58 clinics imported from OpenStreetMap. The data files are in `backend/src/seed/data/` (`vetClinics.js`, `vetClinicsPakistan.js`, `vetClinicsOsm.js`). All clinics are marked *unverified* until they are checked by phone.

---

## 8. APIs

The Vet Locator uses a **Google Maps API key** for the **Maps JavaScript API** and the **Places API**. The key is stored in the backend's settings file, **`backend\.env`**, as `GOOGLE_MAPS_API_KEY`. To change it, replace the value in that file and restart the app with START.bat.

### Account emails

The app sends its emails through **Gmail** (with the Nodemailer library). They are **off until a Gmail account is added**; sign-up and sign-in work the same either way, and if sending ever fails the app simply carries on.

To switch them on:

1. Use a Gmail account with **2-Step Verification** turned on.
2. Open **myaccount.google.com/apppasswords**, create an **App Password** (for example named *Smart Pet Care System*) and copy the 16-letter password.
3. In **`backend\.env`** fill in `SMTP_USER` (the Gmail address) and `SMTP_PASS` (the App Password, not the normal Gmail password).
4. Restart START.bat. To check, open a terminal in the `backend` folder and run `npm run email:test`: a test email arrives in that Gmail inbox.

Email confirmation is gentle: until a user confirms, a reminder with a **Resend link** button is shown at the top of the app, but nothing is blocked. A confirmation link works once, for 24 hours.

---

## 9. Admin Panel

The Admin Panel covers the report's administration requirements (FR-12 to FR-15). Only the admin account can open it: ordinary users do not see the link, and the server refuses their admin requests (NFR-11).

**Login:** `admin@smartpetcare.test` / `Admin@1234`, then **Admin Panel** at the bottom of the menu. The email and password are set in **`backend\.env`** (`ADMIN_EMAIL`, `ADMIN_PASSWORD`); change the password before the app goes live.

| Tab | What the admin can do |
|---|---|
| **Overview** | System reports: totals of users, pets, AI detections, diet plans, breed profiles and health topics, plus the last 30 days |
| **Users** | Search users, view an account with its pets and activity, and delete an account with all its data |
| **Breeds** | Edit a breed profile (overview, weight, life span, health issues, care, diet notes, sources, reviewer) or delete an outdated one |
| **Health Guide** | Edit a health topic (summary, symptoms, prevention, first aid, sources, reviewer and more) or remove an outdated one |
| **Diet Rules** | Change the diet calculator's values, save them as a new version, or restore a previous version |

Every form has **Cancel**, and mistakes are shown next to the field. Changes made in the Admin Panel are kept when the content is reloaded; the original content can be restored with `npm run seed --prefix backend -- --reset` (see README).

---

## 10. Folder map

```
smart-pet-care/
  SETUP.bat, START.bat   first-time setup and daily start
  frontend/              React website: pages in src/pages, parts in src/components
  backend/               Express server: src/routes, src/controllers, src/models,
                         src/services (AI client, diet maths, maps), src/seed/data (all content)
  ai-model/              Python AI service: app/ (models and pipeline), MODEL_CARD.md
  scripts/               setup, start and packaging helpers
  README.md              full setup and troubleshooting
  CODE_GUIDE.md          how the code works and where to change things
```

For a file-by-file explanation, see **[CODE_GUIDE.md](CODE_GUIDE.md)**.
