"""FastAPI application served by Modal (and runnable locally)."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .inference import MAX_UPLOAD_BYTES, InvalidImageError, ModelStore
from .registry import DEFAULT_MODEL_KEY, DISCLAIMER, MODEL_SPECS, public_models


def _allowed_origins() -> list[str]:
    raw = os.environ.get("ALLOWED_ORIGINS", "*")
    origins = [origin.strip() for origin in raw.split(",") if origin.strip()]
    return origins or ["*"]


def create_app(store: ModelStore | None = None, warm_up: bool = True) -> FastAPI:
    store = store or ModelStore()

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        # Load the default Keras model once per container so the first
        # prediction is not paying the TensorFlow import cost.
        if warm_up:
            store.warm_up()
        yield

    app = FastAPI(
        title="X-ray pneumonia detection",
        version="1.0.0",
        description="Binary NORMAL / PNEUMONIA classification of chest X-rays.",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=_allowed_origins(),
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
        max_age=600,
    )

    @app.get("/")
    def root() -> dict:
        return {
            "service": "xray-pneumonia-detection",
            "endpoints": ["/health", "/models", "/predict"],
            "default_model": DEFAULT_MODEL_KEY,
            "disclaimer": DISCLAIMER,
        }

    @app.get("/health")
    def health() -> dict:
        return {
            "status": "ok",
            "loaded_models": sorted(store._models),  # noqa: SLF001 - cheap introspection
            "available_models": sorted(MODEL_SPECS),
        }

    @app.get("/models")
    def models() -> dict:
        return {"models": public_models(), "default_model": DEFAULT_MODEL_KEY}

    @app.post("/predict")
    def predict(
        file: UploadFile = File(...),
        model: str = Form(DEFAULT_MODEL_KEY),
    ) -> dict:
        if model.strip().lower() not in MODEL_SPECS:
            raise HTTPException(
                status_code=422,
                detail=f"Unknown model '{model}'. Choose one of: {', '.join(MODEL_SPECS)}",
            )

        payload = file.file.read(MAX_UPLOAD_BYTES + 1)
        if len(payload) > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=413,
                detail=f"Image is larger than {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
            )

        try:
            return store.predict(model, payload)
        except InvalidImageError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        finally:
            payload = b""  # noqa: F841 - drop the reference immediately

    return app
