export const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000").replace(
  /\/+$/,
  "",
);

export type PredictionResult = {
  model: {
    key: string;
    label: string;
    short_label: string;
    input: { size: number; channels: number; color_mode: string };
    metrics: Record<string, number | string>;
    summary: string;
  };
  prediction: "NORMAL" | "PNEUMONIA";
  pneumonia_probability: number;
  normal_probability: number;
  confidence: number;
  decision_threshold: number;
  inference_ms: number;
  image: { width: number; height: number; format: string; bytes: number };
  stored: false;
  disclaimer: string;
};

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export async function analyzeImage(file: File, modelKey: string): Promise<PredictionResult> {
  const body = new FormData();
  body.append("file", file);
  body.append("model", modelKey);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/predict`, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(90_000),
    });
  } catch {
    throw new Error(
      `Could not reach the model service at ${API_BASE}. Start it with "modal serve modal_app.py" and set NEXT_PUBLIC_API_URL.`,
    );
  }

  if (!response.ok) {
    let detail = `${response.status} ${response.statusText}`;
    try {
      const payload = (await response.json()) as { detail?: unknown };
      if (typeof payload.detail === "string") detail = payload.detail;
    } catch {
      /* keep the status text */
    }
    throw new Error(detail);
  }

  return (await response.json()) as PredictionResult;
}
