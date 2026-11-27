"use client";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { gsap, ScrollTrigger, useGSAP } from "@/shared/gsap";
import type { PackageItem } from "@/core/package/types";
import type { PostItem } from "@/core/post/types";
import { LANDING_COPY } from "@/content/site";
import { PackageGridSection } from "@/components/landing/PackageGridSection";
import {
  ImageShowcaseSlider,
  type ShowcaseSlide,
} from "@/components/landing/ImageShowcaseSlider";
import { ConservationOrbitSection } from "@/components/landing/ConservationOrbitSection";
import { CommunityMarqueeSection } from "@/components/landing/CommunityMarqueeSection";

function mergeUniqueMedia(
  primary: ReadonlyArray<{ src: string; alt: string }>,
  secondary: ReadonlyArray<{ src: string; alt: string }>,
  limit?: number
): ShowcaseSlide[] {
  const seen = new Set<string>();
  const combined: ShowcaseSlide[] = [];

  for (const item of [...primary, ...secondary]) {
    if (!item.src || seen.has(item.src)) continue;
    seen.add(item.src);
    combined.push({ src: item.src, alt: item.alt });
    if (limit && combined.length >= limit) break;
  }

  return combined;
}

/**
 * Editorial landing showcase following the 10-section sequence:
 * Minimal Hero + scroll merge -> Narrative intro + asymmetric photos ->
 * Long cultural statement -> Package grid with custom cursor -> Quote ->
 * Interactive Prev/Next swipe showcase -> Story -> Conservation orbit ->
 * Community running marquee -> Full-bleed Plan CTA.
 */
