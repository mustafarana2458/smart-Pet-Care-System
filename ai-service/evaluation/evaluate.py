"""
Model evaluation for the FYP report (chapter 8).

Runs the real two-stage pipeline (the same code the app uses) on a folder of labelled
photos the models have never seen, and writes:

  summary.md            ready-to-paste summary with all headline numbers
  metrics.json          every metric in machine-readable form
  per_breed.csv         precision / recall / F1 / support per breed
  species_confusion.csv + .png    cat / dog / not-a-pet confusion matrix
  breed_confusion.csv   + .png    breed confusion matrix
  predictions.csv       one row per image
  misclassified.csv     images whose species or breed was wrong

Folder layout (see evaluation/README.md):
  eval-data/dog/<Breed name>/*.jpg     e.g. eval-data/dog/German Shepherd/
  eval-data/cat/<Breed name>/*.jpg     e.g. eval-data/cat/Persian/
  eval-data/dog/mixed/*.jpg            mixed / local (desi) dogs
  eval-data/cat/mixed/*.jpg            domestic / mixed cats
  eval-data/not_pet/*.jpg              anything that is not a cat or dog

Usage (from the project root):  npm run evaluate
   or:  ai-service\\.venv\\Scripts\\python -m evaluation.evaluate --data path\\to\\eval-data
"""
from __future__ import annotations

import argparse
import csv
import json
import statistics
import sys
import time
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path

SERVICE_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SERVICE_ROOT))

from app import config  # noqa: E402  (sets the model cache location)
from app.labels import DOG_INDICES, OXFORD_CAT_BREEDS, clean_cat_name, clean_dog_name  # noqa: E402

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
SPECIES = ["dog", "cat", "not_pet"]
MIXED = "mixed"


# ── helpers ──────────────────────────────────────────────────────────────────
def pct(x: float | None) -> str:
    return "n/a" if x is None else f"{x * 100:.1f}%"


def safe_div(a: float, b: float) -> float | None:
    return a / b if b else None


def valid_breed_names(pipeline) -> dict[str, dict[str, str]]:
    """Breed names the models can output, per species (lower-case → display name)."""
    dog_labels = pipeline._gate.model.config.id2label  # noqa: SLF001
    dogs = {clean_dog_name(dog_labels[i]) for i in DOG_INDICES}
    cats = {clean_cat_name(n) for n in OXFORD_CAT_BREEDS}
    return {"dog": {d.lower(): d for d in dogs}, "cat": {c.lower(): c for c in cats}}


def collect_images(data_dir: Path, valid: dict[str, dict[str, str]]) -> tuple[list[dict], list[str]]:
    """Walk the folder layout and return labelled image entries plus warnings."""
    items, warnings = [], []
    for species in ("dog", "cat"):
        sp_dir = data_dir / species
        if not sp_dir.is_dir():
            continue
        for breed_dir in sorted(p for p in sp_dir.iterdir() if p.is_dir()):
            folder = breed_dir.name
            if folder.lower() == MIXED:
                breed = None
            else:
                breed = valid[species].get(folder.lower())
                if breed is None:
                    warnings.append(f'Skipped folder "{species}/{folder}": not a breed name the {species} model outputs '
                                    f"(see evaluation/README.md for the exact names).")
                    continue
            for img in sorted(breed_dir.iterdir()):
                if img.suffix.lower() in IMAGE_EXTS:
                    items.append({"path": img, "true_species": species, "true_breed": breed, "mixed": breed is None})
    not_pet = data_dir / "not_pet"
    if not_pet.is_dir():
        for img in sorted(not_pet.rglob("*")):
            if img.suffix.lower() in IMAGE_EXTS:
                items.append({"path": img, "true_species": "not_pet", "true_breed": None, "mixed": False})
    return items, warnings


