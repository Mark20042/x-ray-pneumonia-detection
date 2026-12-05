"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// `LungPlayer` is the only place lottie-react is imported, and it is only ever
// loaded in the browser (lottie-web touches `document` when evaluated).
const LungPlayer = dynamic(() => import("./LungPlayer"), { ssr: false });

/** The Lottie files shipped in `frontend/assets`, loaded on demand. */
const SCENES = {
  breathing: () => import("@/assets/BreathingExercise.json"),
  normal: () => import("@/assets/HappyLungs.json"),
} as const;

export type SceneName = keyof typeof SCENES;

/**
 * Artwork box of each clip, in its own viewBox units. Every file is exported
 * with a lot of empty canvas, so the scene is zoomed and re-centred to the
 * drawing; these bounds are the animated drawing's union, measured with
 * `getBBox()` over a full loop.
 */
const ARTWORK: Record<SceneName, { x: number; y: number; w: number; h: number }> = {
  breathing: { x: 74, y: 112, w: 170, h: 146 },
  normal: { x: 76, y: 61, w: 900, h: 836 },
};

/** How much of the frame the drawing should span once zoomed in. */
const FILL = 0.9;

export default function LungScene({
  scene,
  className,
}: {
  scene: SceneName;
  className?: string;
}) {
  const [data, setData] = useState<object | null>(null);
  const [motion, setMotion] = useState(true);

  // Decorative motion only: stand still when the OS is asked for less of it.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setMotion(!query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setData(null);

    SCENES[scene]()
      .then((module) => {
        if (cancelled) return;
        // JSON modules expose the document on `default`.
        const loaded = (module as unknown as { default?: object }).default ?? module;
        setData(loaded as object);
      })
      .catch(() => {
        // A missing asset leaves the frame empty; the text beside it still reads.
      });

    return () => {
      cancelled = true;
    };
  }, [scene]);

  // Zoom the drawing to the frame: move its centre onto the middle of the
  // viewBox, then scale about that point. Percentages resolve against the box.
  let zoom = "";
  if (data) {
    const view = data as { w?: number; h?: number };
    const art = ARTWORK[scene];
    if (view.w && view.h) {
      const scale = FILL * Math.min(view.w / art.w, view.h / art.h);
      const dx = ((view.w / 2 - scale * (art.x + art.w / 2)) / view.w) * 100;
      const dy = ((view.h / 2 - scale * (art.y + art.h / 2)) / view.h) * 100;
      zoom = `translate(${dx.toFixed(2)}%, ${dy.toFixed(2)}%) scale(${scale.toFixed(3)})`;
    }
  }

  return (
    <div className={className} aria-hidden="true">
      <div className="h-full w-full overflow-hidden">
        <div
          className="h-full w-full"
          // Origin at the top-left keeps the translate above in plain viewBox
          // units: p -> translate + scale * p.
          style={zoom ? { transform: zoom, transformOrigin: "0 0" } : undefined}
        >
          {data && <LungPlayer data={data} playing={motion} />}
        </div>
      </div>
    </div>
  );
}
