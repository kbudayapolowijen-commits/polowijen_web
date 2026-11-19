# Task Breakdown & Milestones (`task.md`)
**Project:** Kampung Budaya Polowijen — Web Profile & Group Booking Platform ($0 Vercel + Neon DB)

---

## Milestone 1: Foundation, Skills & Database Schema
- [x] **T1.1:** Install agent skills (`vercel-react-best-practices`, `neon-postgres`) di project.
- [x] **T1.2:** Susun dokumen perencanaan di `docs/prd.md`, `docs/style.md`, dan `docs/task.md`.
- [x] **T1.3:** Inisialisasi project Next.js (App Router, TypeScript, Tailwind CSS) + install dependencies (`gsap`, `@gsap/react`, `lenis`, `@neondatabase/serverless`, `drizzle-orm`, `drizzle-kit`, `jose`, `bcryptjs`, `@phosphor-icons/react`).
- [x] **T1.4:** Buat skema Drizzle ORM (`src/db/schema.ts`) untuk 4 tabel (`users`, `packages`, `bookings`, `posts`) beserta *Partial Unique Index* `uniq_active_visit_date` (kunci 1 grup/hari) dan constraint `pax_count BETWEEN 10 AND 30`.
- [x] **T1.5:** Buat script *Database Seeder* (`src/db/seed.ts`) berisi akun Admin default, 6 Paket Layanan Budaya Polowijen (skema harga campuran `PER_PERSON` & `PER_GROUP`), serta data awal Berita Budaya, Event, dan Galeri Kegiatan.

---

## Milestone 2: Design System, Dual Theme (Dark/Light) & GSAP Core
- [x] **T2.1:** Konfigurasi CSS Variables untuk **Light Mode** (*Limestone Courtyard*) dan **Dark Mode** (*Wayang Night*) di `globals.css` beserta Theme Toggle component tanpa *flash of unstyled content*.
- [x] **T2.2:** Setup `src/lib/gsap.ts` dan `SmoothScroll.tsx` (integrasi `Lenis` + `GSAP ScrollTrigger` + `gsap.matchMedia()` + dukungan `prefers-reduced-motion`).
- [x] **T2.3:** Bangun Navbar mengambang (*glassmorphic header*) dengan navigasi seksi, tombol Cek Kode Booking, status Login/Member, dan tombol Dark/Light Mode.

---

## Milestone 3: Awwwards-Grade GSAP Landing Page (`/`)
- [x] **T3.1:** **Hero Section (`min-h-[100dvh]`):** Split-screen layout dengan GSAP *masked line text reveal*, *clip-path image curtain reveal*, dan indikator ketersediaan kunjungan hari ini.
- [x] **T3.2:** **Latar Belakang & Sejarah Budaya:** Pinned scroll storytelling yang menceritakan sejarah Kampung Budaya Polowijen (Situs Sumur Windu, Mbah Reni, dan Topeng Malangan).
- [x] **T3.3:** **Showcase 6 Paket Layanan Budaya (GSAP Horizontal Pan):** Pinned horizontal scroll di desktop (dan vertical stack di mobile via `gsap.matchMedia()`) yang menampilkan rincian 6 paket, harga (`Per Orang` vs `Per Grup`), fasilitas, dan CTA `Pesan Kunjungan`.
- [x] **T3.4:** **Seksi Berita Budaya, Agenda Event, & Galeri Kegiatan:** Tata letak editorial asimetris yang mengambil data dinamis dari tabel `posts` dengan filter kategori dan animasi reveal gambar.

---

## Milestone 4: Autentikasi Hybrid & Sistem Pemesanan 1 Grup/Hari
- [x] **T4.1:** Implementasi autentikasi JWT `httpOnly` cookie (`src/lib/auth.ts`) serta halaman `/auth` (Tab Masuk & Sign Up) + fitur auto-claim pesanan Guest berdasarkan email yang sama.
- [x] **T4.2:** Bangun halaman pemesanan `/book/[slug]` dengan:
  - Kalender ketersediaan *real-time* (tanggal yang sudah dibooking otomatis *disabled*).
  - Input jumlah peserta dengan validasi `10–30 orang`.
  - Kalkulator harga otomatis sesuai tipe paket (`PER_PERSON` = `harga × peserta`, `PER_GROUP` = `harga tetap`).
  - Dukungan penuh untuk **Guest Booking** maupun **Logged-in User**.
- [x] **T4.3:** Buat utilitas kompresi gambar di browser (`src/lib/image-compress.ts`) yang mengubah foto bukti transfer & gambar konten menjadi **WebP `< 80 KB`** via HTML5 Canvas.
- [x] **T4.4:** Bangun halaman Invoice & Status Booking `/booking/[code]` dan halaman pencarian kode booking + `/my-bookings`:
  - Upload bukti pembayaran WebP.
  - Indikator status (`PENDING_PAYMENT`, `WAITING_VERIFICATION`, `CONFIRMED`, `CANCELLED`).
  - Tombol pintas konfirmasi ke WhatsApp Admin.

---

## Milestone 5: Dashboard Admin & Fitur CRUD Lengkap (`/admin`)
- [x] **T5.1:** Proteksi route `/admin` khusus role `ADMIN`.
- [x] **T5.2:** **Manajemen & Verifikasi Booking:** Daftar pesanan masuk, pratinjau bukti bayar, tombol `Setujui (CONFIRMED)` / `Tolak & Buka Tanggal (CANCELLED)`.
- [x] **T5.3:** **CRUD Paket Layanan Budaya:** Tambah, ubah, aktif/nonaktifkan paket, ubah skema harga (`PER_PERSON` / `PER_GROUP`), nominal harga, kuota peserta, dan foto paket (WebP).
- [x] **T5.4:** **CRUD Berita Budaya, Event, & Galeri:** Tambah, ubah, hapus artikel berita, jadwal event, dan foto galeri kegiatan.

---

## Milestone 6: Verifikasi, Self-Check & Kesiapan Deploy ($0 Vercel + Neon)
- [x] **T6.1:** Buat 1 file *self-check assertion* (`scripts/verify-booking-rules.mjs`) untuk menguji logika kalkulasi harga campuran (`PER_PERSON` vs `PER_GROUP`) dan validasi batas kuota `10–30 orang`.
- [x] **T6.2:** Audit kualitas visual & aksesibilitas (kontras Dark/Light mode, responsivitas mobile `< 768px`, cleanup ScrollTrigger, dan Lighthouse/build check `next build`).
