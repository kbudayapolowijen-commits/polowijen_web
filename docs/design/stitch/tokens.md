# Token rancangan Stitch — KBP Admin

Sumber: 8 layar pada proyek Stitch `5173835347963048259` (artefak mentah di folder ini) + `style.md`.
Terapan: **khusus area `/admin`**. Halaman publik tetap memakai sistem Tengile MalaMala (terang).

## Warna ("Wayang Night")

| Peran | Hex |
| --- | --- |
| ground | `#0B0C0E` |
| surface / background | `#121315` |
| surface container (low) | `#1b1c1e` |
| surface container | `#1f2022` |
| surface container high | `#292a2c` |
| surface brightest | `#38393b` |
| ink / on-surface | `#F2EFE9` / `#e3e2e5` |
| muted | `#9CA0AB` |
| on-surface variant | `#a88a84` |
| line | `rgba(242,239,233,0.12)` |
| accent vermilion | `#E0533C` (hover `#C83E2B`) |
| jade | `#348F73` (gelap `#1F5E4B`) |
| secondary | `#7fd7b7` |
| tertiary | `#6cd5ec` |
| error | `#ffb4ab` / container `#93000a` |

Grid status: hijau jade = aktif/lunas, vermilion = aksi/perhatian, biru = netral, merah muda = ditolak.

## Tipografi

- Display: **Syne** 600/700/800, tracking `-0.02em` sampai `-0.035em`.
- Body: **Plus Jakarta Sans** 400/500/600/700, line-height 1.5–1.55.
- Label/kode: **JetBrains Mono** 500/600/700, uppercase, tracking `0.12em`–`0.16em`.

Skala: display-xl 5.25rem, display-lg 3.5rem, display-md 1.75rem, display-sm 1.25rem,
body-lg 1.125rem, body-md 1rem, body-sm 0.875rem, label-sm 0.75rem.

## Bentuk & ruang

Radius `2px` (default), `4px` (lg), `8px` (xl), `12px` (pill). Spacing 4/8/16/24/40px.
Gutter desktop 24px, mobile 16px. Sidebar fixed 288px (`w-72`). Topbar 64px.

## Komponen khas

- Sidebar: logo petak vermilion + “KBP Ops / Polowijen Admin” + badge `v2.4`; status strip
  “Sistem Aktif — PAHAT/TIRTA”; 5 menu dengan ikon material; badge “3 Baru” pada Verifikasi.
- Topbar: lokasi “Sumur Windu, Polowijen”, search, notifikasi, kartu pengguna.
- Kartu stat: angka display besar Satoshi/Syne,label mono uppercase, ikon kanan, delta persen.
- Kalender kuota: 7 kolom, legenda Terkunci / Menunggu DP / Luang, sel “Hari Ini” dioutline.
- Badge status: pill radius 12px dengan latar translusen dan teks warna status.
- Tabel: header label mono 10px uppercase, baris 56px, hover surface-container.
- Panel pengaturan: nomor bab (`BAB 01 / DAYA DUKUNG`), tombolprotect “Dilindungi Protokol Tetua”.

## Yang tidak disalin

Nama staf, nomor rekening BCA, tanggal Juni 2025, angka kas, NPSN, dan audit hash dari screenshot
adalah konten contoh. Implementasi memakai data booking/paket nyata dari Neon dan aturan
`src/lib/booking-rules.ts` (1 grup/hari, 10–30 pax).
