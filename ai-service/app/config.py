"""
Configuration from environment variables (ai-service/.env).

Model files are cached inside ai-service/models/ so the project is self-contained
and nothing is written to the user's global Hugging Face cache.
"""
import os
from pathlib import Path

from dotenv import load_dotenv

SERVICE_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(SERVICE_ROOT / ".env")


def _float(name: str, default: float) -> float:
    try:
        return float(os.getenv(name, default))
    except ValueError:
        return default


# Where Hugging Face downloads/caches model weights (must be set before importing transformers)
MODEL_DIR = Path(os.getenv("MODEL_DIR", SERVICE_ROOT / "models")).resolve()
os.environ.setdefault("HF_HOME", str(MODEL_DIR))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
# Once the models are downloaded, run fully offline: no network calls to the Hub at startup
# or in the background. (app.download_models sets HF_HUB_OFFLINE=0 to allow downloading.)
if (MODEL_DIR / "hub").is_dir():
    os.environ.setdefault("HF_HUB_OFFLINE", "1")

HOST = os.getenv("AI_HOST", "127.0.0.1")
PORT = int(os.getenv("AI_PORT", "8000"))

# Shared secret: the Node server sends it in the "X-Service-Token" header.
# Empty = no check (fine for local development; set it in any deployed environment).
SERVICE_TOKEN = os.getenv("AI_SERVICE_TOKEN", "")

# Hugging Face model ids (pinned so results are reproducible for the report)
GATE_MODEL_ID = os.getenv("GATE_MODEL_ID", "facebook/convnext-tiny-224")
CAT_MODEL_ID = os.getenv("CAT_MODEL_ID", "deyakovleva/vit-base-oxford-iiit-pets")

# Decision thresholds, tuned on real photos (see MODEL_CARD.md)
# - minimum combined cat-or-dog probability; below it the photo is rejected as "not a pet"
PET_THRESHOLD = _float("PET_THRESHOLD", 0.25)
# - top breed confidence below this => "possibly a mixed or local breed" warning
LOW_CONFIDENCE_THRESHOLD = _float("LOW_CONFIDENCE_THRESHOLD", 0.40)
# - share of generic coat-pattern classes (tabby etc.) above this => "possibly mixed/local" for cats
GENERIC_CAT_SHARE = _float("GENERIC_CAT_SHARE", 0.70)

MAX_IMAGE_MB = _float("MAX_IMAGE_MB", 10)
# Use a limited number of CPU threads so the service doesn't starve the rest of the machine
TORCH_THREADS = int(os.getenv("TORCH_THREADS", str(max(1, min(4, os.cpu_count() or 1)))))
