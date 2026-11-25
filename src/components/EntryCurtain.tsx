"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/shared/gsap";

const KEY = "kbp-entry";

/**
 * Landing entry curtain. Rendered in the initial HTML so nothing flashes
 * underneath; the inline flag script in layout.tsx hides it before paint
 * for visitors who already saw it this session.
 */
export function EntryCurtain() {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const curtain = rootRef.current;
      if (!curtain) return;

      const seen = sessionStorage.getItem(KEY) === "1";
      sessionStorage.setItem(KEY, "1");

      if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        curtain.remove();
        return;
      }

      const mark = curtain.querySelector("[data-curtain-mark]");
      gsap
        .timeline()
        .to(mark, { autoAlpha: 0, duration: 0.3, ease: "power2.out" }, 0.26)
        .to(curtain, { yPercent: -100, duration: 0.76, ease: "malangan" }, 0.26)
        .set(curtain, { display: "none" });
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef} className="kbp-curtain" aria-hidden="true">
      <span data-curtain-mark className="kbp-curtain__mark">
        Polowijen
      </span>
    </div>
  );
}
