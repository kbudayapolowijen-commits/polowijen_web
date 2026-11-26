"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "@/shared/gsap";

const STATIC_PREFIXES = ["/admin", "/my-bookings", "/booking", "/auth"];
const EXPAND_DURATION = 0.48;
const HOLD_DURATION = 0.1;
const SHRINK_DURATION = 0.62;
const FADE_DURATION = 0.2;
const MAX_LIFETIME = 4;

type Pending = {
  clone: HTMLElement;
  expand: gsap.core.Tween;
  lifetime: gsap.core.Tween;
};

/**
 * Shared-element transition in three stages:
 *   1. the clicked package image expands to fill the viewport,
 *   2. it holds while the new route paints,
 *   3. it shrinks into the detail hero's `[data-shared-image-target]`.
 *
 * ponytail: width/height are animated on the single fixed clone so the image
 * keeps its `object-fit: cover` crop at every frame. Upgrade to transform-only
 * if this ever runs on more than one element at a time.
 */
export function SharedImageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const pending = useRef<Pending | null>(null);
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (STATIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onClick = (event: MouseEvent) => {
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (pending.current) return;

      const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>(
        "a[data-shared-image]"
      );
      const img = anchor?.querySelector<HTMLImageElement>("img");
      if (!anchor || !img) return;

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return;

      const from = img.getBoundingClientRect();
      if (!from.width || !from.height) return;

      event.preventDefault();
      event.stopPropagation();

      const clone = img.cloneNode() as HTMLImageElement;
      clone.removeAttribute("loading");
      clone.alt = "";
      Object.assign(clone.style, {
        position: "fixed",
        left: `${from.left}px`,
        top: `${from.top}px`,
        width: `${from.width}px`,
        height: `${from.height}px`,
        margin: "0",
        objectFit: "cover",
        objectPosition: getComputedStyle(img).objectPosition,
        borderRadius: getComputedStyle(img).borderRadius,
        pointerEvents: "none",
        zIndex: "90",
      });
      document.body.appendChild(clone);

      // Stage 1: push the image forward until it covers the viewport.
      const expand = gsap.to(clone, {
        left: 0,
        top: 0,
        width: document.documentElement.clientWidth,
        height: window.innerHeight,
        borderRadius: 0,
        duration: EXPAND_DURATION,
        ease: "malangan",
      });

      // Safety net: never leave a clone behind if navigation stalls.
      const lifetime = gsap.delayedCall(MAX_LIFETIME, () => {
        if (pending.current?.clone === clone) pending.current = null;
        clone.remove();
      });

      pending.current = { clone, expand, lifetime };
      router.push(url.pathname + url.search);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname, router]);

  useEffect(() => {
    if (!pending.current || pathname === lastPath.current) return;
    lastPath.current = pathname;

    const { clone, expand, lifetime } = pending.current;
    pending.current = null;

    let cancelled = false;
    let raf = 0;
    let hold: gsap.core.Tween | null = null;
    let shrink: gsap.core.Tween | null = null;

    const remove = () => {
      cancelled = true;
      lifetime.kill();
      clone.remove();
    };

    // Stage 3: settle into the new hero.
    const morph = () => {
      if (cancelled) return;

      // Lenis is recreated per route; make sure the new page is at the top
      // before the hero rect is measured, otherwise the clone lands off-screen.
      window.scrollTo(0, 0);

      const target = document.querySelector<HTMLElement>("[data-shared-image-target]");
      if (!target) {
        remove();
        return;
      }

      const to = target.getBoundingClientRect();
      shrink = gsap.to(clone, {
        left: to.left,
        top: to.top,
        width: to.width,
        height: to.height,
        borderRadius: getComputedStyle(target).borderRadius,
        duration: SHRINK_DURATION,
        ease: "malangan",
        onComplete: () => {
          lifetime.kill();
          gsap.to(clone, { autoAlpha: 0, duration: FADE_DURATION, onComplete: remove });
        },
      });
    };

    // Stage 2: finish expanding first, hold, then measure the new target.
    const remaining = Math.max(0, expand.duration() - expand.time());
    hold = gsap.delayedCall(remaining + HOLD_DURATION, () => {
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(morph);
      });
    });

    return () => {
      cancelAnimationFrame(raf);
      hold?.kill();
      shrink?.kill();
      if (!cancelled) remove();
    };
  }, [pathname]);

  return null;
}
