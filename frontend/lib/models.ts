export type ModelMetrics = {
  train_images: number;
  val_images: number;
  test_images: number;
  epochs: number;
  train_accuracy: number;
  train_loss: number;
  val_accuracy: number;
  val_loss: number;
  test_accuracy: number;
  test_loss: number;
};

export type ModelOption = {
  key: string;
  label: string;
  shortLabel: string;
  input: string;
  summary: string;
  metrics: ModelMetrics;
};

/**
 * Mirrors `backend/registry.py` so the UI can render the reported metrics even
 * when the Modal endpoint is cold or not yet deployed. Keep both in sync.
 */
export const MODEL_OPTIONS: ModelOption[] = [
  {
    key: "vgg16",
    label: "VGG16 transfer learning",
    shortLabel: "VGG16",
    input: "RGB · 100×100",
    summary:
      "ImageNet VGG16 backbone with frozen convolutional layers and a 256-128-64 dense head, trained for 10 epochs.",
    metrics: {
      train_images: 5226,
      val_images: 16,
      test_images: 624,
      epochs: 10,
      train_accuracy: 0.9585,
      train_loss: 0.1112,
      val_accuracy: 0.8125,
      val_loss: 0.2967,
      test_accuracy: 0.9054,
      test_loss: 0.2687,
    },
  },
  {
    key: "cnn",
    label: "Custom CNN (from scratch)",
    shortLabel: "Custom CNN",
    input: "grayscale · 100×100",
    summary:
      "Three conv/pool blocks (64-128-256 filters) followed by a dense 64 head, trained for 10 epochs.",
    metrics: {
      train_images: 5226,
      val_images: 16,
      test_images: 624,
      epochs: 10,
      train_accuracy: 0.9791,
      train_loss: 0.0554,
      val_accuracy: 1.0,
      val_loss: 0.0285,
      test_accuracy: 0.7756,
      test_loss: 1.1887,
    },
  },
];

export const DEFAULT_MODEL_KEY = "vgg16";

export function modelOption(key: string): ModelOption {
  return MODEL_OPTIONS.find((option) => option.key === key) ?? MODEL_OPTIONS[0];
}

export function percent(value: number, digits = 1): string {
  return `${(value * 100).toFixed(digits)}%`;
}
