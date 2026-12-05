"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Renders its children only on the client, after hydration.
 *
 * Third-party browser extensions (antivirus "safe browsing" add-ons in
 * particular) stamp attributes such as `bis_skin_checked` onto the
 * server-rendered markup before React hydrates it. React then sees attributes
 * that are not in its own virtual tree and reports a hydration mismatch for
 * every touched element.
 *
 * Because the first client render (the hydration pass) also returns `null`,
 * there is nothing for React to diff, so the mismatch cannot be raised:
 * the tree is built fresh by React after mount instead of being adopted from
 * the server HTML.
 */
export default function ClientOnly({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return mounted ? <>{children}</> : null;
}
