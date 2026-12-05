"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";

import LungScene from "@/components/LungScene";
import { MAX_UPLOAD_BYTES, analyzeImage, type PredictionResult } from "@/lib/api";
import { DEFAULT_MODEL_KEY, MODEL_OPTIONS, percent } from "@/lib/models";

type Status = "idle" | "running" | "done" | "error";

const ACCEPTED = ["image/png", "image/jpeg", "image/jpg", "image/webp"];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function SectionLabel({ index, children }: { index: string; children: string }) {
  return (
    <h2 className="label flex items-baseline gap-1.5">
      <span className="num text-[9.5px] tracking-[0.02em] text-[#2A4C9E]">{index}</span>
      {children}
    </h2>
  );
}

export default function Analyzer() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [modelKey, setModelKey] = useState(DEFAULT_MODEL_KEY);
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  function selectFile(next: File | null) {
    setError(null);
    setResult(null);
    setStatus("idle");

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    if (!next) {
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    if (!ACCEPTED.includes(next.type) && !/\.(png|jpe?g|webp)$/i.test(next.name)) {
      setFile(null);
      setPreviewUrl(null);
      setStatus("error");
      setError("Upload a PNG, JPEG or WebP image.");
      return;
    }

    if (next.size > MAX_UPLOAD_BYTES) {
      setFile(null);
      setPreviewUrl(null);
      setStatus("error");
      setError(`That image is ${formatBytes(next.size)} — the limit is 10 MB.`);
      return;
    }

    objectUrlRef.current = URL.createObjectURL(next);
    setPreviewUrl(objectUrlRef.current);
    setFile(next);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) selectFile(dropped);
  }

  async function run() {
    if (!file || status === "running") return;
    setStatus("running");
    setError(null);
    setResult(null);
    try {
      const prediction = await analyzeImage(file, modelKey);
      setResult(prediction);
      setStatus("done");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unexpected error.");
      setStatus("error");
    }
  }

  const selected = MODEL_OPTIONS.find((option) => option.key === modelKey) ?? MODEL_OPTIONS[0];
  const isPneumonia = result?.prediction === "PNEUMONIA";

  // The card fills the room under the headline, but stops at 30rem so a tall
  // desktop window does not turn it into a full-screen panel.
  return (
    <div className="soft-card flex h-full max-h-[30rem] w-full flex-col overflow-hidden">
      <div className="grid h-full min-h-0 md:grid-cols-[1.06fr_1fr]">
        {/* -------- upload -------- */}
        <section className="flex min-h-0 flex-col border-b border-[#12161C]/10 p-3.5 sm:p-4 md:border-b-0 md:border-r">
          <div className="flex items-center justify-between gap-2">
            <SectionLabel index="01">Chest X-ray</SectionLabel>
            {file && (
              <button
                type="button"
                onClick={() => selectFile(null)}
                className="text-[9.5px] font-semibold tracking-[0.14em] uppercase text-[#2A4C9E] underline decoration-[#2A4C9E]/40 underline-offset-2 hover:decoration-[#2A4C9E]"
              >
                Clear
              </button>
            )}
          </div>

          <div
            role="button"
            tabIndex={0}
            aria-label="Upload a chest X-ray image"
            onClick={() => inputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") inputRef.current?.click();
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={[
              "mt-2 flex min-h-[9.5rem] flex-1 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[0.55rem] border border-dashed px-4 text-center transition",
              dragging
                ? "border-[#2A4C9E] bg-[#DCE3F3]"
                : "border-[#12161C]/22 bg-[#E7EAEF] hover:border-[#2A4C9E]/60 hover:bg-[#E3E8F2]",
            ].join(" ")}
          >
            {previewUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Selected chest X-ray preview"
                  className="max-h-[min(11rem,calc(100%-2.75rem))] w-auto max-w-full rounded-[3px] object-contain shadow-[0_6px_14px_-12px_rgba(18,22,28,0.7)]"
                />
                <p className="num max-w-full truncate text-[9.5px] t-muted">
                  {file?.name} · {file ? formatBytes(file.size) : ""}
                </p>
                <p className="text-[9.5px] font-semibold tracking-[0.12em] uppercase text-[#2A4C9E]">
                  Click to replace
                </p>
              </>
            ) : (
              <>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  className="h-5 w-5 text-[#2A4C9E]"
                  aria-hidden="true"
                >
                  <path d="M12 16V4m0 0L8 8m4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" strokeLinecap="round" />
                </svg>
                <p className="text-[11.5px] font-semibold t-ink">Drop an X-ray or browse</p>
                <p className="num text-[9.5px] tracking-[0.04em] uppercase t-faint">
                  PNG · JPEG · WebP — 10 MB max
                </p>
              </>
            )}

            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
            />
          </div>

          <div className="mt-3 flex items-baseline justify-between gap-2">
            <SectionLabel index="02">Model</SectionLabel>
            <span className="num text-[9.5px] t-faint">
              {selected.input} · {selected.metrics.test_loss.toFixed(3)} loss
            </span>
          </div>

          <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2" role="radiogroup" aria-label="Model">
            {MODEL_OPTIONS.map((option) => {
              const active = option.key === modelKey;
              return (
                <button
                  key={option.key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  data-active={active}
                  onClick={() => setModelKey(option.key)}
                  className="seg"
                >
                  <span className="seg-dot" aria-hidden="true" />
                  <span className="text-[10.5px] font-semibold tracking-[0.1em] uppercase">
                    {option.shortLabel}
                  </span>
                  <span className="num ml-auto text-[10px] t-muted">
                    {percent(option.metrics.test_accuracy)}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={run}
            disabled={!file || status === "running"}
            className="soft-btn soft-btn-primary mt-3 w-full px-4 py-[0.55rem] text-[10.5px] font-semibold tracking-[0.18em] uppercase"
          >
            {status === "running" ? (
              <>
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#12161C]/25 border-t-[#12161C]" />
                Analyzing
              </>
            ) : (
              "Analyze X-ray"
            )}
          </button>
        </section>

        {/* -------- result -------- */}
        <section className="flex min-h-0 flex-col p-3.5 sm:p-4">
          <div className="flex items-baseline justify-between gap-2">
            <SectionLabel index="03">Result</SectionLabel>
            {status === "done" && result && (
              <span className="num text-[9.5px] t-muted">{percent(result.confidence)} conf.</span>
            )}
          </div>

          {status === "idle" && (
            <div className="mt-2 flex min-h-[9.5rem] flex-1 flex-col items-center justify-center gap-1 rounded-[0.55rem] border border-dashed border-[#12161C]/15 px-6 text-center">
              <p className="text-[11.5px] font-semibold t-ink">No prediction yet</p>
              <p className="max-w-[16rem] text-[10px] leading-[1.7] t-muted">
                You get the sigmoid score, where it sits against the 0.50 cut-off, and the
                model&apos;s own test metrics.
              </p>
            </div>
          )}

          {status === "running" && (
            <div className="mt-2 flex min-h-[9.5rem] flex-1 flex-col items-center justify-center gap-2 rounded-[0.55rem] border border-dashed border-[#12161C]/15 px-6 text-center">
              <p className="text-[11.5px] font-semibold t-ink">Reading the radiograph</p>
              <div className="scan-track h-1 w-full max-w-[9rem] rounded-full bg-[#D3D9E5]">
                <span className="scan-fill block h-full rounded-full bg-[#2A4C9E]" />
              </div>
              <p className="num text-[9px] tracking-[0.06em] uppercase t-muted">
                {selected.shortLabel} · cold start ≈ 20 s
              </p>
            </div>
          )}

          {status === "error" && (
            <div className="mt-2 flex min-h-[9.5rem] flex-1 flex-col justify-center gap-1.5 rounded-[0.55rem] border border-[#2A4C9E]/45 bg-[#DCE3F3] px-4">
              <p className="text-[11.5px] font-semibold text-[#2A4C9E]">Could not analyze that image</p>
              <p className="text-[10.5px] leading-[1.6] t-body">{error}</p>
            </div>
          )}

          {status === "done" && result && (
            <div className="mt-2 space-y-2.5">
              {/* White, because both clips carry their own white backdrop. */}
              <div className="flex min-h-[112px] flex-1 items-center justify-center overflow-hidden rounded-[0.55rem] border border-[#12161C]/12 bg-white">
                <LungScene
                  scene={isPneumonia ? "breathing" : "normal"}
                  className="h-[100px] w-[100px]"
                />
              </div>

              <div>
                <p
                  className={[
                    "font-display text-[1.4rem] leading-[1.1]",
                    isPneumonia ? "text-[#2A4C9E]" : "t-ink",
                  ].join(" ")}
                >
                  {isPneumonia ? "Pneumonia pattern" : "No pneumonia pattern"}
                </p>
                <p className="num text-[9px] tracking-[0.06em] uppercase t-muted">
                  {result.model.short_label} · {percent(result.confidence)} confidence
                </p>
              </div>

              <div>
                <div className="flex items-baseline justify-between">
                  <span className="label">Pneumonia probability</span>
                  <span className="num text-[13.5px] font-semibold t-ink">
                    {percent(result.pneumonia_probability)}
                  </span>
                </div>
                <div className="relative mt-1 h-2 w-full overflow-hidden rounded-full bg-[#D3D9E5] shadow-[inset_0_1px_3px_rgba(18,22,28,0.16)]">
                  <div
                    className={[
                      "h-full rounded-full",
                      result.pneumonia_probability >= result.decision_threshold
                        ? "bg-[#2A4C9E]"
                        : "bg-[#12161C]",
                    ].join(" ")}
                    style={{ width: `${result.pneumonia_probability * 100}%` }}
                  />
                  <div
                    className="absolute inset-y-0 w-0.5 bg-[#F6F7FA]"
                    style={{ left: `calc(${result.decision_threshold * 100}% - 1px)` }}
                    aria-hidden="true"
                  />
                </div>
                <div className="num mt-1 flex justify-between text-[8.5px] tracking-[0.04em] uppercase t-faint">
                  <span>normal</span>
                  <span>cut-off {percent(result.decision_threshold, 0)}</span>
                  <span>pneumonia</span>
                </div>
              </div>

              <dl className="flex items-stretch divide-x divide-[#12161C]/10 rounded-[0.55rem] border border-[#12161C]/8 bg-[#E7EAEF]">
                {[
                  ["Test acc", percent(Number(result.model.metrics.test_accuracy))],
                  ["Test loss", Number(result.model.metrics.test_loss).toFixed(3)],
                  ["Inference", `${result.inference_ms.toFixed(0)} ms`],
                ].map(([label, value]) => (
                  <div key={label} className="flex-1 px-2.5 py-1.5">
                    <dt className="text-[8px] font-semibold tracking-[0.12em] uppercase t-faint">
                      {label}
                    </dt>
                    <dd className="num text-[11px] font-medium t-ink">{value}</dd>
                  </div>
                ))}
              </dl>

              <p className="text-[9.5px] leading-[1.65] t-muted">{result.disclaimer}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
