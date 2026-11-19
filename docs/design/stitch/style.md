# Style, Art Direction & GSAP Motion Engineering (`style.md`)
**Project:** Kampung Budaya Polowijen (KBP) — Web Profile & Group Reservation Platform
**Quality Standard:** Awwwards Site of the Day (SOTD) Rubric (Target ≥ 8.0 across Design 40%, Usability 30%, Creativity 20%, Content 10%)
**Skills Applied:** `@awwwards`, `@awwwards-animations`, `@gsap-core`, `@gsap-react`, `@gsap-timeline`, `@gsap-scrolltrigger`, `@gsap-plugins`, `@gsap-utils`, `@gsap-frameworks`, `@gsap-performance`
**Theme Support:** Dual Theme — **Dark Mode** (*Wayang Night*) & **Light Mode** (*Limestone Courtyard*)

---

## 1. Awwwards Concept Card & Design Read (`@awwwards`)

> **Design Read:** Interactive cultural heritage showcase and group reservation platform for school, university, and research coordinators, built with a spatial editorial layout, kinetic typography, and choreographed 60fps GSAP scroll storytelling.

```text
Idea:        Membuka pahatan arsip hidup Topeng Malangan dan Situs Sumur Windu dalam satu panggung digital interaktif.
Metaphor:    Pahat & Tirta (Ketegasan garis pahatan kayu Topeng Malangan berpadu dengan aliran tenang air Sumur Windu).
Signature:   Horizontal Pan Showcase 6 Paket Budaya dengan containerAnimation + Flip category filtering pada Galeri/Berita.
Emotion:     3 detik pertama terasa seperti memasuki pelataran museum kontemporer yang hangat, sakral, dan terkurasi.
Motion Verb: "Menyingkap seperti tirai panggung topeng dan mengalir mengikuti ketukan gamelan" (Crisp reveal, zero jitter).
Screenshot:  Split-screen Hero dengan tipografi display bertingkat, topeng terungkap lewat tirai clip-path, dan lencana kuota real-time "1 GRUP / HARI (10-30 PAX)".
```

### Core Dials
- **`DESIGN_VARIANCE: 8`** — Grid editorial 12 kolom asimetris, setiap seksi wajib memiliki *layout family* berbeda, runtuh menjadi 1 kolom rapi pada `< 768px` (390px mobile-first check).
- **`MOTION_INTENSITY: 8`** — Satu jam penggerak tunggal (*One Clock*: `gsap.ticker` + `Lenis`), koreografi timeline berlapis, dan fallback instan pada `prefers-reduced-motion: reduce`.
- **`VISUAL_DENSITY: 3`** — Ritme galeri seni pada Landing Page (`py-24` hingga `py-36`), kepadatan fungsional tinggi dan kontras jelas pada halaman Kalender Booking & Dashboard Admin.

---

## 2. Dual Theme Color Tokens (Dark & Light Mode)

Warna dikendalikan melalui variabel CSS semantik pada `:root` (Light Mode) dan `html.dark` (Dark Mode). Ketika tema berganti, seluruh permukaan, teks, dan garis bertransisi serempak tanpa *mixed-theme section* yang membingungkan mata.

| Semantic Token | Light Mode (*Limestone Courtyard*) | Dark Mode (*Wayang Night*) | Peran Visual |
|---|---|---|---|
| `--ground` | `#F4F3EF` (Alabaster Stone) | `#0B0C0E` (Obsidian Charcoal) | Latar belakang utama halaman |
| `--surface` | `#EAE8E1` (Carved Sandstone) | `#131519` (Smoked Basalt) | Kartu paket, panel kalender, kontainer bento |
| `--curtain` | `#DEDAD0` (Raw Clay Curtain) | `#1B1E24` (Stage Curtain) | Latar transisi halaman & loader |
| `--glass` | `rgba(244, 243, 239, 0.82)` | `rgba(19, 21, 25, 0.82)` | Floating Navbar (`backdrop-blur-md`) |
| `--ink` | `#121316` (Sumi Ink) | `#F2EFE9` (Raw Silk) | Teks utama & headline (Kontras WCAG AAA) |
| `--muted` | `#52555E` (Weathered Slate) | `#9CA0AB` (Ash Silver) | Teks deskripsi & metadata (Kontras WCAG AA) |
| `--line` | `rgba(18, 19, 22, 0.12)` | `rgba(242, 239, 233, 0.12)` | Hairline grid 1px & pembatas struktural |
| `--accent` | `#C83E2B` (Malangan Vermilion) | `#E0533C` (Torchlit Vermilion) | Warna aksen tunggal untuk CTA utama & fokus aktif |
| `--jade` | `#1F5E4B` (Bamboo Jade) | `#348F73` (Luminous Jade) | Indikator tanggal tersedia & status `CONFIRMED` |

