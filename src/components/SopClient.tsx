"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  Clock,
  DownloadSimple,
  FileImage,
  GraduationCap,
  MapPin,
  VideoCamera,
  WhatsappLogo,
  X,
} from "@phosphor-icons/react";
import { gsap, useGSAP } from "@/shared/gsap";
import { SOP_DATA, type SopCategory } from "@/content/site";
import type { SiteSettings } from "@/core/booking/types";

type CategoryFilter = "all" | SopCategory["id"];

export function SopClient({
  initialCategory = "all",
  settings,
}: {
  initialCategory?: CategoryFilter;
  settings: SiteSettings;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const hasInteractedRef = useRef(false);

  const [activeFilter, setActiveFilter] = useState<CategoryFilter>(initialCategory);
  const [posterPreview, setPosterPreview] = useState<SopCategory | null>(null);

  const visibleCategories = useMemo(() => {
    if (activeFilter === "all") return SOP_DATA.categories;
    return SOP_DATA.categories.filter((cat) => cat.id === activeFilter);
  }, [activeFilter]);

  const totalClauses = useMemo(
    () => visibleCategories.reduce((sum, cat) => sum + cat.steps.length, 0),
    [visibleCategories]
  );

  // Initial editorial reveal (respects prefers-reduced-motion)
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-sop-intro]", {
        autoAlpha: 0,
        y: 18,
        duration: 0.65,
        stagger: 0.06,
        ease: "malangan",
        clearProps: "transform,visibility",
      });
    },
    { scope: rootRef }
  );

  // Smooth row choreography when switching SOP category filter
  useGSAP(
    () => {
      if (!hasInteractedRef.current) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (!listRef.current) return;

      const items = listRef.current.querySelectorAll("[data-sop-row]");
      if (!items.length) return;

      gsap.fromTo(
        items,
        { autoAlpha: 0, y: 14 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.035,
          ease: "malangan",
          clearProps: "transform,visibility",
        }
      );
    },
    { scope: rootRef, dependencies: [activeFilter] }
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPosterPreview(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const selectFilter = (next: CategoryFilter) => {
    hasInteractedRef.current = true;
    setActiveFilter(next);
    const url = new URL(window.location.href);
    if (next === "all") {
      url.searchParams.delete("kategori");
    } else {
      url.searchParams.set("kategori", next);
    }
    window.history.replaceState({}, "", url.pathname + url.search);
  };

  const waHref = `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(
    "Halo Pengelola Kampung Budaya Polowijen, saya ingin berkoordinasi mengenai SOP kunjungan tugas belajar / penelitian."
  )}`;

  const primaryBookHref =
    activeFilter === "penelitian"
      ? "/book/paket-riset-budaya"
      : activeFilter === "tugas-belajar"
        ? "/book/paket-sobo-pawon"
        : "/book/paket-sambang-kampung";

  return (
    <div ref={rootRef} className="bg-[var(--ground)] text-[var(--ink)]">
      {/* Asymmetric Editorial Header */}
      <section className="kbp-container pt-24 pb-10 md:pt-28 md:pb-12">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-[var(--grid-gap)]">
          <div data-sop-intro className="lg:col-span-3">
            <p className="suptitle text-[var(--accent)]">07 / {SOP_DATA.eyebrow}</p>
            <p className="mt-4 max-w-[30ch] text-xs leading-relaxed text-[var(--muted)]">
              Sumber resmi poster ketentuan Kampung Budaya Polowijen berdasarkan kategori kunjungan.
            </p>
          </div>

          <div data-sop-intro className="lg:col-span-9">
            <h1 className="text-section-fluid max-w-[20ch]">{SOP_DATA.title}</h1>
            <p className="text-lead mt-4 max-w-[54ch] text-[var(--muted)]">{SOP_DATA.lead}</p>

            {/* Category Switcher */}
            <div
              role="tablist"
              aria-label="Filter kategori SOP"
              className="mt-8 flex flex-wrap items-center gap-2.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === "all"}
                onClick={() => selectFilter("all")}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-[2px] border px-4 py-2.5 text-xs font-medium transition-colors ${
                  activeFilter === "all"
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]"
                }`}
              >
                <BookOpenText size={15} weight="bold" />
                <span>Semua Kategori (2)</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === "tugas-belajar"}
                onClick={() => selectFilter("tugas-belajar")}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-[2px] border px-4 py-2.5 text-xs font-medium transition-colors ${
                  activeFilter === "tugas-belajar"
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]"
                }`}
              >
                <VideoCamera size={15} weight="bold" />
                <span>Tugas Belajar &amp; Dokumentasi</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeFilter === "penelitian"}
                onClick={() => selectFilter("penelitian")}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-[2px] border px-4 py-2.5 text-xs font-medium transition-colors ${
                  activeFilter === "penelitian"
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]"
                }`}
              >
                <GraduationCap size={15} weight="bold" />
                <span>Penelitian / Skripsi / Tesis</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Split Workspace: Left Sticky Info Rail + Right Categorized SOP Information */}
      <section className="kbp-container border-t border-[var(--line)] py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-[var(--grid-gap)]">
          {/* Left Sticky Information Rail */}
          <aside data-sop-intro className="lg:col-span-4">
            <div className="sticky top-24 space-y-5">
              {/* Coordination & Service Summary */}
              <div className="border border-[var(--line)] bg-[var(--surface)] p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-display text-2xl leading-tight text-[var(--ink)]">
                    Ringkasan Ketentuan
                  </h2>
                  <span className="font-mono-tech text-xs font-semibold text-[var(--accent)]">
                    {totalClauses} poin
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
                  Seluruh kegiatan tugas belajar, liputan dokumentasi, maupun penelitian lapangan
                  wajib berkoordinasi terlebih dahulu dengan pengelola sanggar sebelum kedatangan.
                </p>

                <div className="mt-4 flex items-center gap-2 border-t border-[var(--line)] pt-4 font-mono-tech text-[11px] text-[var(--ink)]">
                  <Clock size={14} className="shrink-0 text-[var(--accent)]" />
                  <span>
                    Operasional:{" "}
                    {(settings.service_hours || "10.00 - 17.00 WIB").replace(/[–—]/g, "-")}
                  </span>
                </div>

                <div className="mt-5 flex flex-col gap-2.5 border-t border-[var(--line)] pt-5">
                  <Link href={primaryBookHref} className="btn-pill btn-pill--solid justify-between">
                    <span>Jadwalkan Kunjungan</span>
                    <span>
                      <ArrowRight size={12} weight="bold" />
                    </span>
                  </Link>

                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-pill justify-between"
                  >
                    <span>Hubungi {SOP_DATA.contact.name}</span>
                    <span>
                      <WhatsappLogo size={13} weight="fill" />
                    </span>
                  </a>
                </div>
              </div>

              {/* Official Contact & Location Card */}
              <div className="border border-[var(--line)] bg-[var(--surface)] p-6 text-xs">
                <h3 className="font-display text-lg text-[var(--ink)]">
                  Sekretariat &amp; Narahubung
                </h3>
                <dl className="mt-4 space-y-3">
                  <div>
                    <dt className="font-mono-tech text-[10px] tracking-wider text-[var(--muted)] uppercase">
                      Alamat Lokasi
                    </dt>
                    <dd className="mt-1 flex items-start gap-2 leading-relaxed text-[var(--ink)]">
                      <MapPin size={15} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                      <span>{settings.address || SOP_DATA.contact.address}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono-tech text-[10px] tracking-wider text-[var(--muted)] uppercase">
                      Contact Person (CP)
                    </dt>
                    <dd className="mt-1 font-mono-tech font-semibold text-[var(--ink)]">
                      {settings.whatsapp_label || `${SOP_DATA.contact.name} · ${SOP_DATA.contact.phoneDisplay}`}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono-tech text-[10px] tracking-wider text-[var(--muted)] uppercase">
                      Media Sosial Resmi KBP
                    </dt>
                    <dd className="mt-1 text-[var(--muted)]">
                      {SOP_DATA.contact.socialChannels.join(" · ")} -{" "}
                      <span className="font-medium text-[var(--ink)]">
                        {SOP_DATA.contact.socialLabel}
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </aside>

          {/* Right Categorized SOP Lists */}
          <div ref={listRef} className="space-y-12 lg:col-span-8">
            {visibleCategories.map((category, catIndex) => (
              <article
                key={category.id}
                id={category.id}
                className="border border-[var(--line)] bg-[var(--surface)]"
              >
                {/* Category Banner Header */}
                <div className="border-b border-[var(--line)] p-6 sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="font-mono-tech text-[11px] font-semibold tracking-wider text-[var(--accent)] uppercase">
                        Kategori 0{catIndex + 1} · {category.steps.length} Ketentuan
                      </span>
                      <h2 className="font-display mt-2 text-2xl leading-tight text-[var(--ink)] sm:text-3xl">
                        {category.title}
                      </h2>
                      <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-[var(--muted)]">
                        {category.subtitle}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPosterPreview(category)}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      <FileImage size={15} weight="bold" />
                      <span>Lihat Poster Asli</span>
                    </button>
                  </div>

                  <div className="mt-5 border-t border-[var(--line)] pt-4 text-xs">
                    <span className="text-[var(--muted)]">
                      Sasaran:{" "}
                      <strong className="font-medium text-[var(--ink)]">
                        {category.audience}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Numbered Informational SOP Clauses */}
                <ol className="divide-y divide-[var(--line)]">
                  {category.steps.map((step) => (
                    <li
                      key={`${category.id}-${step.number}`}
                      data-sop-row
                      className="flex items-start gap-4 px-6 py-5 sm:px-8"
                    >
                      <span className="font-mono-tech mt-0.5 w-7 shrink-0 text-xs font-bold text-[var(--accent)]">
                        {step.number}
                      </span>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold leading-snug text-[var(--ink)] sm:text-[0.95rem]">
                          {step.text}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
                          {step.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                {/* Category Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] bg-[var(--ground)]/50 px-6 py-4 sm:px-8">
                  <div className="text-xs text-[var(--muted)]">
                    Rekomendasi paket:{" "}
                    <Link
                      href={category.recommendedPackage.href}
                      className="font-semibold text-[var(--ink)] underline hover:text-[var(--accent)]"
                    >
                      {category.recommendedPackage.label}
                    </Link>
                  </div>
                  <Link
                    href={category.recommendedPackage.bookHref}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    <span>Pesan {category.recommendedPackage.label}</span>
                    <ArrowRight size={13} weight="bold" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Poster Asli Lightbox Modal */}
      {posterPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Poster resmi ${posterPreview.title}`}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#141a14]/85 p-4 backdrop-blur-[2px]"
          onClick={() => setPosterPreview(null)}
        >
          <div
            className="max-h-[92dvh] w-full max-w-2xl overflow-auto border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
              <div>
                <p className="font-mono-tech text-[10px] tracking-wider text-[var(--accent)] uppercase">
                  Poster Resmi SOP Kampung Budaya Polowijen
                </p>
                <h3 className="font-display text-lg text-[var(--ink)]">{posterPreview.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={posterPreview.posterImage}
                  download={`sop-${posterPreview.id}-polowijen.webp`}
                  className="inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
                >
                  <DownloadSimple size={14} weight="bold" />
                  <span>Unduh Poster</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPosterPreview(null)}
                  aria-label="Tutup pratinjau poster"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-[var(--line)] bg-[var(--ground)] text-[var(--ink)] hover:border-[var(--accent)]"
                >
                  <X size={16} weight="bold" />
                </button>
              </div>
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={posterPreview.posterImage}
              alt={posterPreview.posterAlt}
              className="mx-auto max-h-[72dvh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
