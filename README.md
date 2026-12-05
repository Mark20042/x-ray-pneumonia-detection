# Pneumonia detection from chest X-rays — Next.js + FastAPI on Modal

Upload a chest X-ray, get a `NORMAL` / `PNEUMONIA` probability. The Next.js UI talks to a
FastAPI app served as a [Modal](https://modal.com) web endpoint that loads my trained Keras
models. **Images are never stored** — bytes live in memory for the length of one request.

```
frontend/                Next.js 16 (App Router, TypeScript, Tailwind v4) UI
backend/                 FastAPI + Keras inference (shared by Modal and local runs)
modal_app.py             Modal app definition (image, model weights, web endpoint)
xray_pre_trained.keras   VGG16 transfer-learning model  (default)
mymodel_trained.keras    custom CNN from scratch
```

## Screenshots

The UI is a single screen: upload on the left, result on the right, no page scroll.

**NORMAL result** — a healthy chest X-ray scored at 4.7% pneumonia probability.

![Normal prediction: no pneumonia pattern, 4.7% pneumonia probability](normal-prediction.png)

**PNEUMONIA result** — the same screen with a positive call at 99.8% confidence.

![Pneumonia prediction: pneumonia pattern detected, 99.8% confidence](pneumonia-prediction.png)

**Model report** — the trust panel that opens on load: both checkpoints, their accuracy and
loss, and the five things those numbers leave out.

![Model report dialog listing VGG16 at 90.5% accuracy and the custom CNN at 77.6%](model-report.png)

**Head-to-head evaluation** — test accuracy and test loss for both models on the 624-image
held-out split.

![Bar charts: custom CNN 77.56% accuracy / 1.1887 loss, pre-trained VGG16 90.54% / 0.2687](pneumonia-graph.png)

## What the notebooks actually contain

I read all three notebooks (`XRAY.ipynb`, `Pneumonia_Detection_Pre_Trained.ipynb`,
`Final_Trained.ipynb`). They are three iterations of the same experiment on the Kaggle
`chest_xray` dataset (5,226 train / 16 val / 624 test images, two classes).

| Model | Input | Train acc | Val acc | **Test acc** | **Test loss** |
|---|---|---|---|---|---|
| VGG16 transfer learning (`xray_pre_trained.keras`) | RGB 100×100×3 | 95.85% | 81.25% | **90.54%** | **0.2687** |
| Custom CNN (`mymodel_trained.keras`) | grayscale 100×100×1 | 97.91% | 100% | **77.56%** | **1.1887** |

Both are binary sigmoid models: `p ≥ 0.5` → PNEUMONIA, otherwise NORMAL.

**How much should you trust these numbers?**

* 90.5% is the honest headline for VGG16. It is still ~1 wrong call in 10 on 624 test images from
  a single paediatric dataset.
* The 16-image validation split is statistically meaningless (val accuracy swung between 68% and
  100% across epochs). Do not quote it.
* The scratch CNN looks great on training data (97.9%) and fails on unseen data (77.6%, loss 1.19).
  Classic overfitting — that is why VGG16 is the default.
* Loss ~0.27 for VGG16 means it is often confident but wrong; accuracy alone overstates real-world
  usefulness.
* Nothing here is validated on another hospital's images, calibrated, or cleared by a regulator.
  It is a research prototype, not a diagnostic device.

## Run locally

### 1. Backend (optional for UI work, required for predictions)

```bash
python -m venv .venv
.venv/Scripts/pip install -r requirements-dev.txt   # Windows
# source .venv/bin/activate && pip install -r requirements-dev.txt   # macOS / Linux
python -m uvicorn backend.api:create_app --factory --port 8000
```

`MODELS_DIR` defaults to the project root, where the `.keras` files live.

### 2. Frontend

```bash
cd frontend
cp .env.example .env.local        # NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
npm install
npm run dev                       # http://127.0.0.1:3000
```

## Deploy the model to Modal

```bash
pip install modal
python -m modal setup             # opens the browser once, then you can close it
modal serve modal_app.py          # temporary dev URL, live-reloads on edits
modal deploy modal_app.py         # persistent URL — use this one for the frontend
```

`modal deploy` prints something like
`https://<your-workspace>--xray-pneumonia-detection-api.modal.run`. That URL is the
`NEXT_PUBLIC_API_URL` for the frontend.

Both `.keras` files are baked into the image with `add_local_file(..., copy=True)` on first build
(~4 min); later deploys reuse the cached layer. TensorFlow is imported once per container at
startup (the FastAPI lifespan inside `create_app`), so the first request after idle pays a
~20 s cold start and the rest are fast.

## Deploy the frontend to Vercel

The UI is a static-prerendered Next.js app, so it needs no server. It reads exactly one
variable, `NEXT_PUBLIC_API_URL`.

### 1. Deploy the backend first

```bash
modal deploy modal_app.py
```

Copy the `https://…modal.run` URL it prints. The frontend cannot predict anything without it,
and because it is a `NEXT_PUBLIC_*` value Vercel bakes it in at **build** time — changing it later
means redeploying.

### 2. Push the repo to GitHub

Vercel imports from a Git host. From the project root:

```bash
git add .
git commit -m "Chest X-ray pneumonia screening app"
git remote add origin https://github.com/<you>/x-ray-pneumonia-detection.git
git push -u origin main
```

The two `.keras` files are ~97 MB together. They are not needed to build the UI but they do make
the clone slower; keep them, or move them to Modal only, as long as `modal_app.py` still finds
them when you deploy.

### 3. Import the project in Vercel

1. [vercel.com/new](https://vercel.com/new) → **Import Git Repository** → pick the repo.
2. **Root Directory** → **Edit** → choose `frontend`. This is the step people get wrong: the repo
   root is a Python project, and `frontend/` is the Next.js app.
3. Leave **Framework Preset** on `Next.js`. Build Command `next build`, Output Directory `.next`,
   Install Command `npm install` — all correct as detected.
4. Leave the Node.js version at the default 22.x (Next 16 requires Node ≥ 20.9).
5. Open **Environment Variables** and add:

   | Name | Value | Environments |
   |---|---|---|
   | `NEXT_PUBLIC_API_URL` | `https://<your-workspace>--xray-pneumonia-detection-api.modal.run` | Production, Preview, Development |

   No trailing slash. `https://`, because the deployed page is served over HTTPS and a plain
   `http://` API URL would be blocked as mixed content.
6. **Deploy.** First build takes 1–3 minutes.

### 4. Allow the Vercel origin in Modal

CORS defaults to `*`, so it works immediately — but for a locked-down deployment set the origin
explicitly in `modal_app.py` and redeploy the backend:

```python
.env({"ALLOWED_ORIGINS": "https://<project>.vercel.app,http://127.0.0.1:3000"})
```

### 5. Check the deployment

```bash
curl https://<project>.vercel.app                       # page HTML, 200
curl https://<your-workspace>--xray-pneumonia-detection-api.modal.run/health
```

Then open the site, upload a chest X-ray, and press **Analyze X-ray**. The first request after the
backend has been idle takes ~20 s while TensorFlow loads; later ones are a few hundred ms.

### CLI alternative

```bash
cd frontend
npx vercel            # preview deployment, links the folder on first run
npx vercel env add NEXT_PUBLIC_API_URL production
npx vercel --prod     # production deployment
```

### Notes

* Every change to `NEXT_PUBLIC_API_URL` needs a new deployment — it is compiled into the client
  bundle, not read at runtime.
* Custom domain: Vercel → Project → **Domains**. Add it to `ALLOWED_ORIGINS` too if you locked
  CORS down.
* Netlify, Cloudflare Pages or `npm run build && npm start` work the same way; only the single env
  var matters.

## API

```bash
curl $API/health
curl $API/models
curl -F "file=@xray.jpeg" -F "model=vgg16" $API/predict
```

```json
{
  "model": { "key": "vgg16", "label": "VGG16 transfer learning", "metrics": { "test_accuracy": 0.9054, "test_loss": 0.2687 } },
  "prediction": "PNEUMONIA",
  "pneumonia_probability": 0.9421,
  "normal_probability": 0.0579,
  "confidence": 0.9421,
  "decision_threshold": 0.5,
  "inference_ms": 214.7,
  "image": { "width": 1200, "height": 900, "format": "JPEG", "bytes": 184320 },
  "stored": false,
  "disclaimer": "Research prototype only. ..."
}
```

Errors: `400` unreadable image, `413` over 10 MB, `422` unknown model.

## Swapping the model

1. Drop the new `.keras` file in the project root and add an entry to `backend/registry.py`
   (filename, color mode, input size, metrics).
2. Add the same model to `frontend/lib/models.ts` so the UI can show its metrics.
3. Add an `add_local_file(...)` line in `modal_app.py` and redeploy.
