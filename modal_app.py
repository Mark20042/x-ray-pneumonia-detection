"""Modal app that serves the Keras pneumonia models as a FastAPI endpoint.

Deploy:
    pip install modal
    python -m modal setup
    modal serve modal_app.py     # temporary dev URL (live reload)
    modal deploy modal_app.py    # persistent URL

The resulting URL is what you put in the frontend as NEXT_PUBLIC_API_URL.
"""

from __future__ import annotations

import modal

APP_NAME = "xray-pneumonia-detection"
MODELS_DIR = "/models"

api_image = (
    modal.Image.debian_slim(python_version="3.11")
    .pip_install(
        "tensorflow-cpu==2.17.1",
        "fastapi[standard]==0.115.6",
        "pillow==11.0.0",
        "python-multipart==0.0.20",
    )
    # .env() is a build step, so it has to come before any add_local_* call.
    .env(
        {
            "MODELS_DIR": MODELS_DIR,
            "TF_CPP_MIN_LOG_LEVEL": "2",
            "KERAS_BACKEND": "tensorflow",
        }
    )
    # copy=True turns these into build steps, so they must come before the
    # add_local_dir mount below. Baking the weights in avoids re-downloading
    # ~98 MB of .keras files on every cold start.
    .add_local_file(
        "xray_pre_trained.keras",
        remote_path=f"{MODELS_DIR}/xray_pre_trained.keras",
        copy=True,
    )
    .add_local_file(
        "mymodel_trained.keras",
        remote_path=f"{MODELS_DIR}/mymodel_trained.keras",
        copy=True,
    )
    # Last: mounted at container start, so backend/ edits do not rebuild layers.
    .add_local_dir("backend", remote_path="/root/backend")
)

app = modal.App(APP_NAME)


@app.function(
    image=api_image,
    cpu=2.0,
    memory=4096,
    timeout=120,
    scaledown_window=300,  # keep a warm container for 5 min between requests
    max_containers=4,
)
@modal.concurrent(max_inputs=8)
@modal.asgi_app()
def api():
    from backend.api import create_app

    return create_app()