def save_confusion_png(matrix: list[list[int]], row_labels: list[str], col_labels: list[str], title: str, path: Path) -> bool:
    """Heat-map of a confusion matrix (rows = actual, columns = predicted). False if matplotlib is missing."""
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except ImportError:
        return False
    width = max(5.0, 0.55 * len(col_labels) + 2.5)
    height = max(4.0, 0.5 * len(row_labels) + 2.5)
    fig, ax = plt.subplots(figsize=(width, height))
    ax.imshow(matrix, cmap="Blues", aspect="auto")
    ax.set_xticks(range(len(col_labels)), labels=col_labels, rotation=60, ha="right", fontsize=8)
    ax.set_yticks(range(len(row_labels)), labels=row_labels, fontsize=8)
    ax.set_xlabel("Predicted")
    ax.set_ylabel("Actual")
    ax.set_title(title)
    peak = max((max(r) for r in matrix), default=0) or 1
    for i, row in enumerate(matrix):
        for j, v in enumerate(row):
            if v:
                ax.text(j, i, str(v), ha="center", va="center", fontsize=8, color="white" if v > peak / 2 else "black")
    fig.tight_layout()
    fig.savefig(path, dpi=150)
    plt.close(fig)
    return True


def write_csv(path: Path, header: list[str], rows: list[list]) -> None:
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)


