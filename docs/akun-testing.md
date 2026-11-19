# Akun Testing

Data QA di database Neon. Semua akun memakai password **`polowijen123`**.

Seed ulang data testing (idempoten, aman dijalankan berulang):

```bash
npm run db:seed
node scripts/seed-test-accounts.mjs
```

`db:seed` hanya mengisi ulang paket, artikel, dan akun bawaan; skrip test accounts menambahkan visitor + booking di bawah.

## Akun

| Peran | Nama | Email | Password | Catatan |
| --- | --- | --- | --- | --- |
| ADMIN | Pengelola KBP (Admin) | `admin@polowijen.id` | `polowijen123` | Akses `/admin`, verifikasi pembayaran, CRUD paket & konten |
| VISITOR | Raka Pratama (Koordinator BEM) | `koordinator@kampus.ac.id` | `polowijen123` | Punya 2 booking: perlu verifikasi & sudah dikonfirmasi |
| VISITOR | Nadia Putri (Komunitas Budaya) | `nadia@budaya.id` | `polowijen123` | Booking baru, belum unggah bukti bayar |
| VISITOR | Dimas Anggara (Peneliti) | `dimas@riset.ac.id` | `polowijen123` | Booking grup sudah dikonfirmasi |
| VISITOR | Sari Wulandari (Penggiat Seni) | `sari@komunitas.id` | `polowijen123` | Booking dibatalkan |
| VISITOR | Bagus Setiawan (Guru SMA) | `bagus@sekolah.id` | `polowijen123` | Bukti bayar terkirim, menunggu verifikasi |

Tombol isi otomatis di `/auth` mengisi `admin@polowijen.id` (Admin) atau `koordinator@kampus.ac.id` (Visitor) dengan password yang sama.

### Navigasi admin (sidebar KBP Ops)

| Menu | URL | Isi |
| --- | --- | --- |
| Ringkasan | `/admin` | Stat kas, okupansi, kalender, antrean verifikasi, audit trail |
| Kelola Paket Budaya | `/admin/paket` | Katalog 6 paket, filter tarif/status, detail & editor paket |
| Verifikasi Bayar | `/admin/verifikasi` | Antrean transfer, pencarian kode/institusi, detail verifikasi |
| Jadwal & Kuota | `/admin/jadwal` | Kalender bulanan (`?bulan=YYYY-MM`), tabel rombongan, detail sesi |
| Pengaturan | `/admin/pengaturan` | Aturan 1 grup/hari, 10–30 pax, rekening, staf, audit |
| Konten Budaya | `/admin/konten` | CRUD berita, event, dan galeri |

## Booking

| Kode booking | Pemilik | Paket | Tipe harga | Tanggal kunjungan | Pax | Total | Status | Bukti bayar |
| --- | --- | --- | --- | --- | ---: | ---: | --- | --- |
| `KBP-20261203-001` | Raka | Paket Edukasi Topeng & Tari | PER_PERSON | 2026-12-03 | 15 | Rp675.000 | `WAITING_VERIFICATION` | Ada |
| `KBP-20261209-002` | Raka | Paket Hasta Karya Kriya | PER_PERSON | 2026-12-09 | 12 | Rp780.000 | `CONFIRMED` | Ada |
| `KBP-20261204-003` | Nadia | Paket Sobo Pawon | PER_PERSON | 2026-12-04 | 20 | Rp1.100.000 | `PENDING_PAYMENT` | Belum |
| `KBP-20261205-004` | Dimas | Paket Sambung Kampung | PER_GROUP | 2026-12-05 | 25 | Rp750.000 | `CONFIRMED` | Ada |
| `KBP-20261206-005` | Sari | Paket Medoyoh Sarasehan | PER_GROUP | 2026-12-06 | 10 | Rp850.000 | `CANCELLED` | Belum |
| `KBP-20261207-006` | Bagus | Paket Selamatan / Metri | PER_GROUP | 2026-12-07 | 30 | Rp1.250.000 | `WAITING_VERIFICATION` | Ada |
| `KBP-20261208-007` | Tamu tanpa akun | Paket Sobo Pawon | PER_PERSON | 2026-12-08 | 10 | Rp550.000 | `PENDING_PAYMENT` | Belum |

Buka e-ticket/invoice via `/booking/<kode>`, misalnya `/booking/KBP-20261203-001`.
Booking tamu `KBP-20261208-007` dipakai untuk uji **Lacak Booking** di drawer tanpa login.

Ada satu artefak E2E lama: `KBP-20270919-I5D` (guest, `CANCELLED`, 2027-09-19) dari `scripts/verify-e2e.mjs`.

## Skenario uji

1. **Admin** — login, `/admin` → cek ringkasan & kalender. Buka `/admin/verifikasi/KBP-20261203-001`, setujui menjadi `CONFIRMED`; buka `/admin/verifikasi/KBP-20261207-006`, tolak/ubah status. Cek `/admin/paket/paket-edukasi` (simpan paket), `/admin/jadwal?bulan=2026-12` (detail sesi), `/admin/pengaturan`, dan `/admin/konten` (CRUD).
2. **Visitor** — login sebagai Raka, `/my-bookings` harus menampilkan 2 booking dengan badge status berbeda.
3. **Belum bayar** — login sebagai Nadia, buka `/booking/KBP-20261204-003`, unggah bukti WebP; status berubah menjadi `WAITING_VERIFICATION`.
4. **Dibatalkan** — login sebagai Sari, pastikan `KBP-20261206-005` tampil sebagai `CANCELLED` dan tidak memblokir tanggal 2026-12-06.
5. **Guest** — di beranda buka Menu → Lacak Booking, masukkan `KBP-20261208-007`.
6. **Kuota harian** — coba booking tanggal 2026-12-03 sampai 2026-12-08; tanggal dengan booking aktif harus tidak tersedia. Tanggal 2026-12-06 bebas karena statusnya `CANCELLED`.

## Catatan

- Status: `PENDING_PAYMENT` → `WAITING_VERIFICATION` → `CONFIRMED`; `CANCELLED` terminal.
- Unik: hanya **1 grup aktif per tanggal kunjungan**. Status `CANCELLED` tidak menghitung kuota.
- Bukti bayar disimpan sebagai data URI WebP (< 80 KB) di kolom `payment_proof_webp`.
- Password di atas untuk testing lokal/staging. Ganti atau hapus akun ini sebelum produksi terbuka.
