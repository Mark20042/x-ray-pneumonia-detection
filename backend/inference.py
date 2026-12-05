"""In-memory image preprocessing and Keras inference.

Nothing is written to disk: the uploaded bytes live in a BytesIO buffer for the
duration of the request and are dropped afterwards.
"""

from __future__ import annotations

import io
import os
import threading
import time

import numpy as np
from PIL import Image, UnidentifiedImageError

from .registry import DEFAULT_MODEL_KEY, DISCLAIMER, ModelSpec, model_spec

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
DECISION_THRESHOLD = 0.5
LABELS = ("NORMAL", "PNEUMONIA")


class InvalidImageError(ValueError):
    """Raised when the uploaded payload is not a readable image."""


def prepare_image(payload: bytes, spec: ModelSpec) -> tuple[np.ndarray, dict]:
    """Decode an image in memory and turn it into the batch the model expects."""
    if not payload:
        raise InvalidImageError("The uploaded file is empty.")

    try:
        with Image.open(io.BytesIO(payload)) as source:
            source.load()
            info = {
                "width": source.width,
                "height": source.height,
                "format": source.format or "unknown",
                "bytes": len(payload),
            }
            image = source.convert(spec.color_mode)
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise InvalidImageError("That file is not a readable image (PNG or JPEG).") from exc

    resized = image.resize((spec.input_size, spec.input_size), Image.BILINEAR)
    array = np.asarray(resized, dtype=np.float32) / 255.0
    if spec.channels == 1:
        array = array[..., np.newaxis]  # (H, W) -> (H, W, 1)
    return array[np.newaxis, ...], info


class ModelStore:
    """Loads Keras models lazily and keeps them warm per container."""

    def __init__(self, models_dir: str | None = None) -> None:
        self.models_dir = models_dir or os.environ.get("MODELS_DIR", ".")
        self._models: dict[str, object] = {}
        self._lock = threading.Lock()

    def _load_model(self, spec: ModelSpec):
        import keras  # imported lazily so unit tests do not need TensorFlow

        path = os.path.join(self.models_dir, spec.filename)
        # compile=False: we only run inference, so the optimizer/metrics are irrelevant
        return keras.models.load_model(path, compile=False)

    def get(self, key: str | None = None):
        spec = model_spec(key)
        model = self._models.get(spec.key)
        if model is None:
            with self._lock:
                model = self._models.get(spec.key)
                if model is None:
                    model = self._load_model(spec)
                    self._models[spec.key] = model
        return model

    def warm_up(self) -> None:
        self.get(DEFAULT_MODEL_KEY)

    def predict(self, key: str | None, payload: bytes) -> dict:
        spec = model_spec(key)
        model = self.get(spec.key)
        batch, image_info = prepare_image(payload, spec)

        started = time.perf_counter()
        raw = model.predict(batch, verbose=0)
        latency_ms = (time.perf_counter() - started) * 1000.0

        pneumonia_probability = float(np.asarray(raw).reshape(-1)[0])
        pneumonia_probability = min(max(pneumonia_probability, 0.0), 1.0)
        normal_probability = 1.0 - pneumonia_probability
        is_pneumonia = pneumonia_probability >= DECISION_THRESHOLD

        return {
            "model": {
                "key": spec.key,
                "label": spec.label,
                "short_label": spec.short_label,
                "input": {
                    "size": spec.input_size,
                    "channels": spec.channels,
                    "color_mode": spec.color_mode,
                },
                "metrics": spec.metrics,
                "summary": spec.summary,
            },
            "prediction": LABELS[1] if is_pneumonia else LABELS[0],
            "pneumonia_probability": round(pneumonia_probability, 4),
            "normal_probability": round(normal_probability, 4),
            "confidence": round(max(pneumonia_probability, normal_probability), 4),
            "decision_threshold": DECISION_THRESHOLD,
            "inference_ms": round(latency_ms, 1),
            "image": image_info,
            "stored": False,
            "disclaimer": DISCLAIMER,
        }
