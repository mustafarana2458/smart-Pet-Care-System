"""
Pre-download both models into ai-service/models (about 450 MB, one time).
Usage:  python -m app.download_models
"""
import os
import time

os.environ["HF_HUB_OFFLINE"] = "0"  # this script must be allowed to download

from . import config  # noqa: E402  (sets HF_HOME before transformers is imported)
from transformers import AutoImageProcessor, AutoModelForImageClassification

if __name__ == "__main__":
    for model_id in (config.GATE_MODEL_ID, config.CAT_MODEL_ID):
        started = time.time()
        print(f"Downloading {model_id} ...", flush=True)
        AutoImageProcessor.from_pretrained(model_id)
        AutoModelForImageClassification.from_pretrained(model_id)
        print(f"  done in {time.time() - started:.0f}s", flush=True)
    print(f"All models are cached in {config.MODEL_DIR}")
