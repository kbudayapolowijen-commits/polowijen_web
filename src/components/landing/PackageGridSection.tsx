"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { gsap, useGSAP } from "@/shared/gsap";
import type { PackageItem } from "@/core/package/types";
import { formatRupiah } from "@/shared/format";

const FALLBACK_IMAGE = "/images/arsip-topeng.webp";

/**
 * Editorial package grid matching Image 6-8:
 * tall portrait image cards, clean title below, hover info chip,
 * and a pointer-following circular arrow cursor via gsap.quickTo().
 */
export function PackageGridSection({
  eyebrow,
  intro,
  packages,
}: {
  eyebrow: string;
  intro: string;
  packages: PackageItem[];
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const cursor = cursorRef.current;
      if (!section || !cursor) return;

      const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!finePointer || reducedMotion) return;

      gsap.set(cursor, { xPercent: -50, yPercent: -50, scale: 0, autoAlpha: 0 });

      const xTo = gsap.quickTo(cursor, "x", { duration: 0.22, ease: "power3.out" });
      const yTo = gsap.quickTo(cursor, "y", { duration: 0.22, ease: "power3.out" });

      const cards = Array.from(section.querySelectorAll<HTMLElement>("[data-pkg-media]"));
      const cleanups: Array<() => void> = [];

      for (const media of cards) {
        const onEnter = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          gsap.set(cursor, { x: event.clientX, y: event.clientY });
          gsap.to(cursor, {
            scale: 1,
            autoAlpha: 1,
            duration: 0.22,
            ease: "power3.out",
            overwrite: "auto",
          });
        };

        const onMove = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          xTo(event.clientX);
          yTo(event.clientY);
        };

        const onLeave = () => {
          gsap.to(cursor, {
            scale: 0,
            autoAlpha: 0,
            duration: 0.18,
            ease: "power2.in",
            overwrite: "auto",
          });
        };

        media.addEventListener("pointerenter", onEnter);
        media.addEventListener("pointermove", onMove);
        media.addEventListener("pointerleave", onLeave);

        cleanups.push(() => {
          media.removeEventListener("pointerenter", onEnter);
          media.removeEventListener("pointermove", onMove);
          media.removeEventListener("pointerleave", onLeave);
        });
      }

      return () => {
        cleanups.forEach((fn) => fn());
      };
    },
    { scope: sectionRef, dependencies: [packages.length] }
  );

  return (
    <section ref={sectionRef} className="bg-[var(--ground)] py-[clamp(4rem,8vw,7.5rem)]">
      <div className="kbp-container">
        <div className="kbp-grid">
          <div className="col-1-4">
            <span className="suptitle text-[var(--ink)]">{eyebrow}</span>
            <p className="mt-5 max-w-[38ch] text-xs leading-relaxed text-[var(--ink)]/80 md:text-sm">
              {intro}
            </p>
          </div>
        </div>

        <div className="mt-[clamp(2.5rem,5vw,4.5rem)] grid grid-cols-1 gap-x-[var(--grid-gap)] gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => {
            const perPerson = pkg.price_type === "PER_PERSON";
            const paxText =
              pkg.min_pax === pkg.max_pax
                ? `${pkg.max_pax} Peserta`
                : `${pkg.min_pax}–${pkg.max_pax} Peserta`;

            return (
              <Link
                key={pkg.id}
                href={`/paket/${pkg.slug}`}
                data-shared-image
                className="kbp-pkg-card group focus-visible:outline-none"
              >
                <div data-pkg-media className="kbp-pkg-card__media">
                  <img
                    src={pkg.image_webp || FALLBACK_IMAGE}
                    alt={pkg.name}
                    loading="lazy"
                  />
                  <span className="chip kbp-pkg-card__chip bg-[var(--surface)]/95 text-[var(--ink)]">
                    {paxText} · {pkg.slug === "paket-hasta-karya" ? "Mulai " : ""}
                    {formatRupiah(pkg.price)}
                    {perPerson ? "/org" : "/grup"}
                  </span>
                </div>
                <p className="font-display mt-3.5 text-[1.4rem] leading-snug text-[var(--ink)] transition-colors duration-300 group-hover:text-[var(--accent)]">
                  {pkg.name}
                </p>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Floating circular arrow cursor following pointer across package cards */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="kbp-cursor-badge grid size-12 place-items-center rounded-full bg-[var(--surface)] text-[var(--ink)] shadow-[0_10px_28px_rgba(36,45,35,0.22)]"
      >
        <ArrowRight size={18} weight="bold" />
      </div>
    </section>
  );
}
