"use client";

import { useCallback, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { gsap, useGSAP } from "@/shared/gsap";

export interface ShowcaseSlide {
  src: string;
  alt: string;
}

type SlideState = {
  active: number;
  outgoing: number | null;
  dir: 1 | -1;
  seq: number;
};

const SLIDE_GAP_PCT = 103;

/**
 * Full-frame interactive image showcase matching the editorial reference:
 * renders 1 full landscape image at a time, with floating Prev/Next cursor
 * and a directional slide transition separated by a warm-ground gap.
 */
export function ImageShowcaseSlider({ slides }: { slides: ShowcaseSlide[] }) {
  const rootRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const cursorRef = useRef<HTMLDivElement>(null);

  const [state, setState] = useState<SlideState>({
    active: 0,
    outgoing: null,
    dir: 1,
    seq: 0,
  });
  const [cursorSide, setCursorSide] = useState<"prev" | "next">("next");

  const step = useCallback(
    (dir: 1 | -1) => {
      if (slides.length <= 1) return;
      setState((prev) => {
        const nextIndex = (prev.active + dir + slides.length) % slides.length;
        return {
          active: nextIndex,
          outgoing: prev.active,
          dir,
          seq: prev.seq + 1,
        };
      });
    },
    [slides.length]
  );

  useGSAP(
    () => {
      const items = slideRefs.current.filter((el): el is HTMLDivElement => el !== null);
      if (!items.length) return;

      const { active, outgoing, dir, seq } = state;
      const inEl = items[active];
      const outEl = outgoing !== null ? items[outgoing] : null;
      if (!inEl) return;

      items.forEach((el, idx) => {
        gsap.killTweensOf(el);
        const img = el.querySelector("img");
        if (img) gsap.killTweensOf(img);

        if (idx !== active && idx !== outgoing) {
          gsap.set(el, { autoAlpha: 0, xPercent: 0, zIndex: 0 });
        }
      });

      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (seq === 0 || !outEl || outEl === inEl || reducedMotion) {
        if (outEl && outEl !== inEl) {
          gsap.set(outEl, { autoAlpha: 0, xPercent: 0, zIndex: 0 });
        }
        gsap.set(inEl, { autoAlpha: 1, xPercent: 0, zIndex: 2 });
        return;
      }

      gsap.set(outEl, { autoAlpha: 1, xPercent: 0, zIndex: 1 });
      gsap.set(inEl, { autoAlpha: 1, xPercent: dir * SLIDE_GAP_PCT, zIndex: 2 });

      const inImg = inEl.querySelector("img");
      if (inImg) {
        gsap.fromTo(
          inImg,
          { scale: 1.05 },
          { scale: 1, duration: 0.92, ease: "power3.out", overwrite: "auto" }
        );
      }

      gsap.to(outEl, {
        xPercent: -dir * SLIDE_GAP_PCT,
        duration: 0.82,
        ease: "power3.inOut",
        overwrite: "auto",
        onComplete: () => {
          gsap.set(outEl, { autoAlpha: 0, xPercent: 0, zIndex: 0 });
        },
      });

      gsap.to(inEl, {
        xPercent: 0,
        duration: 0.82,
        ease: "power3.inOut",
        overwrite: "auto",
      });
    },
    { scope: rootRef, dependencies: [state.seq, slides.length] }
  );

  // Floating Prev/Next cursor tracking on desktop fine pointers.
  useGSAP(
    () => {
      const viewport = viewportRef.current;
      const cursor = cursorRef.current;
      if (!viewport || !cursor) return;

      const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!finePointer || reducedMotion) return;

      gsap.set(cursor, { xPercent: -50, yPercent: -50, scale: 0, autoAlpha: 0 });
      const xTo = gsap.quickTo(cursor, "x", { duration: 0.2, ease: "power3.out" });
      const yTo = gsap.quickTo(cursor, "y", { duration: 0.2, ease: "power3.out" });

      const onEnter = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const rect = viewport.getBoundingClientRect();
        setCursorSide(event.clientX < rect.left + rect.width / 2 ? "prev" : "next");
        gsap.set(cursor, { x: event.clientX, y: event.clientY });
        gsap.to(cursor, {
          scale: 1,
          autoAlpha: 1,
          duration: 0.2,
          ease: "power3.out",
          overwrite: "auto",
        });
      };

      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const rect = viewport.getBoundingClientRect();
        setCursorSide(event.clientX < rect.left + rect.width / 2 ? "prev" : "next");
        xTo(event.clientX);
        yTo(event.clientY);
      };

      const onLeave = () => {
        gsap.to(cursor, {
          scale: 0,
          autoAlpha: 0,
          duration: 0.16,
          ease: "power2.in",
          overwrite: "auto",
        });
      };

      viewport.addEventListener("pointerenter", onEnter);
      viewport.addEventListener("pointermove", onMove);
      viewport.addEventListener("pointerleave", onLeave);

      return () => {
        viewport.removeEventListener("pointerenter", onEnter);
        viewport.removeEventListener("pointermove", onMove);
        viewport.removeEventListener("pointerleave", onLeave);
      };
    },
    { scope: rootRef }
  );

  if (!slides.length) return null;

  return (
    <section
      ref={rootRef}
      aria-label="Galeri pilihan kampung"
      className="bg-[var(--ground)] py-3 md:py-5"
    >
      <div className="w-full px-3 md:px-5">
        <div
          ref={viewportRef}
          className="kbp-showcase-zone relative h-[clamp(24rem,90svh,64rem)] overflow-hidden bg-[var(--ground)]"
        >
          {slides.map((slide, idx) => (
            <div
              key={`${slide.src}-${idx}`}
              ref={(el) => {
                slideRefs.current[idx] = el;
              }}
              aria-hidden={idx !== state.active}
              className="absolute inset-0 overflow-hidden will-change-transform"
              style={idx === 0 ? undefined : { opacity: 0, visibility: "hidden" }}
            >
              <img
                src={slide.src}
                alt={slide.alt}
                loading={idx < 2 ? "eager" : "lazy"}
                className="h-full w-full object-cover select-none will-change-transform"
                draggable={false}
              />
            </div>
          ))}

          {/* Left / Right interactive click hitboxes */}
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Foto sebelumnya"
            className="kbp-showcase-zone absolute inset-y-0 left-0 z-10 w-1/2 bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--surface)]"
          />
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Foto berikutnya"
            className="kbp-showcase-zone absolute inset-y-0 right-0 z-10 w-1/2 bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--surface)]"
          />

          {/* Touch & mobile fallback buttons + counter */}
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex items-center justify-between md:justify-end">
            <div className="pointer-events-auto flex items-center gap-2 md:hidden">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Sebelumnya"
                className="grid size-9 place-items-center rounded-[2px] bg-[var(--surface)]/95 text-[var(--ink)] shadow-sm"
              >
                <ArrowLeft size={14} weight="bold" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Berikutnya"
                className="grid size-9 place-items-center rounded-[2px] bg-[var(--surface)]/95 text-[var(--ink)] shadow-sm"
              >
                <ArrowRight size={14} weight="bold" />
              </button>
            </div>

            <span
              data-showcase-counter
              className="pointer-events-none rounded-[2px] bg-[var(--forest)]/60 px-2.5 py-1 font-mono-tech text-[0.6875rem] font-medium tracking-[0.12em] text-[var(--surface)] backdrop-blur-xs"
            >
              {state.active + 1} / {slides.length}
            </span>
          </div>
        </div>
      </div>

      {/* Custom Prev/Next cursor pill */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="kbp-cursor-badge rounded-[2px] border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-[0.6875rem] font-medium tracking-[0.06em] text-[var(--ink)] shadow-[0_8px_22px_rgba(36,45,35,0.2)]"
      >
        {cursorSide === "prev" ? "Prev" : "Next"}
      </div>
    </section>
  );
}
