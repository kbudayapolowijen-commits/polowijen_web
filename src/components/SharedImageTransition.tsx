"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "@/shared/gsap";

const STATIC_PREFIXES = ["/admin", "/my-bookings", "/booking", "/auth"];
const MORPH_DURATION = 0.64;

type Pending = { clone: HTMLElement };

/**
 * Shared-element transition: the clicked package image is cloned into a fixed
 * overlay, then morphed into the detail hero's `[data-shared-image-target]`.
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

      pending.current = { clone };
      router.push(url.pathname + url.search);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname, router]);

  useEffect(() => {
    if (!pending.current || pathname === lastPath.current) return;
    lastPath.current = pathname;

    const { clone } = pending.current;
    pending.current = null;

    let cancelled = false;
    const remove = () => {
      cancelled = true;
      clone.remove();
    };
    const fallback = gsap.delayedCall(1.6, remove);

    const morph = () => {
      if (cancelled) return;
      const target = document.querySelector<HTMLElement>("[data-shared-image-target]");
      if (!target) {
        fallback.kill();
        remove();
        return;
      }

      const to = target.getBoundingClientRect();
      gsap.to(clone, {
        left: to.left,
        top: to.top,
        width: to.width,
        height: to.height,
        borderRadius: getComputedStyle(target).borderRadius,
        duration: MORPH_DURATION,
        ease: "malangan",
        onComplete: () => {
          fallback.kill();
          gsap.to(clone, { autoAlpha: 0, duration: 0.24, onComplete: remove });
        },
      });
    };

    // Wait for the new route's markup to paint before measuring the target.
    const raf = requestAnimationFrame(() => requestAnimationFrame(morph));

    return () => {
      cancelAnimationFrame(raf);
      fallback.kill();
    };
  }, [pathname]);

  return null;
}
