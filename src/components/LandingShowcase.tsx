"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarBlank,
  CheckCircle,
  Compass,
  MaskHappy,
  Sparkle,
  UsersThree,
  WhatsappLogo,
} from "@phosphor-icons/react";
import {
  gsap,
  ScrollTrigger,
  SplitText,
  Flip,
  useGSAP,
} from "@/lib/gsap";
import { formatRupiah } from "@/lib/booking-rules";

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

const HISTORY_CHAPTERS = [
  {
    index: "01 / 03",
    era: "Abad Ke-13 • Petirtaan Kuno",
    title: "Situs Sumur Windu & Jejak Ken Dedes",
    narrative:
      "Berakar dari sumber mata air kuno Sumur Windu di kelurahan Polowijen, kawasan ini diwariskan dalam tradisi lisan dan literatur sejarah Malang sebagai petirtaan suci masa Tumapel. Air yang tak pernah surut menjadi simbol kesuburan pengetahuan bagi generasi pelajar yang datang meneliti.",
    highlight: "Titik Nol Ekologi & Arkeologi Polowijen",
    image:
      "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=80",
  },
  {
    index: "02 / 03",
    era: "1900-an • Sang Maestro Pahat",
    title: "Ki Tjondro Suwono (Mbah Reni) & Topeng Malangan",
    narrative:
      "Dari tanah Polowijen lahir maestro pahat dan tari Topeng Malangan, Ki Tjondro Suwono yang dikenal sebagai Mbah Reni. Goresan tatah kayu sengon dengan karakter tegas Panji Asmorobangun, Sekartaji, hingga Klana Sewandana menjadi identitas estetika yang membedakan langgam Polowijen.",
    highlight: "Pusat Silsilah Seni Pahat & Tari Topeng",
    image:
      "https://images.unsplash.com/photo-1584810359583-96fc3448beaa?auto=format&fit=crop&w=1000&q=80",
  },
  {
    index: "03 / 03",
    era: "Masa Kini • Laboratorium Hidup",
    title: "Ekosistem Edukasi Eksklusif 1 Grup Per Hari",
    narrative:
      "Warga Polowijen mengubah lorong kampung menjadi ruang belajar terbuka: gazebo bambu, sanggar kriya, dan tradisi Sobo Pawon. Demi menjaga kualitas bimbingan riset mahasiswa dan siswa, kunjungan dikurasi ketat maksimal 1 rombongan (10 hingga 30 peserta) setiap harinya.",
    highlight: "Konservasi Berbasis Komunitas Warga",
    image:
      "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80",
  },
];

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
  const magneticBtnRef = useRef<HTMLAnchorElement>(null);
  const router = useRouter();

  const [activeCategory, setActiveCategory] = useState<"ALL" | "NEWS" | "EVENT" | "GALLERY">("ALL");
  const [activeChapter, setActiveChapter] = useState(0);
  const [quickCode, setQuickCode] = useState("");

  const { contextSafe } = useGSAP({ scope: rootRef });

  // Main GSAP Choreography (@gsap-core, @gsap-react, @gsap-timeline, @gsap-scrolltrigger, @gsap-plugins, @gsap-utils, @gsap-performance)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 768px)",
          isMobile: "(max-width: 767px)",
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { isDesktop, reduceMotion } = context.conditions!;

          if (reduceMotion) {
            gsap.set(
              [
                ".hero-meta",
                ".hero-sub",
                ".hero-cta-row",
                ".hero-curtain",
                ".history-card",
                ".bento-card",
              ],
              { clearProps: "all", autoAlpha: 1 }
            );
            return;
          }

          // 1. HERO TIMELINE: SplitText masked line reveal + Clip-Path curtain + Idle breathing
          const heroTl = gsap.timeline({
            defaults: { ease: "malangan", duration: 0.9 },
          });
          heroTl.addLabel("start", 0);

          SplitText.create(".hero-split-title", {
            type: "lines,words",
            mask: "lines",
            autoSplit: true,
            aria: "auto",
            onSplit(self) {
              return gsap.from(self.lines, {
                yPercent: 112,
                stagger: 0.08,
                duration: 0.95,
                ease: "malangan",
              });
            },
          });

          heroTl
            .from(
              ".hero-meta",
              { y: 18, autoAlpha: 0, duration: 0.65 },
              "start"
            )
            .fromTo(
              ".hero-curtain",
              { clipPath: "inset(100% 0% 0% 0%)" },
              {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 1.25,
                ease: "power4.inOut",
              },
              "start+=0.05"
            )
            .from(
              ".hero-curtain-img",
              { scale: 1.22, duration: 1.45, ease: "power2.out" },
              "start+=0.05"
            )
            .from(
              [".hero-sub", ".hero-cta-row"],
              { y: 24, autoAlpha: 0, stagger: 0.1, duration: 0.7 },
              "start+=0.35"
            );

          // Idle breathing state on Hero cultural emblem (paused off-screen per @gsap-performance)
          const idleFloatingTween = gsap.to(".hero-idle-badge", {
            yPercent: -8,
            rotation: "2_short",
            duration: 2.8,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          });

          ScrollTrigger.create({
            trigger: ".hero-stage",
            start: "top top",
            end: "bottom top",
            onLeave: () => idleFloatingTween.pause(),
            onEnterBack: () => idleFloatingTween.play(),
          });

          // 2. SEJARAH SECTION: Sticky Narrative Timeline + gsap.utils.mapRange progress
          const historyCards = gsap.utils.toArray<HTMLElement>(".history-card");
          const clampProgress = gsap.utils.clamp(0, 1);

          ScrollTrigger.create({
            trigger: ".history-stage",
            start: "top top",
            end: "bottom bottom",
            onUpdate: (self) => {
              const p = clampProgress(self.progress);
              gsap.set(".history-progress-fill", { scaleY: p });
              const idx = Math.min(
                HISTORY_CHAPTERS.length - 1,
                Math.floor(p * HISTORY_CHAPTERS.length)
              );
              setActiveChapter(idx);
            },
          });

          historyCards.forEach((card) => {
            gsap.from(card, {
              y: 48,
              autoAlpha: 0,
              duration: 0.8,
              scrollTrigger: {
                trigger: card,
                start: "top 82%",
              },
            });
          });

          // 3. KATALOG 6 PAKET BUDAYA: Fake Horizontal Scroll + containerAnimation (@gsap-scrolltrigger)
          if (isDesktop) {
            const track = document.querySelector<HTMLElement>(".packages-track");
            const stage = document.querySelector<HTMLElement>(".packages-pin-stage");
            const cards = gsap.utils.toArray<HTMLElement>(".package-card");

            if (track && stage && cards.length > 0) {
              const getScrollDistance = () =>
                Math.max(0, track.scrollWidth - window.innerWidth + 96);

              // ease: "none" is mandatory for containerAnimation 1:1 mapping (@gsap-scrolltrigger)
              const horizontalTween = gsap.to(track, {
                x: () => -getScrollDistance(),
                ease: "none",
                scrollTrigger: {
                  trigger: stage,
                  start: "top top",
                  end: () => `+=${getScrollDistance()}`,
                  pin: true,
                  scrub: 1,
                  invalidateOnRefresh: true,
                  onUpdate: (self) => {
                    gsap.set(".packages-progress-bar", {
                      scaleX: clampProgress(self.progress),
                    });
                  },
                },
              });

              // Nested parallax inside each package card driven by containerAnimation
              cards.forEach((card) => {
                const img = card.querySelector(".pkg-parallax-img");
                if (img) {
                  gsap.fromTo(
                    img,
                    { scale: 1.14, xPercent: -5 },
                    {
                      scale: 1,
                      xPercent: 5,
                      ease: "none",
                      scrollTrigger: {
                        containerAnimation: horizontalTween,
                        trigger: card,
                        start: "left right",
                        end: "right left",
                        scrub: true,
                      },
                    }
                  );
                }
              });
            }
          } else {
            // Mobile fallback: staggered vertical card entrance using gsap.utils.distribute
            gsap.from(".package-card", {
              y: 36,
              autoAlpha: 0,
              stagger: gsap.utils.distribute({
                base: 0,
                amount: 0.35,
                from: "start",
              }),
              scrollTrigger: {
                trigger: ".packages-pin-stage",
                start: "top 80%",
              },
            });
          }

          // 4. BENTO BERITA, EVENT & GALERI: ScrollTrigger.batch (@gsap-scrolltrigger)
          gsap.set(".bento-card", { y: 32, autoAlpha: 0 });
          ScrollTrigger.batch(".bento-card", {
            interval: 0.1,
            batchMax: 3,
            start: "top 86%",
            onEnter: (batch) =>
              gsap.to(batch, {
                autoAlpha: 1,
                y: 0,
                stagger: 0.08,
                duration: 0.7,
                ease: "malangan",
                overwrite: true,
              }),
          });
        }
      );

      // Zero-allocation magnetic CTA button using gsap.quickTo (@gsap-performance)
      const btn = magneticBtnRef.current;
      if (btn && window.matchMedia("(min-width: 1024px)").matches) {
        const xTo = gsap.quickTo(btn, "x", { duration: 0.35, ease: "power3.out" });
        const yTo = gsap.quickTo(btn, "y", { duration: 0.35, ease: "power3.out" });

        const onMove = (e: PointerEvent) => {
          const rect = btn.getBoundingClientRect();
          const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
          const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
          xTo(dx);
          yTo(dy);
        };
        const onLeave = () => {
          xTo(0);
          yTo(0);
        };

        btn.addEventListener("pointermove", onMove);
        btn.addEventListener("pointerleave", onLeave);
        return () => {
          btn.removeEventListener("pointermove", onMove);
          btn.removeEventListener("pointerleave", onLeave);
          mm.revert();
        };
      }

      return () => mm.revert();
    },
    { scope: rootRef }
  );

  // Flip Category Filtering wrapped in contextSafe() (@gsap-plugins & @gsap-react)
  const handleCategoryChange = contextSafe(
    (nextCat: "ALL" | "NEWS" | "EVENT" | "GALLERY") => {
      if (nextCat === activeCategory) return;
      const state = Flip.getState(".bento-card");
      setActiveCategory(nextCat);

      requestAnimationFrame(() => {
        Flip.from(state, {
          duration: 0.55,
          ease: "power3.inOut",
          stagger: 0.03,
          simple: true,
          onComplete: () => ScrollTrigger.refresh(),
        });
      });
    }
  );

  const filteredPosts =
    activeCategory === "ALL"
      ? posts
      : posts.filter((p) => p.category === activeCategory);

  const handleQuickLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickCode.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/booking/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div ref={rootRef} id="main-content" className="relative">
      {/* =====================================================================
          SECTION 1: SPLIT ARCHITECTURAL HERO STAGE (100dvh, max 4 text elements)
         ===================================================================== */}
      <section className="hero-stage relative flex min-h-[100dvh] items-center border-b border-[var(--line)] pt-22 pb-12 lg:pt-24 lg:pb-16">
        <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-10">
          {/* Left Column (7 cols): Coordinates, H1, Subtext (<=20 words), CTAs */}
          <div className="flex flex-col items-start lg:col-span-7">
            {/* Element 1: Eyebrow Coordinates & Real-Time Quota Pill */}
            <div className="hero-meta mb-6 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-1.5 font-mono-tech text-xs tracking-[0.14em] text-[var(--ink)] uppercase">
                <span
                  className={`h-2 w-2 rounded-full ${
                    todayBooked ? "bg-amber-500" : "bg-[var(--jade)]"
                  }`}
                />
                {todayBooked ? "Hari Ini Terisi 1 Grup" : "Slot Kunjungan Terbuka"}
              </span>
              <span className="font-mono-tech text-xs tracking-[0.16em] text-[var(--muted)] uppercase">
                7°56&apos;18&quot;S 112°38&apos;42&quot;E • MALANG
              </span>
            </div>

            {/* Element 2: Hero Headline (max 2 lines on desktop, SplitText target) */}
            <h1 className="hero-split-title font-display text-hero-fluid mb-6 font-extrabold text-[var(--ink)]">
              Arsip Hidup Topeng{" "}
              <span className="inline-block pb-1 leading-[1.12] text-[var(--accent)] italic">
                Malangan
              </span>{" "}
              &amp; Tradisi Polowijen.
            </h1>

            {/* Element 3: Subtext (<= 20 words per @docs/style.md layout discipline) */}
            <p className="hero-sub mb-8 max-w-[54ch] text-base leading-relaxed text-[var(--muted)] sm:text-lg">
              Reservasi kunjungan edukasi eksklusif satu grup per hari untuk
              mahasiswa, pelajar, dan peneliti budaya dengan kuota 10 hingga 30
              peserta.
            </p>

            {/* Element 4: Primary & Secondary CTAs */}
            <div className="hero-cta-row flex flex-wrap items-center gap-4">
              <Link
                ref={magneticBtnRef}
                href="/book/paket-edukasi"
                className="inline-flex items-center gap-3 rounded-full bg-[var(--accent)] px-7 py-4 text-sm font-semibold text-white shadow-sm transition-transform active:scale-98"
              >
                <span>Pesan Kunjungan</span>
                <ArrowRight size={18} weight="bold" />
              </Link>
              <a
                href="#paket-budaya"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-6 py-4 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
              >
                <span>Eksplorasi 6 Paket</span>
              </a>
            </div>
          </div>

          {/* Right Column (5 cols): Clip-Path Architectural Stage */}
          <div className="relative lg:col-span-5">
            <div className="hero-curtain relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)]">
              <img
                src={
                  packages[0]?.image_webp ||
                  "https://images.unsplash.com/photo-1584810359583-96fc3448beaa?auto=format&fit=crop&w=1200&q=80"
                }
                alt="Pahatan Topeng Malangan Kampung Budaya Polowijen"
                className="hero-curtain-img h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

              {/* Bottom caption inside Hero frame */}
              <div className="absolute right-5 bottom-5 left-5 flex items-end justify-between text-white">
                <div>
                  <p className="font-mono-tech text-[11px] tracking-[0.16em] text-white/75 uppercase">
                    WARISAN KI TJONDRO SUWONO
                  </p>
                  <p className="font-display text-lg font-bold">
                    Langgam Topeng Polowijen
                  </p>
                </div>
                <span className="rounded-full border border-white/25 bg-black/45 px-3 py-1 font-mono-tech text-xs backdrop-blur-sm">
                  10-30 PAX / GRUP
                </span>
              </div>
            </div>

            {/* Idle Breathing Cultural Badge (Single clock driven, pauses off-screen) */}
            <div className="hero-idle-badge absolute -top-5 -left-4 hidden items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-lg sm:flex">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent)] text-white">
                <MaskHappy size={24} weight="duotone" />
              </div>
              <div>
                <p className="font-mono-tech text-[10px] tracking-[0.15em] text-[var(--muted)] uppercase">
                  KAPASITAS HARIAN
                </p>
                <p className="font-display text-sm font-bold text-[var(--ink)]">
                  Eksklusif 1 Rombongan / Hari
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: STICKY NARRATIVE HISTORY STAGE (Situs Sumur Windu & Mbah Reni)
         ===================================================================== */}
      <section
        id="sejarah"
        className="history-stage relative border-b border-[var(--line)] py-24 lg:py-36"
      >
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-10">
          {/* Pinned Left Narrative Index */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <h2 className="font-display text-section-fluid mb-5 font-extrabold text-[var(--ink)]">
                Latar Belakang &amp; Silsilah Budaya Polowijen.
              </h2>
              <p className="mb-8 max-w-[48ch] text-base leading-relaxed text-[var(--muted)]">
                Kampung Budaya Polowijen berdiri di atas tiga lapisan sejarah
                yang saling menguatkan: mata air kuno, kriya tatah topeng, dan
                ketahanan komunitas warga.
              </p>

              {/* Interactive Chapter Indicator */}
              <div className="relative flex gap-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6">
                <div className="relative w-1 overflow-hidden rounded-full bg-[var(--line)]">
                  <div
                    className="history-progress-fill absolute inset-0 origin-top bg-[var(--accent)]"
                    style={{ transform: "scaleY(0.33)" }}
                  />
                </div>
                <div className="flex flex-col gap-4">
                  {HISTORY_CHAPTERS.map((chap, idx) => (
                    <div
                      key={chap.index}
                      className={`transition-opacity duration-300 ${
                        activeChapter === idx ? "opacity-100" : "opacity-45"
                      }`}
                    >
                      <span className="font-mono-tech text-xs font-bold text-[var(--accent)]">
                        {chap.index} • {chap.era}
                      </span>
                      <p className="font-display text-sm font-bold text-[var(--ink)]">
                        {chap.title}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Narrative Chapters */}
          <div className="flex flex-col gap-12 lg:col-span-7">
            {HISTORY_CHAPTERS.map((chap) => (
              <article
                key={chap.index}
                className="history-card overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)]"
              >
                <div className="aspect-[16/9] w-full overflow-hidden border-b border-[var(--line)]">
                  <img
                    src={chap.image}
                    alt={chap.title}
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                </div>
                <div className="p-6 sm:p-8">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tech text-xs tracking-[0.15em] text-[var(--accent)] uppercase">
                      {chap.index} • {chap.era}
                    </span>
                    <span className="rounded-full border border-[var(--line)] bg-[var(--ground)] px-3 py-1 font-mono-tech text-[11px] text-[var(--muted)]">
                      {chap.highlight}
                    </span>
                  </div>
                  <h3 className="font-display text-card-fluid mb-3 font-bold text-[var(--ink)]">
                    {chap.title}
                  </h3>
                  <p className="max-w-[65ch] text-base leading-relaxed text-[var(--muted)]">
                    {chap.narrative}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: PINNED HORIZONTAL PAN SHOWCASE — 6 PAKET LAYANAN BUDAYA
         ===================================================================== */}
      <section
        id="paket-budaya"
        className="packages-pin-stage relative overflow-hidden border-b border-[var(--line)] py-20 lg:flex lg:min-h-[100dvh] lg:flex-col lg:justify-center lg:py-16"
      >
        <div className="mx-auto mb-8 w-full max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="font-mono-tech mb-2 block text-xs tracking-[0.16em] text-[var(--accent)] uppercase">
                02 / KATALOG RESERVASI ROMBONGAN
              </span>
              <h2 className="font-display text-section-fluid font-extrabold text-[var(--ink)]">
                6 Paket Layanan Budaya Polowijen.
              </h2>
            </div>

            <div className="flex flex-col items-start gap-2 md:items-end">
              <div className="flex items-center gap-3 font-mono-tech text-xs text-[var(--muted)]">
                <UsersThree size={18} className="text-[var(--accent)]" />
                <span>Kuota Wajib: 10–30 Peserta (1 Grup / Hari)</span>
              </div>
              {/* Scroll progress bar for horizontal track */}
              <div className="hidden h-1 w-48 overflow-hidden rounded-full bg-[var(--line)] lg:block">
                <div
                  className="packages-progress-bar h-full w-full origin-left bg-[var(--accent)]"
                  style={{ transform: "scaleX(0.15)" }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Horizontal Pan Track on Desktop, Vertical Stack on Mobile */}
        <div className="packages-track flex flex-col gap-6 px-4 sm:px-6 md:flex-row md:px-10 lg:w-max">
          {packages.map((pkg, idx) => {
            const isPerPerson = pkg.price_type === "PER_PERSON";
            return (
              <article
                key={pkg.id}
                className="package-card group flex w-full flex-col justify-between overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)] md:w-[420px] lg:w-[450px] shrink-0"
              >
                <div>
                  {/* Card Image with containerAnimation parallax */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--line)]">
                    <img
                      src={pkg.image_webp}
                      alt={pkg.name}
                      className="pkg-parallax-img h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />

                    <div className="absolute top-4 right-4 left-4 flex items-center justify-between">
                      <span className="rounded-full bg-black/65 px-3 py-1 font-mono-tech text-xs font-bold text-white backdrop-blur-sm">
                        0{idx + 1} / 0{packages.length}
                      </span>
                      <span
                        className={`rounded-full px-3.5 py-1 font-mono-tech text-xs font-bold text-white ${
                          isPerPerson ? "bg-[var(--accent)]" : "bg-[var(--jade)]"
                        }`}
                      >
                        {isPerPerson ? "HARGA PER ORANG" : "HARGA PAKET GRUP"}
                      </span>
                    </div>

                    <div className="absolute right-4 bottom-3 left-4 flex items-baseline justify-between text-white">
                      <div>
                        <span className="font-display text-2xl font-extrabold">
                          {formatRupiah(pkg.price)}
                        </span>
                        <span className="ml-1 font-mono-tech text-xs text-white/80">
                          {isPerPerson ? "/ peserta" : "/ rombongan (10-30 pax)"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-6">
                    <h3 className="font-display text-card-fluid mb-1.5 font-bold text-[var(--ink)]">
                      {pkg.name}
                    </h3>
                    <p className="mb-3 text-xs font-semibold text-[var(--accent)]">
                      {pkg.tagline}
                    </p>
                    <p className="mb-5 line-clamp-3 text-sm leading-relaxed text-[var(--muted)]">
                      {pkg.description}
                    </p>

                    {/* Facilities */}
                    <ul className="space-y-2 border-t border-[var(--line)] pt-4">
                      {pkg.facilities.slice(0, 4).map((fac) => (
                        <li
                          key={fac}
                          className="flex items-start gap-2 text-xs text-[var(--ink)]"
                        >
                          <CheckCircle
                            size={15}
                            weight="fill"
                            className="mt-0.5 shrink-0 text-[var(--jade)]"
                          />
                          <span>{fac}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Card Footer CTA */}
                <div className="border-t border-[var(--line)] bg-[var(--ground)]/50 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono-tech text-[11px] text-[var(--muted)]">
                      KUOTA: {pkg.min_pax}–{pkg.max_pax} ORANG
                    </span>
                    <Link
                      href={`/book/${pkg.slug}`}
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-white transition-transform group-hover:translate-x-0.5 active:scale-95"
                    >
                      <span>Pesan Kunjungan</span>
                      <ArrowUpRight size={15} weight="bold" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: FLIP-FILTERED ASYMMETRIC BENTO (Berita, Event & Galeri)
         ===================================================================== */}
      <section
        id="eksplorasi-budaya"
        className="relative border-b border-[var(--line)] py-24 lg:py-32"
      >
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-section-fluid mb-3 font-extrabold text-[var(--ink)]">
                Berita Budaya, Agenda Event &amp; Galeri Kegiatan.
              </h2>
              <p className="max-w-[60ch] text-base text-[var(--muted)]">
                Dokumentasi kegiatan riset mahasiswa, jadwal upacara adat Metri,
                dan kabar terbaru dari pelataran Kampung Budaya Polowijen.
              </p>
            </div>

            {/* GSAP Flip Filter Buttons */}
            <div
              role="tablist"
              aria-label="Filter Kategori Konten Budaya"
              className="flex flex-wrap items-center gap-2"
            >
              {(
                [
                  { id: "ALL", label: "Semua Arsip" },
                  { id: "NEWS", label: "Berita Budaya" },
                  { id: "EVENT", label: "Agenda Event" },
                  { id: "GALLERY", label: "Galeri Kegiatan" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === tab.id}
                  onClick={() => handleCategoryChange(tab.id)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    activeCategory === tab.id
                      ? "bg-[var(--accent)] text-white"
                      : "border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Asymmetric Bento Grid (Strict Cell Count — no empty tiles) */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            {filteredPosts.map((post, idx) => {
              // Vary span rhythm asymmetrically without empty cells
              const spanClass =
                idx % 3 === 0
                  ? "md:col-span-7"
                  : idx % 3 === 1
                  ? "md:col-span-5"
                  : "md:col-span-12 lg:col-span-6";

              const badgeLabel =
                post.category === "NEWS"
                  ? "BERITA BUDAYA"
                  : post.category === "EVENT"
                  ? "AGENDA EVENT"
                  : "GALERI KEGIATAN";

              return (
                <article
                  key={post.id}
                  className={`bento-card group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] ${spanClass}`}
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--line)]">
                    <img
                      src={post.image_webp}
                      alt={post.title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute top-4 left-4 flex items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1 font-mono-tech text-[11px] font-bold text-white ${
                          post.category === "EVENT"
                            ? "bg-[var(--accent)]"
                            : post.category === "GALLERY"
                            ? "bg-[var(--jade)]"
                            : "bg-black/75 backdrop-blur-sm"
                        }`}
                      >
                        {badgeLabel}
                      </span>
                      {post.event_date && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-black/75 px-3 py-1 font-mono-tech text-[11px] text-white backdrop-blur-sm">
                          <CalendarBlank size={13} />
                          {post.event_date}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <h3 className="font-display text-card-fluid mb-2.5 font-bold text-[var(--ink)]">
                        {post.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[var(--muted)]">
                        {post.content}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-[var(--line)] pt-4 font-mono-tech text-[11px] text-[var(--muted)]">
                      <span>ARSIP KBP • #{post.id.toString().padStart(2, "0")}</span>
                      <span>POLOWIJEN, MALANG</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 5: GUEST BOOKING CODE TRACKER & CALL TO ACTION FOOTER
         ===================================================================== */}
      <footer className="bg-[var(--surface)] py-20">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 gap-10 rounded-2xl border border-[var(--line)] bg-[var(--ground)] p-8 sm:p-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="mb-3 inline-flex items-center gap-2 font-mono-tech text-xs text-[var(--accent)] uppercase">
                <Sparkle size={16} weight="fill" />
                <span>SISTEM RESERVASI HYBRID (GUEST &amp; MEMBER)</span>
              </div>
              <h2 className="font-display text-section-fluid mb-3 font-extrabold text-[var(--ink)]">
                Siap Menjadwalkan Kunjungan Rombongan Anda?
              </h2>
              <p className="max-w-[58ch] text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                Tidak perlu antre chat manual. Pilih tanggal kosong pada
                kalender real-time ({upcomingBookedCount} tanggal mendatang
                telah terisi), pesan tanpa login dengan Kode Booking, atau masuk
                akun untuk menyimpan seluruh riwayat kunjungan instansi Anda.
              </p>
            </div>

            <div className="flex flex-col gap-4 lg:col-span-5">
              <form
                onSubmit={handleQuickLookup}
                className="flex flex-col gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4"
              >
                <label
                  htmlFor="footer-booking-code"
                  className="font-mono-tech text-xs font-semibold text-[var(--ink)] uppercase"
                >
                  Sudah Memesan? Cek Status &amp; Upload Bukti Bayar
                </label>
                <div className="flex gap-2">
                  <input
                    id="footer-booking-code"
                    type="text"
                    value={quickCode}
                    onChange={(e) => setQuickCode(e.target.value)}
                    placeholder="KBP-YYYYMMDD-XXX"
                    className="flex-1 rounded-full border border-[var(--line)] bg-[var(--ground)] px-4 py-2.5 font-mono-tech text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer rounded-full bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-white transition-transform active:scale-95"
                  >
                    Lacak
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/book/paket-edukasi"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-6 py-3.5 text-xs font-semibold text-[var(--ground)] transition-transform hover:-translate-y-0.5"
                >
                  <span>Pesan Kunjungan</span>
                  <ArrowRight size={16} weight="bold" />
                </Link>
                <a
                  href="https://wa.me/6281234567890?text=Halo%20Pengelola%20Kampung%20Budaya%20Polowijen,%20saya%20ingin%20bertanya%20mengenai%20kunjungan%20edukasi%20grup."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-5 py-3.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--jade)]"
                >
                  <WhatsappLogo size={17} weight="fill" className="text-[var(--jade)]" />
                  <span>Tanya Admin WA</span>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[var(--line)] pt-8 text-xs text-[var(--muted)] sm:flex-row">
            <div className="flex items-center gap-2">
              <Compass size={16} className="text-[var(--accent)]" />
              <span>
                Kampung Budaya Polowijen • Jl. Cakalang, Polowijen, Kec.
                Blimbing, Kota Malang, Jawa Timur
              </span>
            </div>
            <div className="flex items-center gap-6 font-mono-tech text-[11px]">
              <Link href="/auth" className="hover:text-[var(--ink)]">
                MASUK / DAFTAR
              </Link>
              <Link href="/my-bookings" className="hover:text-[var(--ink)]">
                RIWAYAT PESANAN
              </Link>
              <Link href="/admin" className="hover:text-[var(--ink)]">
                DASHBOARD ADMIN
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
