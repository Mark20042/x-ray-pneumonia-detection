"use client";

import { useEffect, useState } from "react";

import { MODEL_OPTIONS, percent } from "@/lib/models";

const TRUST_NOTES = [
  {
    title: "90.5% is this model's ceiling.",
    body: "Roughly one wrong call in ten across 624 unseen test images from a single paediatric dataset — enough for a demo, not for triage.",
  },
  {
    title: "The scratch CNN overfits.",
    body: "97.9% on training data but 77.6% on test (loss 1.19 vs 0.06), which is why VGG16 is the default.",
  },
  {
    title: "Validation numbers are noise.",
    body: "Only 16 validation images, so val accuracy swung between 68% and 100% across epochs.",
  },
  {
    title: "One dataset, one scanner profile.",
    body: "Trained on Kaggle chest X-rays; behaviour on another hospital's images is unknown and would need re-validation.",
  },
  {
    title: "Not a medical device.",
    body: "No clearance, no calibration study, no clinician in the loop. Confirm any finding with a radiologist.",
  },
];

export default function TrustDialog() {
  // Opens on first paint so the caveat cannot be missed; the same value on the
  // server and the client, so it cannot cause a hydration mismatch.
  const [open, setOpen] = useState(true);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="soft-btn shrink-0 px-2.5 py-1.5 text-[9.5px] font-semibold tracking-[0.12em] uppercase"
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          className="h-3 w-3"
          aria-hidden="true"
        >
          <circle cx="8" cy="8" r="6.2" />
          <path d="M8 7.4v3.5M8 5.1v.3" strokeLinecap="round" />
        </svg>
        Trust &amp; limits
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#12161C]/40 p-3 backdrop-blur-[3px] sm:p-6"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="trust-dialog-title"
            onClick={(event) => event.stopPropagation()}
            className="soft-card relative flex max-h-[92dvh] w-full max-w-[33rem] flex-col overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close notice"
              className="absolute top-3 right-3 grid h-6 w-6 place-items-center rounded-full text-[10px] text-[#12161C]/45 transition hover:bg-[#12161C]/8 hover:text-[#12161C]"
            >
              ✕
            </button>

            <div className="min-h-0 flex-1 overflow-y-auto">
              <header className="px-5 pt-4 pb-3.5 pr-11">
                <p className="label">Model report</p>
                <h2
                  id="trust-dialog-title"
                  className="font-display mt-1.5 text-[1.65rem] t-ink"
                >
                  How far can you trust this?
                </h2>
                <p className="mt-1.5 text-[10px] leading-[1.65] t-muted">
                  Accuracy is the share of 624 images held out of training that the model labels
                  correctly. These figures are copied from the training notebooks, not recomputed
                  here.
                </p>
              </header>

              <section className="border-t border-[#12161C]/10 px-5 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="label">Checkpoint</span>
                  <span className="num text-[8.5px] tracking-[0.1em] uppercase t-faint">
                    accuracy · loss
                  </span>
                </div>

                <ul className="mt-1">
                  {MODEL_OPTIONS.map((option, index) => {
                    const isDefault = option.key === "vgg16";
                    return (
                      <li
                        key={option.key}
                        className={[
                          "flex items-center justify-between gap-3 py-2",
                          index > 0 ? "border-t border-[#12161C]/8" : "",
                        ].join(" ")}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={[
                              "h-1.5 w-1.5 shrink-0 rounded-full",
                              isDefault ? "bg-[#2A4C9E]" : "bg-[#12161C]/22",
                            ].join(" ")}
                          />
                          <span className="truncate text-[11.5px] font-semibold t-ink">
                            {option.shortLabel}
                          </span>
                          {isDefault && (
                            <span className="shrink-0 rounded-full border border-[#2A4C9E]/25 px-1.5 py-[1px] text-[7.5px] font-semibold tracking-[0.1em] uppercase text-[#2A4C9E]">
                              default
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-baseline gap-2.5">
                          <span className="num text-[15px] font-semibold t-ink">
                            {percent(option.metrics.test_accuracy)}
                          </span>
                          <span className="num text-[10px] t-faint">
                            {option.metrics.test_loss.toFixed(3)}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section className="border-t border-[#12161C]/10 px-5 py-3">
                <p className="label">What this number leaves out</p>
                <ol className="mt-2 space-y-2">
                  {TRUST_NOTES.map((note, index) => (
                    <li key={note.title} className="flex gap-2.5">
                      <span className="num mt-[1.5px] w-3 shrink-0 text-[9px] font-semibold text-[#2A4C9E]/70">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <p className="text-[10.5px] leading-[1.6] t-muted">
                        <span className="font-semibold t-ink">{note.title}</span> {note.body}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[#12161C]/10 px-5 py-3">
              <p className="text-[9.5px] leading-[1.5] t-muted">
                Predictions are not a diagnosis. Never act on this output alone.
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="soft-btn shrink-0 bg-[#12161C] px-4 py-2 text-[9.5px] font-semibold tracking-[0.16em] text-[#F6F7FA] uppercase hover:bg-[#1F242C]"
              >
                I understand
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
