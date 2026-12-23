# Verifikasi bukti pembayaran

## Penerapan

1. Jalankan `npm run db:migrate:payments` pada basis data yang dipakai aplikasi sebelum menerbitkan kode baru. Migrasi menambah catatan bukti, identitas QRIS, dan fungsi konfirmasi dana. Perintah aman dijalankan ulang.
2. Pastikan `public/ocr/eng.traineddata.gz` dan `public/ocr/ind.traineddata.gz` ikut dalam deployment Vercel. `next.config.ts` menyertakannya bersama worker dan WASM Tesseract.
3. Di Pengaturan Admin, cocokkan gambar QRIS, nama merchant, dan NMID dengan QRIS resmi yang sedang digunakan.

## Alur operasional

- OCR lokal membaca foto sebelum reservasi web dibuat. Regex hanya mengekstrak nilai dari teks OCR. Foto tidak dikirim ke layanan OCR luar.
- Bukti QRIS tanpa nama merchant atau NMID yang jelas, serta transaksi gagal, meminta unggah ulang. Pembacaan yang ambigu masuk antrean admin. NMID yang jelas berbeda diberi tanda `tidak cocok`.
- Nominal OCR hanya petunjuk. Admin memeriksa mutasi rekening dan mengisi nominal dana yang benar-benar masuk untuk setiap bukti. Tombol **Tolak Bukti** mengesahkan nominal nol.
- Dana sebagian menahan tanggal 24 jam sejak admin pertama kali mengesahkannya. Setelah habis, tanggal tersedia lagi. Pelunasan berikutnya hanya dapat dikonfirmasi jika tanggal masih kosong; penahanan baru tidak dimulai.
- Permintaan pengembalian dana dibuat oleh pelanggan yang masuk dengan email koordinator. Admin menghubungi pelanggan lewat WhatsApp, memastikan dana masuk, memproses pengembalian secara manual, lalu mencatat nominal dan referensi penyelesaiannya.

## Pemeriksaan

- `npm run test:payments`: aturan QRIS/transfer, format gambar, berkas rusak, dan OCR lokal pada gambar contoh.
- `npm run test:payments-db`: transaksi sementara yang di-rollback untuk pembayaran sebagian, kedaluwarsa, persaingan tanggal, bukti ganda, dan pelunasan.
- `npm run build`: kompilasi produksi dan trace aset Vercel.

Belum ada contoh bukti QRIS nyata yang menunjukkan NMID dari aplikasi pembayaran pelanggan. Uji dengan contoh nyata sebelum mengandalkan tingkat kecocokan OCR untuk memutuskan bahwa bukti sah; admin tetap menjadi verifikator dana.
