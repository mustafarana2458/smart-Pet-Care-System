# Model evaluation (FYP report, chapter 8)

This measures how well breed detection works on **photos the models have never seen**,
using the same code as the app. Public datasets such as Oxford-IIIT Pet and Stanford Dogs
were (probably) part of the models' training data, so testing on them would overstate the
accuracy. Use the team's **own photos** instead.

## 1. Collect photos

Put photos in the matching folder under `eval-data/` (the folders already exist):

```
eval-data/
  dog/German Shepherd/      dog/Labrador Retriever/   dog/Golden Retriever/
  dog/Siberian Husky/       dog/Rottweiler/           dog/Doberman/
  dog/Pug/                  dog/Shih Tzu/             dog/Pomeranian/
  dog/Belgian Malinois/     dog/mixed/                (local / desi / mixed dogs)
  cat/Persian/   cat/Siamese/   cat/Bengal/   cat/British Shorthair/
  cat/Maine Coon/   cat/Ragdoll/   cat/mixed/          (domestic / mixed cats)
  not_pet/                                              (anything that is not a cat or dog)
```

| Folder | Suggested number of photos |
|---|---|
| Each breed folder | **15–20** (at least 10) |
| `dog/mixed`, `cat/mixed` | **30** each |
| `not_pet` | **50** (people, cars, rooms, food, birds, goats, toys, cartoons…) |

Guidelines:
- **One animal per photo**, clearly visible, from different angles, lighting and backgrounds.
- **Different animals**: avoid many photos of the same pet; at most 2–3 per individual.
- Use **real, sure labels**: only put a photo in a breed folder if the breed is known
  (owner, breeder papers or vet). If unsure, use `mixed`.
- Your own photos, or photos you have permission to use. **Not** from Oxford-IIIT Pet,
  Stanford Dogs or ImageNet.
- JPG, PNG or WebP. Any size (they are resized automatically).

You can add more breed folders. The folder name must be **exactly** a breed name the model
outputs (as shown in the app after detection), e.g. `Chow Chow`, `Boxer`, `Sphynx`.
The script prints a warning and skips folders with unknown names. Empty folders are ignored,
so the script works with whatever photos are present.

## 2. Run

From the project root (after `npm run setup`):

```powershell
npm run evaluate
```

The first run installs `matplotlib` for the charts. To use a different folder:
`npm run evaluate -- --data "D:\my-eval-photos"`.

## 3. Results

A new folder `evaluation/results/<date_time>/` contains:

| File | Contents |
|---|---|
| `summary.md` | Headline numbers and per-breed table, ready to paste into the report |
| `metrics.json` | All metrics |
| `per_breed.csv` | Precision, recall, F1, top-3 recall and number of photos per breed |
| `species_confusion.csv` / `.png` | Cat / dog / not-a-pet confusion matrix |
| `breed_confusion.csv` / `.png` | Breed confusion matrix (rows = actual, columns = predicted) |
| `predictions.csv` | Every photo with its prediction |
| `misclassified.csv` | Photos with a wrong species or breed (useful for the discussion) |

### What the metrics mean
- **Species accuracy**: cat, dog or not-a-pet predicted correctly.
- **Non-pet rejection rate**: share of `not_pet` photos correctly rejected.
- **Pet false-rejection rate**: share of real cat/dog photos wrongly rejected.
- **Breed top-1 / top-3 accuracy**: the true breed is the first / among the first three
  suggestions (a wrong species or rejection counts as wrong).
- **Precision** (per breed): of all photos predicted as this breed, how many really were.
  **Recall**: of all photos of this breed, how many were recognised. **F1** combines both.
- **Mixed flagged rate**: share of mixed/desi photos that showed the
  "possibly a mixed or local breed" warning.
