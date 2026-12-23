"use client";

import type { RefObject } from "react";
import { gsap } from "@/shared/gsap";

const WORD = "Polowijen";

type CurtainProps = {
  rootRef?: RefObject<HTMLDivElement | null>;
  route?: boolean;
  entry?: boolean;
};

/**
 * Two olive panels that meet in the middle, carrying the wordmark, a rule and
 * a subline. `route` starts parked off-screen and hidden; `entry` is the
 * once-per-session landing cover, visible in the first paint.
 */
export function Curtain({ rootRef, route, entry }: CurtainProps) {
  return (
    <div
      ref={rootRef}
      className={route ? "kbp-curtain kbp-curtain--route" : "kbp-curtain"}
      data-entry-curtain={entry ? "" : undefined}
      aria-hidden="true"
    >
      <div className="kbp-curtain__panel" data-curtain-panel="top" />
      <div className="kbp-curtain__panel" data-curtain-panel="bottom" />
      <div className="kbp-curtain__content">
        <span className="kbp-curtain__word">
          {WORD.split("").map((letter, index) => (
            <span key={index} className="kbp-curtain__mask">
              <span className="kbp-curtain__letter" data-curtain-letter>
                {letter}
              </span>
            </span>
          ))}
        </span>
        <span className="kbp-curtain__rule" data-curtain-rule />
        <span className="kbp-curtain__sub" data-curtain-sub>
          Kampung Budaya · Malang
        </span>
      </div>
    </div>
  );
}

function parts(root: HTMLElement) {
  return {
    letters: root.querySelectorAll<HTMLElement>("[data-curtain-letter]"),
    rule: root.querySelector<HTMLElement>("[data-curtain-rule]"),
    sub: root.querySelector<HTMLElement>("[data-curtain-sub]"),
    top: root.querySelector<HTMLElement>('[data-curtain-panel="top"]'),
    bottom: root.querySelector<HTMLElement>('[data-curtain-panel="bottom"]'),
  };
}

/** Panels part, wordmark climbs out, rule retracts. Ends hidden. */
export function curtainReveal(root: HTMLElement, delay = 0) {
  const { letters, rule, sub, top, bottom } = parts(root);

  return gsap
    .timeline({
      delay,
      onComplete: () => gsap.set(root, { visibility: "hidden" }),
    })
    .to(letters, { yPercent: -110, duration: 0.4, ease: "power3.in", stagger: 0.015 }, 0)
    .to(rule, { scaleX: 0, duration: 0.35, ease: "power2.in" }, 0)
    .to(sub, { autoAlpha: 0, y: -8, duration: 0.3, ease: "power2.in" }, 0)
    .to(top, { yPercent: -100, duration: 0.7, ease: "malangan" }, 0.14)
    .to(bottom, { yPercent: 100, duration: 0.7, ease: "malangan" }, 0.18);
}

/** Panels close in, wordmark rises letter by letter, rule draws. */
export function curtainClose(root: HTMLElement, onCovered?: () => void) {
  const { letters, rule, sub, top, bottom } = parts(root);

  gsap.set(root, { visibility: "visible" });
  gsap.set(letters, { yPercent: 110 });
  gsap.set(rule, { scaleX: 0 });
  gsap.set(sub, { autoAlpha: 0, y: 10 });
  gsap.set(top, { yPercent: -100 });
  gsap.set(bottom, { yPercent: 100 });

  return gsap
    .timeline({ onComplete: onCovered })
    .to(top, { yPercent: 0, duration: 0.5, ease: "malangan" }, 0)
    .to(bottom, { yPercent: 0, duration: 0.5, ease: "malangan" }, 0.04)
    .to(letters, { yPercent: 0, duration: 0.45, ease: "malangan", stagger: 0.025 }, 0.14)
    .to(rule, { scaleX: 1, duration: 0.45, ease: "malangan" }, 0.28)
    .to(sub, { autoAlpha: 1, y: 0, duration: 0.35, ease: "malangan" }, 0.34);
}
