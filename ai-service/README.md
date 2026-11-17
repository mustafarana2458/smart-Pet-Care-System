# ai-service

Python FastAPI service for **AI breed detection** (cat vs dog, breed, confidence, top 3).
It runs on the CPU and is only called by the Node API server, never by the browser.
Models, datasets and limitations are documented in [MODEL_CARD.md](MODEL_CARD.md).

## Setup (Windows, one time)

From the **project root**:

```powershell
npm run setup:ai
```

This creates `ai-service\.venv` with Python 3.13, installs CPU-only PyTorch and the other
packages (≈ 1 GB), and downloads the two models (≈ 450 MB) into `ai-service\models\`.

<details><summary>Manual setup (same result)</summary>

```powershell
cd ai-service
py -3.13 -m venv .venv
.venv\Scripts\python -m pip install --upgrade pip
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m app.download_models
```
</details>

## Run

`npm run dev` in the project root starts the client, the API server **and** this service.
To run it alone: `npm run dev:ai` (or `ai-service\.venv\Scripts\python -m app`).

## API

| Method | Path | Description |
|---|---|---|
| GET | `/health` | `{"status": "loading" \| "ready" \| "error"}` |
| POST | `/predict` | multipart field `image`. Returns `species`, `breed`, `confidence`, `top3`, `lowConfidence`. `422 NOT_A_PET` if no cat or dog is found, `400 INVALID_IMAGE` for unreadable files. Requires `X-Service-Token` if `AI_SERVICE_TOKEN` is set. |

Interactive docs: http://127.0.0.1:8000/docs (while the service is running).
