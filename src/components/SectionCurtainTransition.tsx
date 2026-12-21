"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "@/shared/gsap";
import { Curtain, curtainClose, curtainReveal } from "@/components/Curtain";

const SECTION_ROUTES = [
  "/",
  "/sejarah",
  "/paket",
  "/stories",
  "/pelestarian",
  "/galeri",
  "/reservasi",
  "/sop",
] as const;
const PUSH_AT = 0.5;
const HOLD = 0.1;
const MAX_LIFETIME = 4;

type Run = {
  close: gsap.core.Timeline;
  ready: boolean;
  arrived: boolean;
};

const isSection = (path: string) =>
  (SECTION_ROUTES as readonly string[]).includes(path) || path.startsWith("/paket/");

/**
 * Curtain for navigation between public sections, including package detail
 * back to a section. `[data-shared-image]` links keep their own image morph.
 */
export function SectionCurtainTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const run = useRef<Run | null>(null);
  const lifetime = useRef<gsap.core.Tween | null>(null);

  const revealIfReady = useCallback(() => {
    const root = rootRef.current;
    const current = run.current;
    if (!root || !current || !current.ready || !current.arrived) return;

    run.current = null;
    lifetime.current?.kill();
    gsap.delayedCall(HOLD, () => curtainReveal(root));
  }, []);

  // Route landed: reveal once the close timeline has covered the screen.
  useEffect(() => {
    if (!isSection(pathname) || !run.current) return;
    run.current.arrived = true;
    revealIfReady();
  }, [pathname, revealIfReady]);

  useEffect(() => {
    if (!isSection(window.location.pathname)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onClick = (event: MouseEvent) => {
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (run.current) return;

      const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.hasAttribute("data-shared-image")) return;

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (!isSection(url.pathname)) return;
      if (url.pathname === window.location.pathname) return;

      const root = rootRef.current;
      if (!root) return;

      event.preventDefault();
      event.stopPropagation();

      const close = curtainClose(root, () => {
        if (!run.current) return;
        run.current.ready = true;
        revealIfReady();
      });
      run.current = { close, ready: false, arrived: false };

      gsap.delayedCall(PUSH_AT, () => router.push(url.pathname + url.search + url.hash));
      lifetime.current = gsap.delayedCall(MAX_LIFETIME, () => {
        close.kill();
        gsap.set(root, { visibility: "hidden" });
        run.current = null;
      });
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname, router, revealIfReady]);

  return <Curtain rootRef={rootRef} route />;
}
