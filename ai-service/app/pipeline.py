"""
Two-stage pet recognition pipeline (CPU).

Stage 1: ConvNeXt-Tiny trained on ImageNet-1k ("gate" model)
  - dog score = 118 dog-breed classes + wild-dog look-alikes (wolf, coyote, dingo, dhole),
    because local street dogs are often seen as "dingo"
  - cat score = the 5 domestic-cat classes
  - if dog + cat < PET_THRESHOLD the image is rejected as "not a cat or dog"
  - otherwise the larger score decides cat vs dog
  - dog breeds come directly from the 118 breed classes; their confidence is measured
    against the whole dog score, so a dog that mostly looks like a "dingo" gets a low
    breed confidence (=> "possibly a mixed or local breed")

Stage 2 (cats only): ViT-B/16 fine-tuned on the Oxford-IIIT Pet dataset
  - only its 12 cat-breed outputs are used, so a "cat" can never get a dog breed
  - this model always picks one of 12 breeds, even for an ordinary domestic cat, so if
    ImageNet sees mostly a coat pattern (tabby / tiger cat / Egyptian cat) the result is
    flagged as "possibly a mixed or local breed"

Thresholds were tuned on a small set of real photos; see MODEL_CARD.md.
"""
from __future__ import annotations

import io
import threading
import time
from dataclasses import dataclass

import torch
from PIL import Image, ImageOps, UnidentifiedImageError
from transformers import AutoImageProcessor, AutoModelForImageClassification

from . import config
from .labels import (
    CAT_INDICES, DOG_INDICES, DOG_LOOKALIKE_INDICES, GENERIC_CAT_INDICES,
    OXFORD_CAT_BREEDS, clean_cat_name, clean_dog_name,
)

# Refuse absurdly large images (decompression bombs) instead of eating all RAM
Image.MAX_IMAGE_PIXELS = 50_000_000


class InvalidImageError(ValueError):
    """The uploaded bytes are not a readable image."""


@dataclass
class _Model:
    processor: object
    model: torch.nn.Module


