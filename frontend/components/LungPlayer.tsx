"use client";

import { Lottie, type LottieHandle } from "lottie-react";
import { useEffect, useRef, useState } from "react";

/**
 * The clip itself. Only ever reached in the browser — `LungScene` imports this
 * file through `next/dynamic` with `ssr: false`, because `lottie-react` pulls
 * in lottie-web, which reads `document` when it is evaluated.
 *
 * The clip is loaded with autoplay off and played from here instead, so
 * `playing` (and therefore the pause control in `LungScene`) is the only thing
 * that makes it move. A self-starting loop of more than five seconds with no
 * pause is what WCAG 2.2.2, level A, forbids.
 */
export default function LungPlayer({
  data,
  playing,
}: {
  data: object;
  playing: boolean;
}) {
  const animation = useRef<LottieHandle>(null);
  // The handle only exists once the clip has loaded; until then the effect
  // below has nothing to command, so it waits for this.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (playing) animation.current?.play();
    else animation.current?.pause();
  }, [playing, ready]);

  return (
    <Lottie
      src={data}
      loop
      autoplay={false}
      lottieRef={animation}
      subscriptions={{ ready: () => setReady(true) }}
      className="h-full w-full"
    />
  );
}
