"""Entry point: `python -m app` starts the API server on AI_HOST:AI_PORT (default 127.0.0.1:8000)."""
import uvicorn

from . import config

if __name__ == "__main__":
    uvicorn.run("app.main:app", host=config.HOST, port=config.PORT, log_level="info")