---

## 3. Tipografi, Skala Fluid & Aturan Copy (`@awwwards`)

- **Display Font (`--font-display`):** `Syne` atau `Plus Jakarta Sans` (700/800) dengan *tight negative tracking* (`-0.03em` s/d `-0.04em`) dan *optical alignment*.
  - *Italic Descender Guard:* Kata miring pada judul wajib diberi `leading-[1.12]` dan `pb-1` agar ekor huruf (`g, y, p, j`) tidak terpotong oleh `overflow: clip`.
- **Body Font (`--font-sans`):** `Plus Jakarta Sans` (400/500), ukuran `16px–18px`, `leading-[1.55]`, lebar baca maksimal `65ch`.
- **Technical Mono (`--font-mono`):** `JetBrains Mono` (500) untuk koordinat geografis Polowijen (`7°56'18"S 112°38'42"E`), nomor urut paket (`01 / 06`), kuota (`10-30 PAX`), harga, dan kode booking (`KBP-YYYYMMDD-XXX`).

| Peran Teks | Fluid CSS Scale | Tracking & Leading | Aturan Ketat |
|---|---|---|---|
| Hero Title (`h1`) | `clamp(2.5rem, 5.2vw + 1rem, 5.25rem)` | `tracking-[-0.035em] leading-[1.04]` | Maksimal 2 baris di desktop, satu `<h1>` per halaman |
| Section Heading (`h2`) | `clamp(1.875rem, 3.4vw + 0.75rem, 3.5rem)` | `tracking-[-0.03em] leading-[1.08]` | Tanpa *split-header filler* |
| Card Heading (`h3`) | `clamp(1.25rem, 1.5vw + 0.5rem, 1.75rem)` | `tracking-[-0.02em] leading-[1.2]` | Sentence case yang lugas |
| Meta / Index | `0.75rem` (`12px`) `font-mono uppercase` | `tracking-[0.16em] leading-none` | Maksimal 1 eyebrow per 3 seksi |

**Aturan Copywriting Awwwards:**
- Dilarang menggunakan tanda *em-dash* atau *en-dash* sebagai hiasan kalimat di teks antarmuka.
- Hindari kata klise AI; gunakan kata benda spesifik budaya Polowijen (Topeng Malangan, Situs Sumur Windu, Ki Tjondro Suwono / Mbah Reni, Sobo Pawon, Medoyoh, Metri).
- Satu label konsisten untuk intent pemesanan di seluruh halaman: **`Pesan Kunjungan`**.

---

## 4. Rencana Komposisi Seksi (ASCII Wireframe — Tanpa Duplikasi Layout)

Setiap seksi pada Landing Page menggunakan keluarga tata letak yang berbeda sesuai aturan `@awwwards`:

