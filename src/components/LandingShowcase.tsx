"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, WhatsappLogo } from "@phosphor-icons/react";
import { gsap, useGSAP } from "@/shared/gsap";
import type { PackageItem } from "@/core/package/types";
import { LANDING_INDEX } from "@/content/site";
import { PackageCard } from "@/components/PackageCard";

const FEATURED_SLUGS = ["paket-edukasi", "paket-sambung-kampung", "paket-sambang-kampung"];
const HERO_LINES = ["Warisi Tradisi", "Lestarikan Budaya"] as const;

/** Landing is an index: one line per section, full content lives on its own route. */
export function LandingShowcase({
  packages,
  todayBooked,
}: {
  packages: PackageItem[];
  todayBooked: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const primaryBookHref = `/book/${encodeURIComponent(packages[0]?.slug ?? "paket-sambang-kampung")}`;
  const featured = FEATURED_SLUGS.map((slug) => packages.find((pkg) => pkg.slug === slug)).filter(
    (pkg): pkg is PackageItem => Boolean(pkg)
  );
  const cards = featured.length === 3 ? featured : packages.slice(0, 3);

  // Entrance runs on every landing mount, after any active curtain clears.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const q = gsap.utils.selector(root);
    const words = q("[data-hero-word]") as HTMLElement[];
    const meta = q("[data-hero-meta]") as HTMLElement[];
    const image = q("[data-hero-image]") as HTMLElement[];

    gsap.set(words, { visibility: "visible", yPercent: 110 });
    gsap.set(meta, { opacity: 0, y: 18 });
    gsap.set(image, { scale: 1.12 });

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
        .to(image, { scale: 1, duration: 1.6, ease: "power2.out" }, 0)
        .to(meta, { opacity: 1, y: 0, duration: 0.75, stagger: 0.08 }, 0.35);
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

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.to("[data-hero-image]", {
        yPercent: -8,
        ease: "none",
        scrollTrigger: {
          trigger: rootRef.current,
          start: "top top",
          end: "+=80%",
          scrub: true,
        },
      });
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef} id="main-content">
      <section className="kbp-hero" aria-label="Pembuka">
        <div className="kbp-hero__media">
          <img data-hero-image src="/images/pendopo-topeng.webp" alt="Kampung Budaya Polowijen" />
        </div>
        <div className="kbp-hero__shade" />

        <div className="kbp-hero__inner">
          <div className="kbp-container">
            <div data-hero-meta className="kbp-hero__meta">
              <span className="chip bg-[var(--surface)]/90">
                <span
                  className={`size-1.5 rounded-full ${
                    todayBooked ? "bg-[var(--gold)]" : "bg-[var(--accent-soft)]"
                  }`}
                />
                {todayBooked ? "Hari ini terisi 1 grup" : "Slot hari ini terbuka"}
              </span>
              <span className="font-mono-tech text-[0.625rem] tracking-[0.16em] uppercase">
                Polowijen · Malang · Jawa Timur
              </span>
            </div>
          </div>

          <div className="kbp-container">
            <h1 className="kbp-hero__title">
              {HERO_LINES.map((line, lineIndex) => (
                <span
                  key={line}
                  className={`kbp-hero__line${lineIndex === 1 ? " kbp-hero__line--right" : ""}`}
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

          <div className="kbp-container">
            <div className="kbp-hero__foot">
              <p data-hero-meta className="kbp-hero__desc">
                Satu rombongan setiap hari. Menyusuri sanggar pahat, Sumur Windu, dan dapur warga
                Polowijen bersama pemandu yang tumbuh di dalamnya.
              </p>
              <div data-hero-meta className="kbp-hero__actions">
                <Link href={primaryBookHref} className="btn-pill btn-pill--solid">
                  <span>Pesan Kunjungan</span>
                  <span>
                    <ArrowRight size={12} weight="bold" />
                  </span>
                </Link>
                <Link href="/sejarah" className="btn-pill">
                  <span>Jelajahi Kampung</span>
                  <span>
                    <ArrowRight size={12} weight="bold" />
                  </span>
                </Link>
              </div>
              <div data-hero-meta className="kbp-hero__cue">
                <span>Gulir</span>
                <span className="kbp-hero__cue-track" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="kbp-container phi-section">
        <div className="kbp-grid items-end">
          <div className="col-1-6">
            <h2 className="text-section-fluid">Satu kampung, tiga warisan.</h2>
          </div>
          <div className="col-7-12">
            <p className="text-lead max-w-[52ch] text-[var(--muted)]">
              Air dari Sumur Windu, kayu yang dipahat jadi topeng, dan cerita yang dipegang warga.
              Ketiganya masih dipakai setiap hari, bukan hanya disimpan.
            </p>
          </div>
        </div>
        <div className="kbp-grid mt-10">
          <figure className="col-1-6">
            <div className="media-frame aspect-[4/5]">
              <img src="/images/arsip-topeng.webp" alt="Topeng Malangan di Kampung Budaya Polowijen" loading="lazy" />
            </div>
            <figcaption className="mt-3 font-mono-tech text-[0.625rem] tracking-[0.1em] uppercase text-[var(--muted)]">
              Tatah dan topeng
            </figcaption>
          </figure>
          <figure className="col-7-12">
            <div className="media-frame aspect-[4/5]">
              <img src="/images/arsip-tari.webp" alt="Tari tradisional di Kampung Budaya Polowijen" loading="lazy" />
            </div>
            <figcaption className="mt-3 font-mono-tech text-[0.625rem] tracking-[0.1em] uppercase text-[var(--muted)]">
              Gerak dan ritual
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="kbp-container phi-section">
        <div className="kbp-grid">
          <div className="col-1-3">
            <span className="suptitle text-[var(--accent)]">Isi halaman ini</span>
          </div>
          <div className="col-4-12">
            <h2 className="text-section-fluid">Enam pintu masuk ke Polowijen.</h2>
            <p className="text-lead mt-5 max-w-[56ch] text-[var(--muted)]">
              Setiap topik punya halamannya sendiri. Pilih satu untuk membaca sampai tuntas, lalu
              kembali ke sini untuk pintu berikutnya.
            </p>
          </div>
        </div>

        <div className="mt-12 border-t border-[var(--line)]">
          {LANDING_INDEX.map((item) => (
            <Link key={item.href} href={item.href} className="kbp-index-row group">
              <span className="kbp-index-row__no font-mono-tech">{item.index}</span>
              <span className="kbp-index-row__title">{item.label}</span>
              <span className="kbp-index-row__essence">{item.essence}</span>
              <span className="kbp-index-row__media media-frame">
                <img src={item.image} alt="" loading="lazy" />
              </span>
              <span className="kbp-index-row__arrow" aria-hidden="true">
                <ArrowRight size={16} weight="bold" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="phi-section border-t border-[var(--line)]">
        <div className="kbp-container">
          <div className="kbp-grid items-end">
            <div className="col-1-5">
              <span className="suptitle text-[var(--accent)]">Paket pilihan</span>
              <h2 className="text-section-fluid mt-4">Mulai dari tiga pengalaman ini.</h2>
            </div>
            <div className="col-8-12">
              <p className="text-lead text-[var(--muted)]">
                Tujuh paket lain menunggu di katalog. Semua berjalan untuk satu rombongan per hari.
              </p>
              <Link href="/paket" className="btn-pill mt-5">
                <span>Lihat semua paket</span>
                <span>
                  <ArrowRight size={12} weight="bold" />
                </span>
              </Link>
            </div>
          </div>

          <div className="kbp-grid mt-10">
            {cards.map((pkg, index) => (
              <div key={pkg.id} className="span-4">
                <PackageCard pkg={pkg} index={index} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="kbp-plan">
        <div className="kbp-container">
          <div className="kbp-grid items-center">
            <div className="col-1-7">
              <span className="suptitle text-[var(--accent)]">Rencanakan Kunjungan</span>
              <h2 className="text-section-fluid mt-4">
                Satu hari untuk kampung, satu cerita untuk rombongan Anda.
              </h2>
              <p className="text-lead mt-5 max-w-[42ch] text-[var(--muted)]">
                Pilih tanggal kosong, tanpa biaya admin. Bayar setelah kode booking terbit.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-2.5">
                <Link href={primaryBookHref} className="btn-pill btn-pill--solid">
                  <span>Pesan Sekarang</span>
                  <span>
                    <ArrowRight size={12} weight="bold" />
                  </span>
                </Link>
                <a
                  href="https://wa.me/6281234567890?text=Halo%20Pengelola%20Kampung%20Budaya%20Polowijen"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-pill"
                >
                  <span>
                    <WhatsappLogo size={13} weight="fill" /> Tanya Admin
                  </span>
                </a>
              </div>
            </div>
            <div className="col-9-12">
              <p className="font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.95]">
                1 grup
                <br />
                per hari.
              </p>
              <p className="mt-4 font-mono-tech text-xs tracking-[0.12em] uppercase text-[var(--muted)]">
                10–30 peserta · tanpa biaya admin
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