# ── main ─────────────────────────────────────────────────────────────────────
def main() -> int:
    parser = argparse.ArgumentParser(description="Evaluate the breed-detection pipeline on unseen photos.")
    parser.add_argument("--data", default=str(SERVICE_ROOT / "evaluation" / "eval-data"), help="evaluation data folder")
    parser.add_argument("--out", default=None, help="output folder (default: evaluation/results/<timestamp>)")
    args = parser.parse_args()

    data_dir = Path(args.data).resolve()
    if not data_dir.is_dir():
        print(f"Data folder not found: {data_dir}")
        return 1

    print("Loading models...", flush=True)
    from app.pipeline import InvalidImageError, pipeline  # imported late: loading takes a few seconds
    pipeline.load()

    valid = valid_breed_names(pipeline)
    items, warnings = collect_images(data_dir, valid)
    for w in warnings:
        print(f"WARNING: {w}")
    if not items:
        print(f"No photos found in {data_dir}. Add photos as described in evaluation/README.md and run again.")
        return 1

    out_dir = Path(args.out) if args.out else SERVICE_ROOT / "evaluation" / "results" / datetime.now().strftime("%Y-%m-%d_%H%M%S")
    out_dir.mkdir(parents=True, exist_ok=True)

    # ── run the pipeline ────────────────────────────────────────────────────
    records = []
    for n, item in enumerate(items, 1):
        rel = item["path"].relative_to(data_dir).as_posix()
        started = time.perf_counter()
        try:
            r = pipeline.predict(item["path"].read_bytes())
        except InvalidImageError:
            print(f"  [{n}/{len(items)}] {rel}: unreadable image, skipped")
            continue
        ms = (time.perf_counter() - started) * 1000
        if r["isPet"]:
            pred_species, pred_breed = r["species"], r["breed"]
            top3 = [t["breed"] for t in r["top3"]]
            conf, low = r["confidence"], r["lowConfidence"]
        else:
            pred_species, pred_breed, top3, conf, low = "not_pet", None, [], None, False
        records.append({**item, "rel": rel, "pred_species": pred_species, "pred_breed": pred_breed,
                        "top3": top3, "confidence": conf, "low_confidence": low, "ms": ms})
        if n % 10 == 0 or n == len(items):
            print(f"  {n}/{len(items)} photos processed", flush=True)

    # ── species metrics ─────────────────────────────────────────────────────
    present_species = [s for s in SPECIES if any(r["true_species"] == s for r in records)]
    sp_matrix = [[sum(1 for r in records if r["true_species"] == a and r["pred_species"] == p) for p in SPECIES] for a in SPECIES]
    species_correct = sum(1 for r in records if r["true_species"] == r["pred_species"])
    species_metrics = {}
    for i, s in enumerate(SPECIES):
        tp = sp_matrix[i][i]
        predicted = sum(sp_matrix[k][i] for k in range(len(SPECIES)))
        actual = sum(sp_matrix[i])
        species_metrics[s] = {"precision": safe_div(tp, predicted), "recall": safe_div(tp, actual), "support": actual}
    pets = [r for r in records if r["true_species"] != "not_pet"]
    not_pets = [r for r in records if r["true_species"] == "not_pet"]

    # ── breed metrics (photos with a known breed) ───────────────────────────
    breed_recs = [r for r in records if r["true_breed"]]
    top1 = sum(1 for r in breed_recs if r["pred_breed"] == r["true_breed"])
    top3 = sum(1 for r in breed_recs if r["true_breed"] in r["top3"])
    species_ok = [r for r in breed_recs if r["pred_species"] == r["true_species"]]
    top1_given_species = sum(1 for r in species_ok if r["pred_breed"] == r["true_breed"])

    classes = sorted({r["true_breed"] for r in breed_recs})
    per_breed = []
    for c in classes:
        tp = sum(1 for r in breed_recs if r["true_breed"] == c and r["pred_breed"] == c)
        support = sum(1 for r in breed_recs if r["true_breed"] == c)
        predicted = sum(1 for r in breed_recs if r["pred_breed"] == c)
        p, rc = safe_div(tp, predicted), safe_div(tp, support)
        f1 = safe_div(2 * p * rc, p + rc) if p is not None and rc is not None and (p + rc) else None
        top3_c = sum(1 for r in breed_recs if r["true_breed"] == c and c in r["top3"])
        per_breed.append({"breed": c, "species": next(r["true_species"] for r in breed_recs if r["true_breed"] == c),
                          "precision": p, "recall": rc, "f1": f1, "top3_recall": safe_div(top3_c, support), "support": support})

    OTHER, WRONG = "other breed", "wrong species / rejected"
    cols = classes + [OTHER, WRONG]

    def col_for(r):
        if r["pred_species"] != r["true_species"]:
            return WRONG
        return r["pred_breed"] if r["pred_breed"] in classes else OTHER

    br_matrix = [[sum(1 for r in breed_recs if r["true_breed"] == a and col_for(r) == c) for c in cols] for a in classes]

    # ── mixed / local photos ────────────────────────────────────────────────
    mixed = [r for r in records if r["mixed"]]
    mixed_flagged = sum(1 for r in mixed if r["pred_species"] == r["true_species"] and r["low_confidence"])

    times = [r["ms"] for r in records]
    metrics = {
        "dataset": {"folder": str(data_dir), "photos": len(records), "pets": len(pets), "not_pet": len(not_pets),
                    "breed_labelled": len(breed_recs), "mixed": len(mixed), "breeds": len(classes)},
        "species": {"accuracy": safe_div(species_correct, len(records)), "per_class": species_metrics,
                    "confusion": {"labels": SPECIES, "matrix": sp_matrix},
                    "not_pet_rejection_rate": safe_div(sum(1 for r in not_pets if r["pred_species"] == "not_pet"), len(not_pets)),
                    "pet_false_rejection_rate": safe_div(sum(1 for r in pets if r["pred_species"] == "not_pet"), len(pets))},
        "breed": {"top1_accuracy": safe_div(top1, len(breed_recs)), "top3_accuracy": safe_div(top3, len(breed_recs)),
                  "top1_accuracy_when_species_correct": safe_div(top1_given_species, len(species_ok)),
                  "per_breed": per_breed, "confusion": {"labels_actual": classes, "labels_predicted": cols, "matrix": br_matrix}},
        "mixed": {"photos": len(mixed), "species_accuracy": safe_div(sum(1 for r in mixed if r["pred_species"] == r["true_species"]), len(mixed)),
                  "flagged_low_confidence_rate": safe_div(mixed_flagged, len(mixed))},
        "speed_ms": {"mean": statistics.mean(times) if times else None, "median": statistics.median(times) if times else None},
        "models": {"gate": config.GATE_MODEL_ID, "catBreeds": config.CAT_MODEL_ID},
        "thresholds": {"pet": config.PET_THRESHOLD, "lowConfidence": config.LOW_CONFIDENCE_THRESHOLD, "genericCatShare": config.GENERIC_CAT_SHARE},
        "generated": datetime.now().isoformat(timespec="seconds"),
    }

    # ── write files ─────────────────────────────────────────────────────────
    (out_dir / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    write_csv(out_dir / "per_breed.csv", ["breed", "species", "precision", "recall", "f1", "top3_recall", "support"],
              [[b["breed"], b["species"], *[("" if b[k] is None else f"{b[k]:.4f}") for k in ("precision", "recall", "f1", "top3_recall")], b["support"]] for b in per_breed])
    write_csv(out_dir / "species_confusion.csv", ["actual \\ predicted", *SPECIES], [[s, *row] for s, row in zip(SPECIES, sp_matrix)])
    write_csv(out_dir / "breed_confusion.csv", ["actual \\ predicted", *cols], [[c, *row] for c, row in zip(classes, br_matrix)])
    pred_rows = [[r["rel"], r["true_species"], r["true_breed"] or ("mixed" if r["mixed"] else ""), r["pred_species"], r["pred_breed"] or "",
                  "" if r["confidence"] is None else f"{r['confidence']:.4f}", "; ".join(r["top3"]), r["low_confidence"], f"{r['ms']:.0f}"] for r in records]
    header = ["image", "true_species", "true_breed", "pred_species", "pred_breed", "confidence", "top3", "low_confidence", "ms"]
    write_csv(out_dir / "predictions.csv", header, pred_rows)
    write_csv(out_dir / "misclassified.csv", header,
              [row for row, r in zip(pred_rows, records) if r["pred_species"] != r["true_species"] or (r["true_breed"] and r["pred_breed"] != r["true_breed"])])
    png_ok = save_confusion_png([[sp_matrix[SPECIES.index(a)][SPECIES.index(p)] for p in present_species] for a in present_species],
                                present_species, present_species, "Species: cat / dog / not a pet", out_dir / "species_confusion.png")
    if classes:
        # rows = actual breeds; columns = predicted breeds + "other breed" + "wrong species / rejected"
        png_ok = save_confusion_png(br_matrix, classes, cols, "Breed confusion matrix", out_dir / "breed_confusion.png") and png_ok

    lines = [
        "# Breed detection evaluation", "",
        f"Generated {metrics['generated']} on {len(records)} photos ({len(pets)} pets, {len(not_pets)} non-pets; "
        f"{len(breed_recs)} with a known breed across {len(classes)} breeds, {len(mixed)} mixed/local).", "",
        "| Metric | Result |", "|---|---|",
        f"| Species accuracy (cat / dog / not a pet) | {pct(metrics['species']['accuracy'])} |",
        f"| Non-pet photos correctly rejected | {pct(metrics['species']['not_pet_rejection_rate'])} |",
        f"| Pet photos wrongly rejected | {pct(metrics['species']['pet_false_rejection_rate'])} |",
        f"| Breed top-1 accuracy | {pct(metrics['breed']['top1_accuracy'])} |",
        f"| Breed top-3 accuracy | {pct(metrics['breed']['top3_accuracy'])} |",
        f"| Breed top-1 accuracy when the species was correct | {pct(metrics['breed']['top1_accuracy_when_species_correct'])} |",
        f"| Mixed/local photos flagged \"possibly mixed or local\" | {pct(metrics['mixed']['flagged_low_confidence_rate'])} |",
        f"| Average time per photo (CPU) | {metrics['speed_ms']['mean']:.0f} ms |", "",
        "## Per breed", "", "| Breed | Precision | Recall | F1 | Top-3 recall | Photos |", "|---|---|---|---|---|---|",
        *[f"| {b['breed']} | {pct(b['precision'])} | {pct(b['recall'])} | {pct(b['f1'])} | {pct(b['top3_recall'])} | {b['support']} |" for b in per_breed],
        "", "## Notes", "",
        f"- Models: {config.GATE_MODEL_ID} (gate + dog breeds), {config.CAT_MODEL_ID} (cat breeds).",
        f"- Thresholds: pet {config.PET_THRESHOLD}, low confidence {config.LOW_CONFIDENCE_THRESHOLD}, domestic-cat share {config.GENERIC_CAT_SHARE}.",
        "- Breed accuracy counts a photo as wrong if the species was wrong or the photo was rejected.",
        "- Valid only if the test photos were not part of the models' training data "
        "(e.g. the team's own photos, not Oxford-IIIT Pet, Stanford Dogs or ImageNet).",
    ]
    if not png_ok:
        lines.append("- PNG charts were not created because matplotlib is not installed (pip install -r requirements-eval.txt).")
    for w in warnings:
        lines.append(f"- {w}")
    (out_dir / "summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    print("\n" + "\n".join(lines[4:14]))
    print(f"\nResults written to {out_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