```text
[1. HERO: Split Architectural Stage (100dvh)]
+-----------------------------------+-------------------------+
| 7°56'18"S 112°38'42"E             |                         |
| H1: KAMPUNG BUDAYA POLOWIJEN      |   [CLIP-PATH CURTAIN    |
| Sub: Warisan Topeng Malangan &    |    HERO VISUAL +        |
|      Reservasi Edukasi Rombongan  |    IDLE BREATHING       |
| [Pesan Kunjungan] [Cek Booking]   |    MASK LAYER]          |
| Status: 1 Grup/Hari (10-30 Orang) |                         |
+-----------------------------------+-------------------------+

[2. SEJARAH & LATAR BELAKANG: Sticky Narrative Stage]
+------------------+------------------------------------------+
| [PINNED CHAPTER] |  Babak 01: Situs Sumur Windu             |
|  01 / 03         |  --------------------------------------  |
|  JejaK Leluhur   |  Babak 02: Ki Tjondro Suwono (Mbah Reni) |
|  [Progress Bar]  |  --------------------------------------  |
|                  |  Babak 03: Kebangkitan Topeng Malangan   |
+------------------+------------------------------------------+

[3. KATALOG 6 PAKET LAYANAN: Pinned Horizontal Pan Track]
+-------------------------------------------------------------+
| Header: Paket Layanan Budaya         [01 / 06 — Geser ->]   |
| +---------------+ +---------------+ +---------------+       |
| | 01 EDUKASI    | | 02 SOBO PAWON | | 03 SAMBUNG    | ...   |
| | Rp../Orang    | | Rp../Orang    | | Rp../Grup     |       |
| | [Pesan]       | | [Pesan]       | | [Pesan]       |       |
| +---------------+ +---------------+ +---------------+       |
+-------------------------------------------------------------+

[4. BERITA, EVENT & GALERI: Flip-Filtered Asymmetric Bento]
+-------------------------------------------------------------+
| Filter Tabs: [Semua] [Berita Budaya] [Event] [Galeri]       |
| +---------------------------+ +-------------+ +-----------+ |
| | FEATURED EVENT / NEWS     | | GALLERY 01  | | NEWS 02   | |
| | (Col-span-6, Row-span-2)  | +-------------+ +-----------+ |
| |                           | +---------------------------+ |
| |                           | | EVENT / GALLERY WIDE (6)  | |
| +---------------------------+ +---------------------------+ |
+-------------------------------------------------------------+
```

---

## 5. Arsitektur GSAP & Standar Implementasi 7 Skill GSAP

### 5.1 Registrasi Plugin Tunggal & Single Clock (`@gsap-react`, `@gsap-plugins`, `@awwwards-animations`)
Seluruh plugin GSAP (semuanya gratis di paket `gsap` resmi) didaftarkan **satu kali** di module level pada `src/lib/gsap.ts`, dan `Lenis` dihubungkan ke `gsap.ticker` agar hanya ada **satu jam penggerak (One Clock)** di seluruh aplikasi:

```tsx
// src/lib/gsap.ts
"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Flip } from "gsap/Flip";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { CustomEase } from "gsap/CustomEase";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(
  useGSAP,
  ScrollTrigger,
  SplitText,
  Flip,
  ScrollToPlugin,
  CustomEase
);

// Easing khas Kampung Budaya Polowijen
CustomEase.create("malangan", "0.22, 1, 0.36, 1");

gsap.defaults({
  duration: 0.75,
  ease: "malangan",
});

export { gsap, ScrollTrigger, SplitText, Flip, ScrollToPlugin, CustomEase, useGSAP };
```

### 5.2 Aturan Core Tween, Transform Aliases & Responsivitas (`@gsap-core`)
- **Transform Aliases Wajib:** Gunakan `x`, `y`, `xPercent`, `yPercent`, `scale`, `rotation` (dalam camelCase). Dilarang menulis string CSS `transform` mentah atau menumpuk class transform CSS di elemen yang sedang dianimasikan GSAP.
- **`autoAlpha` di Atas `opacity`:** Untuk modal bukti bayar, drawer mobile, dan tooltip kalender, gunakan `autoAlpha: 0 -> 1` agar elemen tersembunyi otomatis mendapat `visibility: hidden` dan tidak menghalangi klik.
- **`immediateRender: false` & `overwrite: "auto"`:** Saat satu elemen memiliki animasi masuk (*intro*) dan animasi scroll lanjutan, tween kedua wajib menyertakan `immediateRender: false` dan `overwrite: "auto"`.
- **Responsive & Reduced-Motion (`gsap.matchMedia()`):**
  Semua koreografi scroll wajib dibungkus `gsap.matchMedia()` dengan kondisi terstruktur:
  ```tsx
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
        gsap.set(".anim-target", { clearProps: "all", autoAlpha: 1 });
        return;
      }
      // Koreografi desktop vs mobile...
    },
    containerRef
  );
  ```

