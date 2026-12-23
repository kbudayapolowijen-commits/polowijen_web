import Link from "next/link";

export const metadata = {
  title: "Kredit Foto — Kampung Budaya Polowijen",
};

// CC BY / CC BY-SA require attribution; CC0 does not, but is credited anyway.
const CREDITS = [
  { file: "hero.webp", work: "Sanggar Seni Asmorobangun Malang", author: "Putnab", license: "CC BY-SA 4.0" },
  { file: "paket-edukasi.webp", work: "WikiSeKal — Visitasi Sanggar Seni Topeng Malang Asmorobangun", author: "Qaniadr", license: "CC BY-SA 4.0" },
  { file: "sobo-pawon.webp", work: "Gula aren menambah kemanisnya cenil dan lupis", author: "Malikpb", license: "CC BY-SA 4.0" },
  { file: "sambung-kampung.webp", work: "Monumen Topeng Sanggar Asmorobangun", author: "Pommegrains", license: "CC BY 4.0" },
  { file: "medoyoh.webp", work: "Seniman Topeng Malangan Pak Handoyo", author: "Ayu Aulia Adista", license: "CC0" },
  { file: "selamatan-metri.webp", work: "Selamatan Ngunduh Patirtan", author: "Ivuvisual", license: "CC BY-SA 4.0" },
  { file: "hasta-karya.webp", work: "Perlengkapan Melukis Gantungan Topeng Malang", author: "Smellsmint", license: "CC BY 4.0" },
  { file: "arsip-topeng.webp", work: "Topeng Malangan", author: "Hikam Irhamy", license: "CC BY-SA 4.0" },
  { file: "arsip-tari.webp", work: "Menari Topeng Malang", author: "Muhammad Iqbal", license: "CC BY-SA 4.0" },
  { file: "arsip-galeri.webp", work: "Tari Topeng Malangan 2", author: "Ivuvisual", license: "CC BY-SA 4.0" },
  { file: "arsip-wayang.webp", work: "Wayang Topeng Malangan", author: "Ivuvisual", license: "CC BY-SA 4.0" },
  { file: "pendopo-topeng.webp", work: "Hall of Topeng Malang", author: "Albert Santoso", license: "CC BY-SA 4.0" },
];

export default function KreditPage() {
  return (
    <main className="min-h-dvh bg-[var(--ground)] pt-32 pb-24">
      <div className="kbp-container">
        <span className="suptitle text-[var(--accent)]">Atribusi</span>
        <h1 className="text-section-fluid mt-3">Kredit Foto</h1>
        <p className="mt-4 max-w-[52ch] text-sm leading-relaxed text-[var(--muted)]">
          Foto dokumentasi pada situs ini berasal dari Wikimedia Commons. Karya berlisensi
          CC BY / CC BY-SA digunakan dengan atribusi di bawah; lisensi lengkap tersedia pada
          halaman sumber masing-masing.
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
              <span className="md:col-span-6">{c.work}</span>
              <span className="text-[var(--muted)] md:col-span-2">{c.author}</span>
              <span className="chip justify-self-start md:col-span-1">{c.license}</span>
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
