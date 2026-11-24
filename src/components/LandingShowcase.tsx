"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarBlank,
  Check,
  MaskHappy,
  UsersThree,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { formatRupiah } from "@/lib/booking-rules";
import { gsap, useGSAP } from "@/lib/gsap";

export interface PackageItem {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  facilities: string[];
  price_type: "PER_PERSON" | "PER_GROUP";
  price: number;
  min_pax: number;
  max_pax: number;
  image_webp: string;
}

export interface PostItem {
  id: number;
  category: "NEWS" | "EVENT" | "GALLERY";
  title: string;
  slug: string;
  content: string;
  event_date: string | null;
  image_webp: string;
  created_at: string;
}

const FALLBACK_IMAGE = "/images/arsip-topeng.webp";

const STORY = [
  {
    era: "Abad ke-13",
    title: "Situs Sumur Windu",
    body: "Mata air kuno di Polowijen yang diwariskan tradisi lisan sebagai petirtaan masa Tumapel. Airnya tak pernah surut dan menjadi titik nol ekologi serta riset kampung.",
  },
  {
    era: "1900-an",
    title: "Ki Tjondro Suwono (Mbah Reni)",
    body: "Maestro pahat dan tari Topeng Malangan. Langgam Polowijen lahir dari tatah kayu sengon untuk karakter Panji Asmorobangun, Sekartaji, hingga Klana Sewandana.",
  },
];

const PACKAGE_GROUPS = [
  {
    suptitle: "Kelompok I",
    title: "Kriya, Edukasi & Kuliner Tradisi",
    body: "Rangkaian belajar yang menyentuh tangan, dapur, dan panggung warga.",
    slugs: ["paket-edukasi", "paket-sobo-pawon", "paket-hasta-karya"],
  },
  {
    suptitle: "Kelompok II",
    title: "Sakral, Permainan & Sambung Rasa",
    body: "Ritual kampung, permainan anak, dan meja panjang yang mempertemukan rombongan dengan warga.",
    slugs: ["paket-sambung-kampung", "paket-medoyoh", "paket-selamatan-metri"],
  },
];

function Bamboo() {
  return <div className="bamboo" aria-hidden="true" />;
}

function SectionHead({
  suptitle,
  title,
  body,
  align = "right",
}: {
  suptitle: string;
  title: string;
  body?: string;
  align?: "right" | "left";
}) {
  return (
    <div className="kbp-grid">
      <div className="col-1-2">
        <span className="suptitle text-[var(--accent)]">{suptitle}</span>
      </div>
      <div className={align === "right" ? "col-7-12" : "col-1-7"}>
        <h2 className="text-section-fluid">{title}</h2>
        {body && <p className="text-lead mt-4 max-w-[52ch] text-[var(--muted)]">{body}</p>}
      </div>
    </div>
  );
}

const PACKAGE_SPANS = ["span-5", "span-3", "span-4"];

function PackageCard({ pkg, index }: { pkg: PackageItem; index: number }) {
  const perPerson = pkg.price_type === "PER_PERSON";
  const cardRef = useRef<HTMLAnchorElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const { contextSafe } = useGSAP({ scope: cardRef });

  const onMove = contextSafe((e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(imageRef.current, {
      x: -x * 26,
      y: -y * 20,
      duration: 0.8,
      ease: "malangan",
      overwrite: "auto",
    });
  });

  const onLeave = contextSafe(() => {
    gsap.to(imageRef.current, {
      x: 0,
      y: 0,
      duration: 0.9,
      ease: "malangan",
      overwrite: "auto",
    });
  });

  return (
    <Link
      ref={cardRef}
      href={`/book/${pkg.slug}`}
      data-pkg-card
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="pkg-card group"
    >
      <div className="pkg-card__media">
        <img ref={imageRef} src={pkg.image_webp || FALLBACK_IMAGE} alt={pkg.name} loading="lazy" />
      </div>
      <div className="pkg-card__veil" />
      <div className="pkg-card__head">
        <span className="chip">{String(index + 1).padStart(2, "0")}</span>
        <span className={`chip ${perPerson ? "chip--accent" : "chip--jade"}`}>
          {perPerson ? "Per Orang" : "Per Grup"}
        </span>
      </div>
      <div className="pkg-card__foot">
        <p className="font-display text-[1.5rem] leading-tight">{pkg.name}</p>
        <p className="pkg-card__price mt-2">
          {formatRupiah(pkg.price)} <small>{perPerson ? "/ peserta" : "/ rombongan"}</small>
        </p>
        <div className="pkg-card__facilities">
          {pkg.facilities.slice(0, 3).map((facility) => (
            <span key={facility}>
              <Check size={10} weight="bold" /> {facility}
            </span>
          ))}
        </div>
        <span className="mt-3 inline-flex items-center gap-2 text-[0.625rem] font-semibold tracking-[0.1em] uppercase">
          Lihat paket
          <span className="grid size-7 place-items-center rounded-full border border-[var(--surface)]/45 transition-transform duration-500 group-hover:rotate-45">
            <ArrowRight size={12} weight="bold" />
          </span>
        </span>
      </div>
    </Link>
  );
}

