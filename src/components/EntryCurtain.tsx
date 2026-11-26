"use client";

import { useRef } from "react";
import { useGSAP } from "@/shared/gsap";
import { Curtain, curtainReveal } from "@/components/Curtain";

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
        curtain.style.display = "none";
        return;
      }

      // Hold the wordmark briefly before lifting; total ~1.5s.
      curtainReveal(curtain, 0.5);
    },
    { scope: rootRef }
  );

  return <Curtain rootRef={rootRef} entry />;
}
