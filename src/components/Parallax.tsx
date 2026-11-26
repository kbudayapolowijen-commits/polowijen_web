"use client";

import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger, useGSAP } from "@/shared/gsap";

const MOTION_ROUTES = ["/", "/paket/", "/book/"];

/**
 * Page-level motion for public routes only: masked line reveals and media
 * parallax. Runs once per pathname; useGSAP reverts it on navigation.
 */
export function Parallax() {
  const pathname = usePathname();

  useGSAP(
    () => {
      if (!MOTION_ROUTES.some((route) => route === "/" ? pathname === "/" : pathname.startsWith(route)))
        return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.utils.toArray<HTMLElement>("[data-mask-line]").forEach((line, index) => {
        gsap.from(line, {
          yPercent: 110,
          duration: 0.9,
          delay: index * 0.06,
          ease: "malangan",
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((layer) => {
        gsap.fromTo(
          layer,
          { yPercent: -3 },
          {
            yPercent: 3,
            ease: "none",
            scrollTrigger: {
              trigger: layer.parentElement ?? layer,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
              invalidateOnRefresh: true,
            },
          }
        );
      });

      ScrollTrigger.refresh();
    },
    { dependencies: [pathname] }
  );

  return null;
}
