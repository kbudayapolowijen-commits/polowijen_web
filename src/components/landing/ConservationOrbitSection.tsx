"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { gsap, useGSAP } from "@/shared/gsap";

export interface OrbitImage {
  src: string;
  alt: string;
}

const ORBIT_SLOTS = [
  {
    pos: "top-[3%] left-[47%] w-32 xl:w-36 aspect-[4/5]",
    from: { x: -24, y: -32, scale: 0.9 },
    to: { x: 24, y: 18, scale: 1.04 },
  },
  {
    pos: "top-[12%] right-[10%] xl:right-[15%] w-28 xl:w-32 aspect-[4/5]",
    from: { x: 36, y: -26, scale: 0.88 },
    to: { x: -18, y: 24, scale: 1.03 },
  },
  {
    pos: "top-[32%] left-[8%] xl:left-[13%] w-32 xl:w-38 aspect-square",
    from: { x: -34, y: 28, scale: 0.92 },
    to: { x: 18, y: -26, scale: 1.04 },
  },
  {
    pos: "bottom-[16%] right-[9%] xl:right-[14%] w-32 xl:w-38 aspect-[4/5]",
    from: { x: 28, y: 34, scale: 0.9 },
    to: { x: -20, y: -28, scale: 1.04 },
  },
  {
    pos: "bottom-[10%] left-[18%] xl:left-[22%] w-32 xl:w-36 aspect-[4/5]",
    from: { x: -26, y: 38, scale: 0.9 },
    to: { x: 22, y: -24, scale: 1.03 },
  },
  {
    pos: "bottom-[2%] left-[46%] w-28 xl:w-32 aspect-[4/5]",
    from: { x: 22, y: 30, scale: 0.88 },
    to: { x: -22, y: -18, scale: 1.04 },
  },
] as const;

/**
 * Conservation orbit section matching Image 13-14:
 * centered title & CTA ringed by small floating photos that drift cleanly
 * with scroll progress without intersecting the central safe area.
 */
export function ConservationOrbitSection({
  eyebrow,
  title,
  ctaLabel,
  ctaHref,
  images,
}: {
  eyebrow: string;
  title: string;
  ctaLabel: string;
  ctaHref: string;
  images: OrbitImage[];
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const ringImages = images.slice(0, ORBIT_SLOTS.length);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const items = gsap.utils.toArray<HTMLElement>("[data-orbit-item]");
      items.forEach((item, index) => {
        const slot = ORBIT_SLOTS[index];
        if (!slot) return;

        gsap.fromTo(
          item,
          slot.from,
          {
            ...slot.to,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 1,
            },
          }
        );
      });
    },
    { scope: sectionRef, dependencies: [ringImages.length] }
  );

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-[var(--ground)] py-[clamp(5.5rem,11vw,10rem)]"
    >
      <div className="kbp-container relative lg:min-h-[44rem] lg:flex lg:items-center lg:justify-center">
        {/* Mobile & tablet compact gallery above center */}
        <div className="mb-10 grid grid-cols-3 gap-3 lg:hidden">
          {ringImages.slice(0, 3).map((img, idx) => (
            <div key={`${img.src}-m1-${idx}`} className="media-frame aspect-[4/5]">
              <img src={img.src} alt={img.alt} loading="lazy" />
            </div>
          ))}
        </div>

        {/* Desktop orbital floating ring */}
        <div className="pointer-events-none hidden lg:block" aria-hidden="true">
          {ringImages.map((img, idx) => {
            const slot = ORBIT_SLOTS[idx];
            if (!slot) return null;
            return (
              <div
                key={`${img.src}-orbit-${idx}`}
                data-orbit-item
                className={`media-frame absolute z-0 will-change-transform ${slot.pos}`}
              >
                <img src={img.src} alt="" loading="lazy" />
              </div>
            );
          })}
        </div>

        {/* Centered editorial statement & CTA */}
        <div className="relative z-10 mx-auto max-w-[26rem] text-center">
          <span className="suptitle text-[var(--ink)]">{eyebrow}</span>
          <h2 className="font-display mt-4 text-[clamp(2rem,3.6vw,3.35rem)] leading-[1.08] text-[var(--ink)]">
            {title}
          </h2>
          <Link href={ctaHref} className="btn-pill mt-7 inline-flex">
            <span>{ctaLabel}</span>
            <span>
              <ArrowRight size={12} weight="bold" />
            </span>
          </Link>
        </div>

        {/* Mobile & tablet compact gallery below center */}
        <div className="mt-10 grid grid-cols-3 gap-3 lg:hidden">
          {ringImages.slice(3, 6).map((img, idx) => (
            <div key={`${img.src}-m2-${idx}`} className="media-frame aspect-[4/5]">
              <img src={img.src} alt={img.alt} loading="lazy" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
