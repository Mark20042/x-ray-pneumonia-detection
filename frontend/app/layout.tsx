import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import Script from "next/script";
import type { ReactNode } from "react";
import "./globals.css";

const uiFont = Archivo({
  subsets: ["latin"],
  variable: "--font-ui",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PneumoScan — chest X-ray pneumonia screening",
  description:
    "Upload a chest X-ray and get a pneumonia probability from a VGG16 transfer-learning model served on Modal. Images are never stored.",
};

/**
 * Antivirus / "safe browsing" extensions (Bitdefender here) inject attributes
 * such as `bis_skin_checked`, `bis_register` and `__processed_<uuid>__` into the
 * server-rendered document before React hydrates. React then reports a
 * hydration mismatch for every element it touches — including Next's own
 * internal wrappers, which application code cannot mark with
 * `suppressHydrationWarning`.
 *
 * This runs before React, patches `setAttribute`/`setAttributeNode` to ignore
 * exactly those names, scrubs any that were already written, and keeps sweeping
 * briefly (races with the extension, then stops). Scoped to development: the
 * names only matter for the dev-time hydration check, and production React does
 * not compare attributes.
 */
const EXTENSION_GUARD = `
(function () {
  var BLOCK = /^(?:bis_skin_checked|bis_register|bis_size|bis_id)$|^__processed_[0-9a-fA-F-]+__$/;
  function scrub(el) {
    if (!el || el.nodeType !== 1) return;
    for (var i = el.attributes.length - 1; i >= 0; i--) {
      if (BLOCK.test(el.attributes[i].name)) el.removeAttribute(el.attributes[i].name);
    }
  }
  function sweep() {
    var root = document.documentElement;
    if (!root) return;
    scrub(root);
    var all = root.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) scrub(all[i]);
  }
  var setAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    if (BLOCK.test(name)) return;
    return setAttribute.call(this, name, value);
  };
  var setAttributeNode = Element.prototype.setAttributeNode;
  if (setAttributeNode) {
    Element.prototype.setAttributeNode = function (attr) {
      if (attr && BLOCK.test(attr.name)) return null;
      return setAttributeNode.call(this, attr);
    };
  }
  sweep();
  document.addEventListener('DOMContentLoaded', sweep);
  window.addEventListener('load', sweep);
  var ticks = 0;
  var timer = setInterval(function () {
    sweep();
    if (++ticks > 40) clearInterval(timer);
  }, 200);
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${uiFont.variable} h-dvh overflow-hidden antialiased`}
        suppressHydrationWarning
      >
        {process.env.NODE_ENV === "development" && (
          <Script id="extension-hydration-guard" strategy="beforeInteractive">
            {EXTENSION_GUARD}
          </Script>
        )}
        {children}
      </body>
    </html>
  );
}