export function LandingShowcase({
  packages,
  posts = [],
  todayBooked,
}: {
  packages: PackageItem[];
  posts?: PostItem[];
  todayBooked: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const primaryBookHref = `/book/${encodeURIComponent(
    packages[0]?.slug ?? "paket-sambang-kampung"
  )}`;

  const postPhotos = useMemo(
    () =>
      posts
        .filter((post) => Boolean(post.image_webp))
        .map((post) => ({ src: post.image_webp, alt: post.title })),
    [posts]
  );

  const showcaseSlides = useMemo(
    () =>
      mergeUniqueMedia(
        postPhotos.filter((_, idx) => idx < 3),
        LANDING_COPY.showcaseFallback,
        6
      ),
    [postPhotos]
  );

  const conservationImages = useMemo(
    () => mergeUniqueMedia(LANDING_COPY.conservation.images, postPhotos, 6),
    [postPhotos]
  );

  const communityImages = useMemo(
    () => mergeUniqueMedia(LANDING_COPY.community.images, postPhotos, 10),
    [postPhotos]
  );

  // Hero entrance runs on every landing mount, waiting for any active curtain to clear.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const q = gsap.utils.selector(root);
    const words = q("[data-hero-word]") as HTMLElement[];
    const meta = q("[data-hero-meta]") as HTMLElement[];
    const image = q("[data-hero-image]") as HTMLElement[];

    gsap.set(words, { visibility: "visible", yPercent: 110 });
    gsap.set(meta, { opacity: 0, y: 18 });
    gsap.set(image, { scale: 1.1 });

    let timeline: gsap.core.Timeline | null = null;
    let poll: gsap.core.Tween | null = null;

    const curtainBusy = () =>
      Array.from(document.querySelectorAll<HTMLElement>(".kbp-curtain")).some((el) => {
        const style = getComputedStyle(el);
        return style.display !== "none" && style.visibility !== "hidden";
      });

    const play = () => {
      timeline = gsap
        .timeline({ defaults: { ease: "malangan" } })
        .to(words, { yPercent: 0, duration: 0.9, stagger: 0.08 }, 0)
        .to(image, { scale: 1, duration: 1.5, ease: "power2.out" }, 0)
        .to(meta, { opacity: 1, y: 0, duration: 0.75, stagger: 0.08 }, 0.32);
    };

    const check = () => {
      if (curtainBusy()) {
        poll = gsap.delayedCall(0.08, check);
        return;
      }
      play();
    };

    check();
    return () => {
      poll?.kill();
      timeline?.kill();
    };
  }, []);

  // Scroll-driven hero merge + subtle narrative/CTA parallax.
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const heroSection = "[data-hero-section]";

      gsap.to("[data-hero-image]", {
        yPercent: -8,
        ease: "none",
        scrollTrigger: {
          trigger: heroSection,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      gsap.to("[data-hero-title-wrap]", {
        y: () => window.innerHeight * 0.28,
        ease: "none",
        scrollTrigger: {
          trigger: heroSection,
          start: "top top",
          end: "bottom top",
          scrub: true,
          invalidateOnRefresh: true,
        },
      });

      gsap.to("[data-hero-foot-scroll]", {
        opacity: 0,
        y: 22,
        ease: "none",
        scrollTrigger: {
          trigger: heroSection,
          start: "top top",
          end: "+=42%",
          scrub: true,
        },
      });

      gsap.utils.toArray<HTMLElement>("[data-soft-parallax]").forEach((el) => {
        gsap.fromTo(
          el,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      });

      ScrollTrigger.refresh();
    },
    { scope: rootRef }
  );

  const { hero, narrative, statement, quote, story, conservation, community, plan } =
    LANDING_COPY;

  return (
    <div ref={rootRef} id="main-content">
      {/* 1. Minimalist Hero + 2. Scroll Merge */}
      <section data-hero-section className="kbp-hero" aria-label="Pembuka">
        <div className="kbp-hero__media">
          <img data-hero-image src={hero.image} alt={hero.imageAlt} />
        </div>
        <div className="kbp-hero__shade" />

        <div className="kbp-hero__inner">
          <div className="kbp-container">
            <div data-hero-title-wrap className="kbp-hero__title-wrap">
              <h1 className="kbp-hero__title">
                {hero.lines.map((line, lineIndex) => (
                  <span
                    key={line}
                    className={`kbp-hero__line${
                      lineIndex === 1 ? " kbp-hero__line--right" : ""
                    }`}
                  >
                    <span data-hero-line>
                      {line.split(" ").map((word) => (
                        <span className="kbp-hero__word" key={word}>
                          <span data-hero-word>{word}</span>
                        </span>
                      ))}
                    </span>
                  </span>
                ))}
              </h1>
            </div>

            <div data-hero-foot-scroll className="kbp-hero__foot">
              <p data-hero-meta className="kbp-hero__desc">
                {hero.description}
              </p>
              <div data-hero-meta>
                <Link href={hero.ctaHref} className="btn-pill">
                  <span>{hero.ctaLabel}</span>
                  <span>
                    <ArrowRight size={12} weight="bold" />
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 & 4. Narrative Intro + Asymmetric Two-Photo Layout */}
      <section className="kbp-narrative">
        <div className="bamboo" aria-hidden="true" />
        <div className="kbp-container kbp-narrative__body">
          <div className="kbp-grid">
            <div className="col-1-4">
              <span className="suptitle text-[var(--ink)]">{narrative.eyebrow}</span>
            </div>
            <div className="col-7-12">
              <p className="kbp-narrative__lead">{narrative.lead}</p>
            </div>
          </div>

          <div className="kbp-grid mt-[clamp(3.5rem,7vw,7.5rem)] items-start">
            <div className="col-1-5 flex flex-col">
              <p className="max-w-[34ch] text-xs leading-relaxed text-[var(--ink)]/80 md:text-sm">
                {narrative.sideNote}
              </p>
              <figure className="mt-[clamp(3.5rem,11vw,12rem)]">
                <div className="media-frame aspect-[4/5]">
                  <img
                    data-soft-parallax
                    src={narrative.leftPhoto.src}
                    alt={narrative.leftPhoto.alt}
                    loading="lazy"
                    className="scale-110"
                  />
                </div>
              </figure>
            </div>

            <div className="col-7-12">
              <figure>
                <div className="media-frame aspect-[4/3] lg:aspect-[5/4]">
                  <img
                    data-soft-parallax
                    src={narrative.rightPhoto.src}
                    alt={narrative.rightPhoto.alt}
                    loading="lazy"
                    className="scale-110"
                  />
                </div>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Long Editorial Statement */}
      <section className="bg-[var(--ground)] py-[clamp(4.5rem,9vw,8.5rem)]">
        <div className="kbp-container">
          <span className="suptitle text-[var(--ink)]">{statement.eyebrow}</span>
          <p className="font-display mt-6 max-w-[44ch] text-[clamp(1.8rem,3.3vw,3.3rem)] leading-[1.15] tracking-[-0.02em] text-[var(--accent)]">
            {statement.body}
          </p>
        </div>
      </section>

      {/* 6, 7 & 8. Package Cards Grid + Custom Pointer Cursor */}
      <PackageGridSection
        eyebrow={LANDING_COPY.packages.eyebrow}
        intro={LANDING_COPY.packages.intro}
        packages={packages}
      />

      {/* 9. Heritage Quote */}
      <section className="bg-[var(--ground)] py-[clamp(5rem,10vw,9.5rem)]">
        <div className="kbp-container">
          <div className="kbp-grid">
            <div className="col-2-11">
              <blockquote className="text-quote text-[var(--accent)]">
                {quote.text}
              </blockquote>
              <p className="mt-8 text-[0.6875rem] font-medium tracking-[0.12em] uppercase">
                <span className="text-[var(--ink)]">{quote.author},</span>{" "}
                <span className="text-[var(--muted)]">{quote.source}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 10 & 11. Interactive Image Showcase (Prev / Next Click Swipe) */}
      <ImageShowcaseSlider slides={showcaseSlides} />

      {/* 12. Story Section */}
      <section className="bg-[var(--ground)] py-[clamp(5rem,10vw,9.5rem)]">
        <div className="kbp-container">
          <div className="kbp-grid items-start">
            <div className="col-1-4">
              <span className="suptitle text-[var(--ink)]">{story.eyebrow}</span>
            </div>

            <div className="col-7-12">
              <p className="font-display text-[clamp(1.45rem,2.4vw,2.25rem)] leading-[1.22] text-[var(--ink)]">
                {story.lead}
              </p>

              <div className="mt-[clamp(3rem,6vw,5rem)] grid grid-cols-1 gap-[var(--grid-gap)] sm:grid-cols-2">
                <div className="media-frame aspect-[3/4]">
                  <img
                    src={story.leftPhoto.src}
                    alt={story.leftPhoto.alt}
                    loading="lazy"
                  />
                </div>

                <div>
                  <div className="media-frame aspect-[4/3]">
                    <img
                      src={story.rightPhoto.src}
                      alt={story.rightPhoto.alt}
                      loading="lazy"
                    />
                  </div>
                  <p className="mt-5 max-w-[34ch] text-xs leading-relaxed text-[var(--ink)]/80">
                    {story.caption}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 13 & 14. Pelestarian Floating Orbit Gallery */}
      <ConservationOrbitSection
        eyebrow={conservation.eyebrow}
        title={conservation.title}
        ctaLabel={conservation.ctaLabel}
        ctaHref={conservation.ctaHref}
        images={conservationImages}
      />

      {/* 15 & 16. Komunitas Running Photo Marquee ("Foto Berjalan") */}
      <CommunityMarqueeSection
        eyebrow={community.eyebrow}
        lead={community.lead}
        images={communityImages}
      />

      {/* 17 & 18. Full-Bleed Closing Plan CTA */}
      <section className="kbp-plan-full" aria-label={plan.eyebrow}>
        <div className="kbp-plan-full__media">
          <img
            data-soft-parallax
            src={plan.image}
            alt={plan.imageAlt}
            loading="lazy"
          />
        </div>
        <div className="kbp-plan-full__shade" />

        <div className="kbp-container relative z-10 py-[clamp(5rem,9vw,8rem)]">
          <div className="kbp-grid">
            <div className="col-7-11">
              <span className="suptitle text-[var(--surface)]/85">{plan.eyebrow}</span>
              <h2 className="font-display mt-4 text-[clamp(1.65rem,2.7vw,2.65rem)] leading-[1.16] text-[var(--surface)]">
                {plan.headline}
              </h2>
              <p className="mt-5 max-w-[44ch] text-xs leading-relaxed text-[var(--surface)]/85 md:text-sm">
                {plan.body}
              </p>
              <p className="mt-3 font-mono-tech text-[0.625rem] tracking-[0.14em] uppercase text-[var(--surface)]/75">
                {todayBooked
                  ? "Kuota hari ini sudah terisi · Pilih tanggal kunjungan berikutnya"
                  : "Kuota kunjungan hari ini masih terbuka"}
              </p>
              <div className="mt-7">
                <Link href={primaryBookHref} className="btn-pill">
                  <span>{plan.ctaLabel}</span>
                  <span>
                    <ArrowRight size={12} weight="bold" />
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