### 5.3 Siklus Hidup Komponen & Context Safety (`@gsap-react`, `@gsap-frameworks`)
- Gunakan hook `useGSAP(() => { ... }, { scope: containerRef, dependencies: [...], revertOnUpdate: true })` di setiap Client Component beranimasi.
- **Scoping Ketat:** Jangan pernah memanggil selector string global (`.card`, `.title`) tanpa `scope: containerRef`.
- **`contextSafe()` Wajib untuk Event Handler:** Semua animasi yang dipicu setelah render awal (`onClick`, `onPointerMove`, tab filter kategori, tombol navigasi) wajib dibungkus `contextSafe()`:
  ```tsx
  const { contextSafe } = useGSAP({ scope: containerRef });
  const handleFilterClick = contextSafe((category: string) => {
    const state = Flip.getState(".bento-item");
    setActiveCategory(category);
    requestAnimationFrame(() => {
      Flip.from(state, { duration: 0.55, ease: "power3.inOut", stagger: 0.03, simple: true });
    });
  });
  ```
- Panggil `ScrollTrigger.refresh()` setelah data asinkron atau filter DOM selesai memperbarui tinggi halaman.

### 5.4 Sekuens Timeline & Position Parameter (`@gsap-timeline`)
- Gunakan `gsap.timeline({ defaults: { ease: "malangan", duration: 0.8 } })` dengan **labels** (`tl.addLabel("curtainOpen", 0)`) dan **position parameter** (`"<"`, `"<0.12"`, `"-=0.25"`) ketimbang menumpuk `delay` manual.
- **Aturan Emas Timeline + ScrollTrigger:** `scrollTrigger` **hanya boleh dipasang pada Timeline utama (top-level)**, dilarang keras menaruh `scrollTrigger` pada child tween di dalam timeline.

### 5.5 Koreografi ScrollTrigger & Container Animation (`@gsap-scrolltrigger`)
1. **Urutan Pembuatan Top-to-Bottom:** ScrollTrigger dibuat berurutan dari Hero -> Sejarah -> Katalog Paket -> Bento Berita/Galeri (atau gunakan `refreshPriority` jika ada komponen dinamis).
2. **Katalog 6 Paket Layanan Budaya (`containerAnimation` Horizontal Scroll):**
   - Pada desktop (`isDesktop`), kontainer seksi paket di-pin (`start: "top top"`, `pin: true`, `scrub: 1`, `invalidateOnRefresh: true`).
   - Tween penggeser track horizontal **wajib menggunakan `ease: "none"`** agar pemetaan scroll 1:1 tetap akurat.
   - Animasi internal kartu paket (seperti badge harga atau parallax foto paket saat kartu masuk ke tengah layar) dikaitkan melalui properti `containerAnimation: horizontalTween`.
3. **Batch Reveal untuk Berita & Galeri (`ScrollTrigger.batch()`):**
   - Gunakan `ScrollTrigger.batch(".bento-card", { interval: 0.1, batchMax: 3, start: "top 85%", onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, stagger: 0.08, overwrite: true }) })` untuk efisiensi observer.

### 5.6 Pemanfaatan Plugin Resmi (`@gsap-plugins`)
- **`SplitText` (Accessible Kinetic Typography):**
  Gunakan `SplitText.create(".hero-heading", { type: "lines,words", mask: "lines", autoSplit: true, aria: "auto", onSplit(self) { return gsap.from(self.lines, { yPercent: 110, stagger: 0.07, duration: 0.9, ease: "malangan" }); } })`. Opsi `aria: "auto"` dan `autoSplit: true` menjaga pembaca layar tetap aksesibel dan otomatis merapikan baris saat font selesai dimuat.
