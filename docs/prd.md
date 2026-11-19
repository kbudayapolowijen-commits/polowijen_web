# Product Requirements Document (PRD)
**Project:** Web Profile & Sistem Pemesanan Kunjungan — Kampung Budaya Polowijen (KBP)
**Deployment Target:** $0 Cost Stack (Vercel Hobby + Neon Serverless Postgres Free Tier)
**Aesthetic & Experience:** Awwwards-Grade Interactive Cultural Showcase (GSAP + Lenis, Dark & Light Theme)

---

## 1. Latar Belakang & Masalah Utama
Kampung Budaya Polowijen (KBP) di Malang merupakan destinasi wisata edukasi dan pelestarian budaya (Topeng Malangan, Situs Sumur Windu, Makam Ki Tjondro Suwono / Mbah Reni).
- **Masalah Saat Ini:** Pemesanan kunjungan masih dilakukan secara manual lewat WhatsApp.
- **Karakteristik Pengunjung:** Mayoritas datang secara rombongan/grup (mahasiswa, siswa sekolah, peneliti) untuk tujuan edukasi.
- **Kapasitas Lapangan:** Berdasarkan riset operasional di lokasi, KBP idealnya melayani **1 grup per hari dengan kapasitas 10–30 orang**.
- **Solusi:** Web Landing Page berstandar visual Awwwards yang memuat profil budaya, berita, event, galeri, serta sistem reservasi paket budaya dengan kunci kuota otomatis **1 grup/hari (10–30 peserta)** menggunakan metode **Hybrid Booking (Guest Booking + Kode Booking Unik maupun Sign Up / Login Akun)**.

---

## 2. Target Pengguna & Peran (Roles)
1. **Guest Visitor (Koordinator Rombongan Tanpa Akun):**
   - Menjelajahi profil budaya, berita, event, galeri, dan katalog 6 paket layanan.
   - Memesan jadwal kunjungan langsung dan mendapatkan **Kode Booking (`KBP-YYYYMMDD-XXX`)**.
   - Mengecek status pesanan dan mengunggah bukti pembayaran menggunakan Kode Booking.
2. **Registered Visitor (Member Login):**
   - Seluruh akses Guest Visitor + autofill data koordinator saat memesan.
   - Riwayat pemesanan tersimpan di halaman `/my-bookings` (termasuk klaim otomatis pesanan Guest sebelumnya yang memakai email yang sama).
3. **Admin Pengelola (`ADMIN`):**
   - Mengelola jadwal dan memverifikasi bukti pembayaran (`CONFIRMED` / `CANCELLED`).
   - **CRUD Paket Layanan Budaya** (nama, deskripsi, fasilitas, tipe harga `PER_PERSON` / `PER_GROUP`, nominal harga, kuota min/max, foto).
   - **CRUD Konten Budaya** (Berita Budaya, Agenda Event, dan Galeri Kegiatan).

---

## 3. Katalog 6 Paket Layanan Budaya (Skema Harga Campuran)
Sistem mendukung dua rumus perhitungan otomatis di server (`PER_PERSON` = `harga × jumlah_peserta`, `PER_GROUP` = `harga_tetap_grup`):

| No | Nama Paket | Skema Default | Deskripsi Singkat |
|---|---|---|---|
| 1 | **Paket Edukasi** | `PER_PERSON` | Workshop sejarah Topeng Malangan, tari tradisional, dan filosofi budaya Polowijen untuk pelajar/mahasiswa. |
| 2 | **Paket Sobo Pawon** | `PER_PERSON` | Pengalaman kuliner tradisional khas Polowijen dan jamuan dapur warga lokal. |
| 3 | **Paket Sambung Kampung** | `PER_GROUP` | Jelajah situs bersejarah (Sumur Windu & makam Mbah Reni) bersama pemandu budaya lokal. |
| 4 | **Paket Medoyoh** | `PER_GROUP` | Sesi ramah tamah, sarasehan budaya, dan diskusi riset bersama sesepuh/penggerak kampung. |
| 5 | **Paket Selamatan / Metri** | `PER_GROUP` | Partisipasi dan edukasi ritual adat bersih desa, tumpengan, serta doa tradisi Jawa. |
| 6 | **Paket Hasta Karya** | `PER_PERSON` | Praktik membatik, mewarnai Topeng Malangan, atau kerajinan tangan yang dibawa pulang peserta. |

