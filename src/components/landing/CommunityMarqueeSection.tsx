"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/shared/gsap";

export interface MarqueePhoto {
  src: string;
  alt: string;
}

const FRAME_SHAPES = [
  "w-[15rem] sm:w-[19rem] aspect-[3/4]",
  "w-[19rem] sm:w-[26rem] aspect-[4/3]",
  "w-[16rem] sm:w-[21rem] aspect-[4/5]",
  "w-[18rem] sm:w-[23rem] aspect-square",
  "w-[15.5rem] sm:w-[20rem] aspect-[3/4]",
] as const;

/**
 * Community running horizontal photo strip ("foto berjalan") matching Image 15-16:
 * varied aspect-ratio frames scrolling smoothly and infinitely across the screen.
 */
export function CommunityMarqueeSection({
  eyebrow,
  lead,
  images,
}: {
  eyebrow: string;
  lead: string;
  images: MarqueePhoto[];
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const track = trackRef.current;
      if (!track || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const tween = gsap.to(track, {
        xPercent: -50,
        duration: 44,
        ease: "none",
        repeat: -1,
      });

      const onEnter = () => gsap.to(tween, { timeScale: 0.2, duration: 0.45, ease: "power2.out" });
      const onLeave = () => gsap.to(tween, { timeScale: 1, duration: 0.45, ease: "power2.out" });

      track.addEventListener("pointerenter", onEnter);
      track.addEventListener("pointerleave", onLeave);

      return () => {
        track.removeEventListener("pointerenter", onEnter);
        track.removeEventListener("pointerleave", onLeave);
        tween.kill();
      };
    },
    { scope: sectionRef, dependencies: [images.length] }
  );

  if (!images.length) return null;

  const renderSequence = (copyKey: string, hidden = false) => (
    <div
      aria-hidden={hidden || undefined}
      className="flex shrink-0 items-start gap-[var(--grid-gap)] pr-[var(--grid-gap)]"
    >
      {images.map((item, idx) => {
        const shape = FRAME_SHAPES[idx % FRAME_SHAPES.length];
        return (
          <figure key={`${copyKey}-${item.src}-${idx}`} className={`media-frame shrink-0 ${shape}`}>
            <img
              src={item.src}
              alt={hidden ? "" : item.alt}
              loading="lazy"
              draggable={false}
            />
          </figure>
        );
      })}
    </div>
  );

  return (
    <section ref={sectionRef} className="bg-[var(--ground)] pt-[clamp(4rem,8vw,7rem)] pb-[clamp(5rem,9vw,8.5rem)]">
      <div className="kbp-container">
        <div className="kbp-grid">
          <div className="col-1-6">
            <span className="suptitle text-[var(--ink)]">{eyebrow}</span>
            <p className="font-display mt-5 text-[clamp(1.35rem,2.2vw,2rem)] leading-[1.24] text-[var(--ink)]">
              {lead}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-[clamp(3rem,6vw,5rem)] overflow-x-auto md:overflow-hidden">
        <div
          ref={trackRef}
          className="flex w-max items-start will-change-transform"
        >
          {renderSequence("a", false)}
          {renderSequence("b", true)}
        </div>
      </div>
    </section>
  );
}