class PetPipeline:
    def __init__(self) -> None:
        self._gate: _Model | None = None
        self._cat: _Model | None = None
        self._cat_label_ids: list[int] = []
        self._lock = threading.Lock()  # one inference at a time keeps CPU usage predictable

    # ── loading ────────────────────────────────────────────────────────────────
    @staticmethod
    def _load(model_id: str) -> _Model:
        # Use the local cache first (fast, works offline); download only if it's missing.
        try:
            processor = AutoImageProcessor.from_pretrained(model_id, local_files_only=True)
            model = AutoModelForImageClassification.from_pretrained(model_id, local_files_only=True)
        except OSError:
            processor = AutoImageProcessor.from_pretrained(model_id)
            model = AutoModelForImageClassification.from_pretrained(model_id)
        model.eval()
        return _Model(processor, model)

    def load(self) -> None:
        torch.set_num_threads(config.TORCH_THREADS)
        self._gate = self._load(config.GATE_MODEL_ID)
        self._cat = self._load(config.CAT_MODEL_ID)

        id2label = self._cat.model.config.id2label
        self._cat_label_ids = [int(i) for i, name in id2label.items() if name in OXFORD_CAT_BREEDS]
        if len(self._cat_label_ids) != len(OXFORD_CAT_BREEDS):
            raise RuntimeError(
                f"Cat model labels don't match the expected Oxford-IIIT Pet cat breeds "
                f"(found {len(self._cat_label_ids)} of {len(OXFORD_CAT_BREEDS)})."
            )
        # Warm-up so the first real request isn't slow
        self._predict_image(Image.new("RGB", (224, 224), (128, 128, 128)))

    @property
    def ready(self) -> bool:
        return self._gate is not None and self._cat is not None

    # ── helpers ────────────────────────────────────────────────────────────────
    @staticmethod
    def read_image(data: bytes) -> Image.Image:
        """Decode bytes into an upright RGB image (phone photos are rotated via EXIF)."""
        try:
            img = Image.open(io.BytesIO(data))
            img.load()
        except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
            raise InvalidImageError("The file is not a valid image.") from exc
        img = ImageOps.exif_transpose(img)
        return img.convert("RGB")

    @staticmethod
    @torch.inference_mode()
    def _probs(m: _Model, img: Image.Image) -> torch.Tensor:
        inputs = m.processor(images=img, return_tensors="pt")
        logits = m.model(**inputs).logits[0]
        return torch.softmax(logits, dim=-1)

    @staticmethod
    def _top_k(scores: dict[str, float], k: int = 3, total: float | None = None) -> list[dict]:
        """Top-k breeds with confidences relative to `total` (default: sum of the scores)."""
        total = total or sum(scores.values()) or 1.0
        ranked = sorted(scores.items(), key=lambda kv: kv[1], reverse=True)[:k]
        return [{"breed": name, "confidence": round(p / total, 4)} for name, p in ranked]

    # ── prediction ─────────────────────────────────────────────────────────────
    def _predict_image(self, img: Image.Image) -> dict:
        gate_probs = self._probs(self._gate, img)

        def mass(indices) -> float:
            return float(sum(float(gate_probs[i]) for i in indices))

        breed_p = mass(DOG_INDICES)
        dog_p = breed_p + mass(DOG_LOOKALIKE_INDICES)
        cat_p = mass(CAT_INDICES)
        pet_p = dog_p + cat_p

        top_idx = int(gate_probs.argmax())
        top_label = self._gate.model.config.id2label[top_idx].split(",")[0]

        if pet_p < config.PET_THRESHOLD:
            return {
                "isPet": False,
                "petProbability": round(pet_p, 4),
                "dogProbability": round(dog_p, 4),
                "catProbability": round(cat_p, 4),
                "topImagenetLabel": top_label,
            }

        species = "dog" if dog_p >= cat_p else "cat"
        reasons: list[str] = []

        if species == "dog":
            labels = self._gate.model.config.id2label
            scores: dict[str, float] = {}
            for i in DOG_INDICES:
                name = clean_dog_name(labels[i])
                scores[name] = scores.get(name, 0.0) + float(gate_probs[i])
            # Normalise against the full dog score (incl. look-alikes), not just the breeds
            top3 = self._top_k(scores, 3, total=dog_p)
            if breed_p / dog_p < 0.5:
                reasons.append("looks_like_local_dog")
        else:
            cat_probs = self._probs(self._cat, img)
            labels = self._cat.model.config.id2label
            scores = {clean_cat_name(labels[i]): float(cat_probs[i]) for i in self._cat_label_ids}
            top3 = self._top_k(scores, 3)
            generic_share = mass(GENERIC_CAT_INDICES) / cat_p if cat_p else 0.0
            if generic_share >= config.GENERIC_CAT_SHARE:
                reasons.append("looks_like_domestic_cat")

        confidence = top3[0]["confidence"]
        if confidence < config.LOW_CONFIDENCE_THRESHOLD:
            reasons.append("low_breed_score")

        return {
            "isPet": True,
            "species": species,
            "speciesConfidence": round((dog_p if species == "dog" else cat_p) / pet_p, 4),
            "petProbability": round(pet_p, 4),
            "breed": top3[0]["breed"],
            "confidence": confidence,
            "top3": top3,
            # True => show "Possibly a mixed or local breed" in the app
            "lowConfidence": bool(reasons),
            "lowConfidenceReasons": reasons,
        }

    def predict(self, data: bytes) -> dict:
        if not self.ready:
            raise RuntimeError("Models are not loaded yet.")
        img = self.read_image(data)
        started = time.perf_counter()
        with self._lock:
            result = self._predict_image(img)
        result["inferenceMs"] = round((time.perf_counter() - started) * 1000)
        result["models"] = {"gate": config.GATE_MODEL_ID, "catBreeds": config.CAT_MODEL_ID}
        return result


pipeline = PetPipeline()