*(Catatan: Admin dapat mengubah skema harga dan nominal sewaktu-waktu lewat Dashboard CRUD).*

---

## 4. Alur Pengguna (User Flow)

```text
[Landing Page /] (Publik — Tanpa Paksa Login)
 ├── Eksplorasi Latar Belakang, Berita Budaya, Event, & Galeri Kegiatan
 ├── Opsional: [Sign Up / Masuk (/auth)]
 └── Pilih Paket Layanan Budaya (/book/[slug])
        │
        ▼
[Form & Kalender Ketersediaan]
 ├── Pilih Tanggal Kunjungan (Tanggal yang sudah dibooking grup lain otomatis terkunci)
 ├── Input Jumlah Peserta (Validasi ketat: minimal 10, maksimal 30 orang)
 ├── Kalkulasi Total Biaya Otomatis (Per Orang vs Per Grup)
 └── Submit Pesanan -> Terbit Kode Booking (KBP-YYYYMMDD-XXX)
        │
        ▼
[Halaman Invoice & Pembayaran (/booking/[code])]
 ├── Kompresi & Upload Bukti Bayar (Client-side WebP < 80 KB)
 ├── Status berubah: PENDING_PAYMENT -> WAITING_VERIFICATION
 └── Tombol Pintas: "Konfirmasi Cepat via WhatsApp Admin"
        │
        ▼
[Dashboard Admin (/admin)]
 └── Verifikasi Bukti Bayar -> Status: CONFIRMED (Jadwal resmi terkunci & E-Ticket aktif)
```

---

## 5. Spesifikasi Teknis & Arsitektur $0

- **Frontend & Backend:** Next.js (App Router, TypeScript, Server Actions / Route Handlers).
- **Animasi & Interaksi:** GSAP (`gsap`, `@gsap/react`, `ScrollTrigger`) + Lenis Smooth Scroll.
- **Database:** Neon Serverless Postgres (`@neondatabase/serverless` + Drizzle ORM).
- **Autentikasi:** Stateless JWT `httpOnly` cookie (`jose` + `bcryptjs`) — $0 tanpa batas MAU.
- **Penyimpanan Gambar $0 (Tanpa S3/Cloudinary):**
  - Bukti pembayaran dan foto konten dikompresi di browser menggunakan HTML5 Canvas menjadi format **WebP (`< 80 KB`)** dan disimpan di kolom teks database.
  - Kapasitas: 365 grup/tahun × 80 KB = ~29 MB/tahun (Free tier Neon 500 MB cukup untuk >15 tahun operasional).
  - `ponytail:` migrasi ke Cloudflare R2 / Vercel Blob hanya jika ukuran DB melampaui 400 MB.

---

## 6. Skema Database & Aturan Bisnis Ketat (Database Constraints)

1. **Aturan 1 Grup / Hari (Anti Double-Booking):**
   ```sql
   CREATE UNIQUE INDEX uniq_active_visit_date
   ON bookings (visit_date)
   WHERE status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'CONFIRMED');
   ```
   Jika admin menolak/membatalkan pesanan (`CANCELLED`), tanggal tersebut otomatis terbuka kembali untuk grup lain.
2. **Aturan Kuota Rombongan (10–30 Orang):**
   ```sql
   CHECK (pax_count BETWEEN 10 AND 30)
   ```
3. **4 Tabel Inti:**
   - `users`: `id`, `name`, `email`, `phone`, `password_hash`, `role` (`VISITOR` | `ADMIN`), `created_at`
   - `packages`: `id`, `slug`, `name`, `description`, `facilities`, `price_type` (`PER_PERSON` | `PER_GROUP`), `price`, `min_pax`, `max_pax`, `image_webp`, `is_active`
   - `bookings`: `id`, `booking_code`, `user_id`, `package_id`, `visit_date`, `institution_name`, `coordinator_name`, `coordinator_email`, `whatsapp_number`, `pax_count`, `total_price`, `payment_proof_webp`, `status`, `created_at`
   - `posts`: `id`, `category` (`NEWS` | `EVENT` | `GALLERY`), `title`, `slug`, `content`, `event_date`, `image_webp`, `is_published`, `created_at`
