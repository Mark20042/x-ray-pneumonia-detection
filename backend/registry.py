"""Model metadata read from the training notebooks.

Numbers below are copied verbatim from the training runs recorded in
`Final_Trained.ipynb` / `Pneumonia_Detection_Pre_Trained.ipynb`.
Tests were run on the Kaggle `chest_xray` test split (624 images).
"""

from __future__ import annotations

from dataclasses import asdict, dataclass, field


@dataclass(frozen=True)
class ModelSpec:
    key: str
    label: str
    short_label: str
    filename: str
    color_mode: str  # PIL mode: "RGB" for VGG16, "L" for the scratch CNN
    channels: int
    input_size: int
    metrics: dict = field(default_factory=dict)
    summary: str = ""

    def public(self) -> dict:
        return asdict(self)


MODEL_SPECS: dict[str, ModelSpec] = {
    "vgg16": ModelSpec(
        key="vgg16",
        label="VGG16 transfer learning",
        short_label="VGG16",
        filename="xray_pre_trained.keras",
        color_mode="RGB",
        channels=3,
        input_size=100,
        summary=(
            "ImageNet VGG16 backbone with frozen convolutional layers and a "
            "256-128-64 dense head, trained for 10 epochs on 5,226 images."
        ),
        metrics={
            "train_images": 5226,
            "val_images": 16,
            "test_images": 624,
            "epochs": 10,
            "batch_size": 32,
            "train_accuracy": 0.9585,
            "train_loss": 0.1112,
            "val_accuracy": 0.8125,
            "val_loss": 0.2967,
            "test_accuracy": 0.9054,
            "test_loss": 0.2687,
            "source": "Pneumonia_Detection_Pre_Trained.ipynb / Final_Trained.ipynb",
        },
    ),
    "cnn": ModelSpec(
        key="cnn",
        label="Custom CNN (from scratch)",
        short_label="Custom CNN",
        filename="mymodel_trained.keras",
        color_mode="L",
        channels=1,
        input_size=100,
        summary=(
            "3 conv/pool blocks (64-128-256 filters) on grayscale 100x100 images, "
            "dense 64 head, 10 epochs on the same 5,226 images."
        ),
        metrics={
            "train_images": 5226,
            "val_images": 16,
            "test_images": 624,
            "epochs": 10,
            "batch_size": 4,
            "train_accuracy": 0.9791,
            "train_loss": 0.0554,
            "val_accuracy": 1.0,
            "val_loss": 0.0285,
            "test_accuracy": 0.7756,
            "test_loss": 1.1887,
            "source": "Final_Trained.ipynb",
        },
    ),
}

DEFAULT_MODEL_KEY = "vgg16"


def model_spec(key: str | None) -> ModelSpec:
    key = (key or DEFAULT_MODEL_KEY).strip().lower()
    if key not in MODEL_SPECS:
        raise KeyError(key)
    return MODEL_SPECS[key]


def public_models() -> list[dict]:
    return [spec.public() for spec in MODEL_SPECS.values()]


DISCLAIMER = (
    "Research prototype only. Predictions are not a diagnosis and must never "
    "replace a radiologist or a physician."
)