- **`Flip` (Seamless Category Filtering):**
  Transisi tata letak saat pengunjung memfilter `Semua`, `Berita Budaya`, `Event`, dan `Galeri Kegiatan` menggunakan `Flip.getState()` dan `Flip.from()` dengan `simple: true`.
- **`ScrollToPlugin` (Smooth Section Jump):**
  Navigasi anchor di Navbar menggunakan `gsap.to(window, { duration: 0.9, scrollTo: { y: targetId, offsetY: 88 }, ease: "power3.inOut" })`.

### 5.7 Fungsi Utilitas Matematika & Koleksi (`@gsap-utils`)
Gunakan *curried function form* (tanpa argumen nilai terakhir) agar fungsi kalkulasi tidak dibuat ulang setiap frame:
- `gsap.utils.clamp(10, 30)` — Mengunci input jumlah peserta rombongan secara instan di UI kalkulator harga (`10–30 orang`).
- `gsap.utils.mapRange(0, 1, 1, 0.94)` & `gsap.utils.interpolate()` — Memetakan `self.progress` ScrollTrigger ke skala kartu dan indikator progres baca.
- `gsap.utils.snap(1)` — Memastikan angka jumlah peserta dan penghitung animasi selalu bulat.
- `gsap.utils.distribute({ base: 0, amount: 0.35, from: "start", ease: "power2.out" })` — Mendistribusikan offset stagger secara proporsional pada 6 kartu paket budaya.
- `gsap.utils.selector(containerRef)` & `gsap.utils.toArray()` — Mengambil elemen target secara aman di dalam scope komponen.

---

## 6. Standar Performa 60fps & Kenyamanan Pengguna (`@gsap-performance`)

1. **Compositor-Only Properties:**
   - Hanya animasikan `x`, `y`, `xPercent`, `yPercent`, `scale`, `rotation`, `opacity`/`autoAlpha`, dan `clipPath`.
   - **Dilarang keras** menganimasikan `top`, `left`, `width`, `height`, `margin`, atau `padding` yang memicu *layout thrashing*.
2. **Zero-Allocation Pointer Physics dengan `gsap.quickTo()`:**
   - Untuk efek *Magnetic CTA Button* (`Pesan Kunjungan`) dan interaksi arah kursor pada kartu paket di desktop, wajib gunakan `gsap.quickTo(el, "x", { duration: 0.35, ease: "power3.out" })` dan `gsap.quickTo(el, "y", { duration: 0.35, ease: "power3.out" })`. Dilarang memanggil `gsap.to()` baru atau `useState()` di dalam event `pointermove`.
3. **Disiplin `will-change` & Layer GPU:**
   - Pasang `will-change: transform` hanya pada track horizontal yang sedang di-pin dan kartu hero yang aktif bergerak. Jangan memasang `will-change` di seluruh elemen DOM.
   - Layer grain tekstur bersifat statis (`fixed inset-0 pointer-events-none z-50 opacity-[0.025]`) sehingga tidak pernah memicu *repaint* saat halaman digulir.
4. **Hemat Resource & Pause Off-Screen:**
   - Animasi *idle breathing* pada ornamen Topeng Malangan di Hero otomatis di-pause (`tween.pause()`) lewat callback `onLeave` ScrollTrigger saat pengguna menggulir melewati Hero, dan dilanjutkan (`tween.play()`) saat `onEnterBack`.
5. **Kenyamanan Pengguna & Aksesibilitas (Usability 30% Weight):**
   - Kursor bawaan sistem (*native cursor*) **wajib selalu terlihat**.
   - Halaman Form Pemesanan (`/book/[slug]`), Cek Status (`/booking/[code]`), dan Dashboard Admin (`/admin`) mengutamakan kecepatan transaksi: bebas dari *scroll-hijacking*, memiliki *focus ring* jelas, tap target minimal `44×44px` di perangkat mobile, dan waktu respon input instan (`INP < 200ms`, `CLS < 0.05`, `LCP < 2.5s`).
