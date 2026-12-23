import Link from "next/link";

export const metadata = {
  title: "Kredit Foto - Kampung Budaya Polowijen",
};

const CREDITS = [
  { file: "pendopo-topeng.webp", work: "Pementasan Tari Topeng Malangan (Peringatan Hari Tari Sedunia)", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "kbp-pendopo-bambu.webp", work: "Fasad Rumah Bambu dan Koleksi Topeng Malangan Polowijen", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "sambung-kampung.webp", work: "Kunjungan Tamu dan Workshop Sajian Pawon di Pendopo", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "sobo-pawon.webp", work: "Sajian Nasi Berkat dan Jajanan Tradisional Pawon", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "medoyoh.webp", work: "Suasana Medayoh dan Ramah Tamah di Gazebo Bambu", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "selamatan-metri.webp", work: "Ritual Jamasan dan Selamatan Topeng Malangan", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "hasta-karya.webp", work: "Lokakarya Melukis Topeng Malangan", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "paket-edukasi.webp", work: "Lorong Permukiman Bambu dan Gazebo Kampung Budaya Polowijen", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "arsip-topeng.webp", work: "Koleksi Karakter Topeng Malangan Polowijen", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "arsip-tari.webp", work: "Kriya Mencanting Batik Motif Polowijen", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "arsip-galeri.webp", work: "Peresmian Kampung Budaya Polowijen Bersama Penari Topeng", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "arsip-wayang.webp", work: "Pagelaran Tari Topeng Malangan Panggung Malam", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "kbp-mocopat.webp", work: "Sinau Tembang Mocopat Jawa di Pelataran Bambu", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "kbp-kriya-pahat.webp", work: "Bakal Ukiran Topeng Kayu Sengon Sanggar Pahat", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "kbp-sarasehan-gazebo.webp", work: "Liputan dan Sarasehan Budaya di Gazebo Bambu", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "kbp-kunjungan-kampus.webp", work: "Outing Class Rombongan Mahasiswa di Polowijen", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "kbp-gladhi-tari.webp", work: "Gladhi Tari Topeng Malangan Penari Kampung", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "kbp-pasar-jajanan.webp", work: "Pasar Minggu Legi Jajanan Tradisional Warga", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "kbp-galeri-bambu.webp", work: "Dinding Anyaman Bambu Galeri Dokumentasi KBP", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "kbp-dolanan-tradisi.webp", work: "Permainan Tradisional Anak dan Pengunjung", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "kbp-musik-kothekan.webp", work: "Latihan Musik Tradisional Kothekan KBP", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
  { file: "kbp-wayang-topeng.webp", work: "Pementasan Gebyak Wayang Topeng Polowijen", author: "Arsip Booklet KBP", license: "Dokumentasi Resmi" },
];

export default function KreditPage() {
  return (
    <main className="min-h-dvh bg-[var(--ground)] pt-32 pb-24">
      <div className="kbp-container">
        <span className="suptitle text-[var(--accent)]">Atribusi</span>
        <h1 className="text-section-fluid mt-3">Kredit Foto</h1>
        <p className="mt-4 max-w-[56ch] text-sm leading-relaxed text-[var(--muted)]">
          Seluruh foto dokumentasi pada situs ini bersumber langsung dari arsip resmi Booklet
          Kampung Budaya Polowijen dan telah dioptimasi ke format WebP resolusi tinggi.
        </p>

        <ul className="mt-10 divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {CREDITS.map((c) => (
            <li
              key={c.file}
              className="grid gap-1 py-4 text-sm md:grid-cols-12 md:items-baseline md:gap-6"
            >
              <span className="font-mono-tech text-[0.6875rem] text-[var(--muted)] md:col-span-3">
                {c.file}
              </span>
              <span className="md:col-span-5">{c.work}</span>
              <span className="text-[var(--muted)] md:col-span-2">{c.author}</span>
              <span className="chip justify-self-start md:col-span-2">{c.license}</span>
            </li>
          ))}
        </ul>

        <Link href="/" className="btn-pill mt-10 inline-flex">
          <span>Kembali ke Beranda</span>
        </Link>
      </div>
    </main>
  );
}
