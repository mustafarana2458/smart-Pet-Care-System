"""
FastAPI app.

  GET  /health   -> {"status": "loading" | "ready" | "error", ...}
  POST /predict  -> multipart field "image"; returns the pipeline result.
                    422 {"code": "NOT_A_PET"} when no cat or dog is found,
                    400 {"code": "INVALID_IMAGE"} for unreadable files.

Only the Node API should call this service (it sends X-Service-Token).
Run with:  python -m app   (see app/__main__.py)
"""
from __future__ import annotations

import logging
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Header, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from . import config
from .pipeline import InvalidImageError, pipeline

log = logging.getLogger("ai-model")
logging.basicConfig(level=logging.INFO, format="[ai] %(message)s")
logging.getLogger("httpx").setLevel(logging.WARNING)  # hide per-request Hub logs

_state = {"status": "loading", "error": None}


def _load_models() -> None:
    """Load models in a background thread so /health answers immediately during startup."""
    try:
        log.info("Loading models (first run downloads ~450 MB into ai-model/models)...")
        pipeline.load()
        _state["status"] = "ready"
        log.info("Models ready.")
    except Exception as exc:  # noqa: BLE001 - report any loading problem through /health
        _state["status"] = "error"
        _state["error"] = str(exc)
        log.exception("Model loading failed")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    threading.Thread(target=_load_models, daemon=True).start()
    yield


app = FastAPI(title="Smart Pet Care System AI service", version="1.0.0", lifespan=lifespan)


def _error(status: int, code: str, message: str, **extra) -> JSONResponse:
    return JSONResponse(status_code=status, content={"code": code, "message": message, **extra})


@app.get("/health")
def health():
    return {
        "status": _state["status"],
        "error": _state["error"],
        "models": {"gate": config.GATE_MODEL_ID, "catBreeds": config.CAT_MODEL_ID},
        "thresholds": {"pet": config.PET_THRESHOLD, "lowConfidence": config.LOW_CONFIDENCE_THRESHOLD},
    }


@app.post("/predict")
def predict(image: UploadFile = File(...), x_service_token: str | None = Header(default=None)):
    # Plain `def` (not async): FastAPI runs it in a worker thread, so inference doesn't block the event loop.
    if config.SERVICE_TOKEN and x_service_token != config.SERVICE_TOKEN:
        raise HTTPException(status_code=401, detail="Invalid service token.")

    if _state["status"] != "ready":
        msg = "The AI models are still loading. Please try again in a moment." \
            if _state["status"] == "loading" else "The AI models failed to load."
        return _error(503, "MODELS_NOT_READY", msg)

    data = image.file.read(int(config.MAX_IMAGE_MB * 1024 * 1024) + 1)
    if len(data) > config.MAX_IMAGE_MB * 1024 * 1024:
        return _error(413, "IMAGE_TOO_LARGE", f"Image is larger than {config.MAX_IMAGE_MB:g} MB.")

    try:
        result = pipeline.predict(data)
    except InvalidImageError as exc:
        return _error(400, "INVALID_IMAGE", str(exc))

    if not result["isPet"]:
        return _error(
            422, "NOT_A_PET",
            "We couldn't find a cat or dog in this photo. Please upload a clear photo of one pet.",
            details=result,
        )

    log.info("%s -> %s (%.0f%%) in %d ms", result["species"], result["breed"],
             result["confidence"] * 100, result["inferenceMs"])
    return result