export function LandingShowcase({
  packages,
  posts,
  todayBooked,
  upcomingBookedCount,
}: {
  packages: PackageItem[];
  posts: PostItem[];
  todayBooked: boolean;
  upcomingBookedCount: number;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const [activeCategory, setActiveCategory] = useState<"ALL" | "NEWS" | "EVENT" | "GALLERY">("ALL");
  const [slide, setSlide] = useState(0);
  const [quickCode, setQuickCode] = useState("");

  const heroPkg = packages[0];
  const primaryBookHref = `/book/${encodeURIComponent(
    packages[0]?.slug ?? "paket-sambang-kampung"
  )}`;
  const media = (i: number) =>
    packages[i]?.image_webp || posts[i]?.image_webp || FALLBACK_IMAGE;
  const gallery = posts.filter((p) => Boolean(p.image_webp));
  const mosaic = Array.from({ length: 6 }, (_, i) => ({
    id: posts[i]?.id ?? `mosaic-${i}`,
    title: posts[i]?.title ?? "Dokumentasi Polowijen",
    src: posts[i]?.image_webp || media(i),
  }));
  const activeSlide = gallery[slide % Math.max(gallery.length, 1)];

  const filteredPosts =
    activeCategory === "ALL" ? posts : posts.filter((p) => p.category === activeCategory);

  const groupA = PACKAGE_GROUPS[0].slugs
    .map((s) => packages.find((p) => p.slug === s))
    .filter((p): p is PackageItem => Boolean(p));
  const groupB = PACKAGE_GROUPS[1].slugs
    .map((s) => packages.find((p) => p.slug === s))
    .filter((p): p is PackageItem => Boolean(p));

  // Extra packages not covered by the curated slug groups keep the catalog complete
  const grouped = new Set([...groupA, ...groupB].map((p) => p.id));
  const rest = packages.filter((p) => !grouped.has(p.id));

  useEffect(() => {
    const nodes = rootRef.current?.querySelectorAll<HTMLElement>("[data-reveal]");
    if (!nodes?.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-in-view", "");
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 }
    );
    nodes.forEach((node) => io.observe(node));
    return () => io.disconnect();
  }, []);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap
        .timeline({ defaults: { ease: "malangan" } })
        .from("[data-hero-line]", { yPercent: 110, duration: 1.15, stagger: 0.12 }, 0)
        .from("[data-hero-image]", { scale: 1.12, duration: 1.6, ease: "power2.out" }, 0)
        .from(
          "[data-hero-meta]",
          { opacity: 0, y: 18, duration: 0.75, stagger: 0.08 },
          0.45
        );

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

      gsap.utils.toArray<HTMLElement>("[data-pkg-group]").forEach((group) => {
        gsap.from(group.querySelectorAll("[data-pkg-card]"), {
          opacity: 0,
          y: 56,
          duration: 1,
          stagger: 0.12,
          ease: "malangan",
          scrollTrigger: { trigger: group, start: "top 82%", once: true },
        });
      });

      gsap.from(".kbp-footer__inner > *", {
        opacity: 0,
        y: 32,
        duration: 0.9,
        stagger: 0.08,
        ease: "malangan",
        scrollTrigger: { trigger: ".kbp-footer", start: "top 85%", once: true },
      });
    },
    { scope: rootRef }
  );

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickCode.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/booking/${encodeURIComponent(cleaned)}`);
  };

  const step = (dir: 1 | -1) => {
    if (!gallery.length) return;
    setSlide((prev) => (prev + dir + gallery.length) % gallery.length);
  };

  return (
    <div ref={rootRef} id="main-content">
      {/* ============================================================ 01 · HERO */}
      <section className="kbp-hero" aria-label="Pembuka">
        <div className="kbp-hero__media">
          <img
            data-hero-image
            src="/images/pendopo-topeng.webp"
            alt="Kampung Budaya Polowijen"
          />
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
              <span className="kbp-hero__line">
                <span data-hero-line>Warisi Tradisi</span>
              </span>
              <span className="kbp-hero__line kbp-hero__line--right">
                <span data-hero-line>Lestarikan Budaya</span>
              </span>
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
                <a href="#paket-budaya" className="btn-pill">
                  <span>Lihat Paket</span>
                  <span>
                    <ArrowRight size={12} weight="bold" />
                  </span>
                </a>
              </div>
              <div data-hero-meta className="kbp-hero__cue">
                <span>Gulir</span>
                <span className="kbp-hero__cue-track" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0">
          <Bamboo />
        </div>
      </section>

      {/* Stats strip */}
      <section className="kbp-stats" aria-label="Ringkasan kunjungan">
        <div className="kbp-container">
          <div className="kbp-grid">
            <div className="col-1-4">
              <div className="kbp-stat">
                <span className="kbp-stat__value">{packages.length}</span>
                <span className="kbp-stat__label">Paket Budaya</span>
              </div>
            </div>
            <div className="col-5-8">
              <div className="kbp-stat">
                <span className="kbp-stat__value">10–30</span>
                <span className="kbp-stat__label">Peserta per Rombongan</span>
              </div>
            </div>
            <div className="col-9-12">
              <div className="kbp-stat">
                <span className="kbp-stat__value">{upcomingBookedCount}</span>
                <span className="kbp-stat__label">Tanggal Terisi</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================ 02 · PENGANTAR & KOLASE */}
      <section data-reveal className="phi-section">
        <div className="kbp-container">
          <div className="appear-blur-in">
            <SectionHead
              suptitle="Sekilas Polowijen"
              title="Kampung yang menyimpan tiga lapisan warisan sekaligus: mata air, pahat, dan warga."
              body="Kami membuka lorong kampung sebagai ruang belajar. Bukan pertunjukan turis, melainkan perjumpaan dengan orang-orang yang merawat tradisi setiap hari."
            />
          </div>

          <div className="kbp-grid mt-14 md:mt-24">
            <div className="col-1-5 flex flex-col justify-between">
              <p className="appear-blur-in max-w-[38ch] text-sm leading-relaxed text-[var(--muted)]">
                Sejak 2017 warga Polowijen menata sanggar, gazebo bambu, dan jalur cerita kampung.
                Setiap kunjungan dikurasi agar tidak mengganggu ritme hidup warga — karena itu
                hanya satu rombongan diterima per hari.
              </p>
              <div className="appear-scale-in media-frame mt-16 aspect-[4/5] md:mt-40">
                <img
                  src={media(3)}
                  alt="Situs Sumur Windu Polowijen"
                  loading="lazy"
                />
              </div>
            </div>

            <div className="col-7-12">
              <div className="appear-scale-in media-frame aspect-[4/3]">
                <img
                  src={media(1)}
                  alt="Aktivitas warga Kampung Budaya Polowijen"
                  loading="lazy"
                />
              </div>
              <div className="appear-scale-in media-frame mt-4 aspect-[16/10] md:mt-6">
                <img
                  src={media(2)}
                  alt="Dokumentasi kunjungan budaya"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================== 03 · KATALOG 6 PAKET */}
      <section id="paket-budaya" data-reveal className="phi-section">
        <div className="kbp-container">
          <div className="appear-blur-in">
            <SectionHead
              suptitle="Katalog Layanan"
              title="Paket budaya untuk setiap ritme kunjungan."
              body={`Kuota harian dijaga: 10–30 peserta per rombongan. ${upcomingBookedCount} tanggal mendatang sudah terisi grup lain.`}
            />
          </div>

          {[
            { ...PACKAGE_GROUPS[0], items: groupA },
            { ...PACKAGE_GROUPS[1], items: groupB },
          ].map((group) => (
            <div key={group.suptitle} className="mt-16 md:mt-24">
              <div className="kbp-grid items-end border-t border-[var(--line)] pt-6">
                <div className="col-1-4">
                  <span className="suptitle text-[var(--accent)]">{group.suptitle}</span>
                  <h3 className="text-card-fluid mt-2">{group.title}</h3>
                </div>
                <p className="col-7-11 text-sm leading-relaxed text-[var(--muted)]">
                  {group.body}
                </p>
              </div>

              <div data-pkg-group className="kbp-grid mt-8 items-start">
                {group.items.map((pkg, i) => (
                  <div key={pkg.id} className={PACKAGE_SPANS[i % PACKAGE_SPANS.length]}>
                    <PackageCard pkg={pkg} index={i} />
                  </div>
                ))}
              </div>
            </div>
          ))}

          {rest.length > 0 && (
            <div data-pkg-group className="kbp-grid mt-8 items-start">
              {rest.map((pkg, i) => (
                <div key={pkg.id} className={PACKAGE_SPANS[i % PACKAGE_SPANS.length]}>
                  <PackageCard pkg={pkg} index={groupA.length + groupB.length + i} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ================================================= 04 · KUTIPAN MAESTRO */}
      <section id="maestro" data-reveal className="py-[clamp(4.5rem,9vw,10rem)]">
        <div className="kbp-container">
          <div className="kbp-grid">
            <div className="col-1-2">
              <span className="suptitle text-[var(--accent)]">Kutipan</span>
            </div>
            <blockquote className="col-2-11 appear-blur-in">
              <p className="text-quote text-[var(--accent)]">
                “Topeng bukan sekadar kayu yang dipahat. Ia wajah kampung yang dirawat dari satu
                generasi ke generasi.”
              </p>
              <footer className="mt-6 text-[0.6875rem] font-medium tracking-[0.12em] text-[var(--muted)] uppercase">
                Ki Tjondro Suwono — Mbah Reni, maestro Topeng Malangan Polowijen
              </footer>
            </blockquote>
          </div>
        </div>

        {/* Large gallery slider */}
        {activeSlide && (
          <div className="kbp-container mt-14 md:mt-20">
            <div className="appear-scale-in media-frame aspect-[16/9]">
              <img src={activeSlide.image_webp} alt={activeSlide.title} loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-[rgba(36,45,35,0.65)] via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 md:p-6">
                <div className="max-w-[46ch] text-[var(--surface)]">
                  <p className="suptitle opacity-75">{activeSlide.category}</p>
                  <p className="font-display mt-1 text-[1.25rem] leading-tight md:text-[1.6rem]">
                    {activeSlide.title}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Gambar sebelumnya"
                    className="gallery-btn grid size-10 cursor-pointer place-items-center rounded-full border border-[var(--surface)]/45 text-[var(--surface)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
                  >
                    <ArrowLeft size={15} weight="bold" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Gambar berikutnya"
                    className="gallery-btn grid size-10 cursor-pointer place-items-center rounded-full border border-[var(--surface)]/45 text-[var(--surface)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"
                  >
                    <ArrowRight size={15} weight="bold" />
                  </button>
                </div>
              </div>
              <span className="absolute top-4 right-4 chip bg-[var(--surface)]/90">
                {slide + 1} / {gallery.length}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* ============================================== 05 · SEJARAH & SILSILAH */}
      <section id="sejarah" data-reveal className="phi-section border-t border-[var(--line)]">
        <div className="kbp-container">
          <div className="appear-blur-in">
            <SectionHead
              suptitle="Sejarah · 1927 — kini"
              title="Dari mata air kuno ke laboratorium hidup kampung."
            />
          </div>

          <div className="kbp-grid mt-12 md:mt-16">
            <div className="col-7-9 appear-scale-in media-frame aspect-[340/500] md:row-span-2">
              <img src={media(3)} alt={STORY[0].title} loading="lazy" />
            </div>
            <div className="col-10-12">
              <div className="appear-scale-in media-frame aspect-square">
                <img src={media(4)} alt={STORY[1].title} loading="lazy" />
              </div>
              <div className="appear-blur-in mt-5">
                <span className="suptitle text-[var(--accent)]">{STORY[1].era}</span>
                <h3 className="text-card-fluid mt-2">{STORY[1].title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{STORY[1].body}</p>
              </div>
            </div>

            <div className="col-7-9">
              <div className="appear-blur-in">
                <span className="suptitle text-[var(--accent)]">{STORY[0].era}</span>
                <h3 className="text-card-fluid mt-2">{STORY[0].title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{STORY[0].body}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================ 06 · PELESTARIAN (CLOUD) */}
      <section id="pelestarian" data-reveal className="phi-section overflow-hidden">
        <div className="kbp-container relative">
          <div className="appear-blur-in mx-auto max-w-[38rem] text-center">
            <span className="suptitle text-[var(--accent)]">Pelestarian</span>
            <h2 className="text-section-fluid mt-3">Yang kami rawat, kami ajarkan.</h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
              Setiap kunjungan masuk kembali ke kas sanggar: beasiswa pahat anak, perawatan
              Sumur Windu, dan arsip cerita warga.
            </p>
            <div className="mt-6 flex justify-center">
              <Link href={primaryBookHref} className="btn-pill btn-pill--solid">
                <span>Dukung &amp; Kunjungi</span>
                <span>
                  <ArrowRight size={12} weight="bold" />
                </span>
              </Link>
            </div>
          </div>

          {/* Editorial mosaic — offset 3-up rows, no absolute positioning */}
          <div className="mt-14 hidden md:block">
            <div className="kbp-grid">
              {mosaic.slice(0, 3).map((item, i) => (
                <div
                  key={item.id}
                  className="span-4 appear-scale-in media-frame"
                  style={{ aspectRatio: i === 1 ? "3 / 4" : "4 / 5" }}
                >
                  <img src={item.src} alt={item.title} loading="lazy" />
                </div>
              ))}
            </div>
            <div className="kbp-grid mt-6">
              {mosaic.slice(3, 6).map((item, i) => (
                <div
                  key={item.id}
                  className="span-4 appear-scale-in media-frame"
                  style={{ aspectRatio: i === 1 ? "4 / 5" : "3 / 4" }}
                >
                  <img src={item.src} alt={item.title} loading="lazy" />
                </div>
              ))}
            </div>
          </div>

          <div className="kbp-mobile-mosaic mt-10">
            {mosaic.slice(0, 4).map((item) => (
              <div key={item.id} className="media-frame aspect-[4/5]">
                <img src={item.src} alt={item.title} loading="lazy" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================= 07 · BERITA, EVENT & GALERI (MARQUEE) */}
      <section
        id="eksplorasi-budaya"
        data-reveal
        className="phi-section border-t border-[var(--line)]"
      >
        <div className="kbp-container">
          <div className="kbp-grid items-end">
            <div className="col-1-6 appear-blur-in">
              <span className="suptitle text-[var(--accent)]">Arsip Kampung</span>
              <h2 className="text-section-fluid mt-3">Berita, agenda, dan jejak kunjungan.</h2>
            </div>
            <div className="col-9-12 flex flex-wrap gap-2 md:justify-end">
              {(
                [
                  { id: "ALL", label: "Semua" },
                  { id: "NEWS", label: "Berita" },
                  { id: "EVENT", label: "Event" },
                  { id: "GALLERY", label: "Galeri" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCategory(tab.id)}
                  aria-pressed={activeCategory === tab.id}
                  className={`chip cursor-pointer ${
                    activeCategory === tab.id
                      ? "chip--accent"
                      : "hover:border-[var(--accent)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="marquee-track mt-10 px-[var(--gutter)] md:mt-14">
          {filteredPosts.map((post) => (
            <article key={post.id} className="group">
              <div className="media-frame aspect-[4/5]">
                <img
                  src={post.image_webp || FALLBACK_IMAGE}
                  alt={post.title}
                  loading="lazy"
                  className="transition-transform duration-[1.2s] group-hover:scale-[1.04]"
                />
              </div>
              <div className="mt-3 flex items-start justify-between gap-3">
                <div>
                  <p className="suptitle text-[var(--accent)]">
                    {post.category === "NEWS"
                      ? "Berita Budaya"
                      : post.category === "EVENT"
                      ? "Agenda Event"
                      : "Galeri Kegiatan"}
                  </p>
                  <h3 className="font-display mt-1 text-[1.15rem] leading-snug">{post.title}</h3>
                </div>
                {post.event_date && (
                  <span className="chip shrink-0">
                    <CalendarBlank size={11} />
                    {post.event_date}
                  </span>
                )}
              </div>
              <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[var(--muted)]">
                {post.content}
              </p>
            </article>
          ))}
          {filteredPosts.length === 0 && (
            <p className="py-10 text-sm text-[var(--muted)]">
              Belum ada arsip pada kategori ini.
            </p>
          )}
        </div>
      </section>

      {/* ====================================== 08 · RENCANA KUNJUNGAN (CREAM) */}
      <section id="reservasi" data-reveal className="kbp-plan">
        <div className="kbp-container">
          <div className="kbp-grid items-center">
            <div className="col-1-5">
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

              <form onSubmit={handleLookup} className="mt-8 flex max-w-[26rem] border-b border-[var(--line)] pb-2">
                <input
                  type="text"
                  value={quickCode}
                  onChange={(e) => setQuickCode(e.target.value)}
                  placeholder="Lacak kode: KBP-YYYYMMDD-XXX"
                  aria-label="Kode booking"
                  className="min-w-0 flex-1 bg-transparent px-1 font-mono-tech text-xs uppercase outline-none"
                />
                <button type="submit" className="suptitle cursor-pointer text-[var(--accent)]">
                  Lacak
                </button>
              </form>
            </div>

            <div className="col-7-12">
              <div className="media-frame kbp-plan__media aspect-[4/5]">
                <img
                  src={packages[2]?.image_webp || heroPkg?.image_webp || FALLBACK_IMAGE}
                  alt="Pelataran Kampung Budaya Polowijen"
                  loading="lazy"
                />
                <span className="kbp-plan__stamp">1 grup / hari · 10–30 peserta</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================= 09 · FOOTER */}
      <footer className="kbp-footer text-[var(--surface)]">
        <span className="kbp-footer__mark" aria-hidden="true">
          Polowijen
        </span>
        <div className="kbp-container relative py-[clamp(4.5rem,7vw,7rem)] kbp-footer__inner">
          <div className="kbp-grid">
            <div className="col-1-4">
              <p className="font-display text-[1.6rem] leading-tight">
                Kampung Budaya
                <br />
                Polowijen
              </p>
              <p className="mt-4 max-w-[26ch] text-xs leading-relaxed text-[var(--surface)]/75">
                Jl. Cakalang, Polowijen, Kec. Blimbing, Kota Malang, Jawa Timur.
              </p>
              <p className="mt-4 inline-flex items-center gap-2 text-xs text-[var(--surface)]/75">
                <MaskHappy size={15} weight="duotone" /> Sejak 2017 · 1 grup per hari
              </p>
            </div>

            <div className="col-5-7">
              <p className="suptitle text-[var(--surface)]/60">Paket</p>
              <ul className="mt-3 space-y-1.5 text-xs">
                {packages.slice(0, 6).map((pkg) => (
                  <li key={pkg.id}>
                    <Link href={`/book/${pkg.slug}`} className="hover:underline">
                      {pkg.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-8-9">
              <p className="suptitle text-[var(--surface)]/60">Navigasi</p>
              <ul className="mt-3 space-y-1.5 text-xs">
                <li>
                  <a href="#sejarah" className="hover:underline">
                    Sejarah
                  </a>
                </li>
                <li>
                  <a href="#paket-budaya" className="hover:underline">
                    Paket Budaya
                  </a>
                </li>
                <li>
                  <a href="#eksplorasi-budaya" className="hover:underline">
                    Arsip &amp; Event
                  </a>
                </li>
                <li>
                  <Link href="/auth" className="hover:underline">
                    Masuk / Daftar
                  </Link>
                </li>
                <li>
                  <Link href="/my-bookings" className="hover:underline">
                    Riwayat Pesanan
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="hover:underline">
                    Dashboard Admin
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-10-12">
              <p className="suptitle text-[var(--surface)]/60">Kontak</p>
              <a
                href="https://wa.me/6281234567890"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-2 text-xs hover:underline"
              >
                <WhatsappLogo size={16} weight="fill" /> +62 812 3456 7890
              </a>
              <p className="mt-3 inline-flex items-center gap-2 text-xs text-[var(--surface)]/75">
                <UsersThree size={15} /> 10–30 peserta per rombongan
              </p>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-2 border-t border-[var(--surface)]/25 pt-5 text-[0.625rem] tracking-[0.1em] uppercase text-[var(--surface)]/60 sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} Kampung Budaya Polowijen</span>
            <span className="flex flex-wrap items-center gap-3">
              <Link href="/kredit" className="hover:text-[var(--surface)]">
                Kredit Foto
              </Link>
              <span>Arsip Hidup Topeng Malangan</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
