/** Editorial copy shared by the landing index and its dedicated pages. */

export const FOOTER_NAV = [
  { label: "Sejarah & Silsilah", href: "/sejarah" },
  { label: "Paket Layanan", href: "/paket" },
  { label: "Cerita & Maestro", href: "/stories" },
  { label: "Pelestarian Budaya", href: "/pelestarian" },
  { label: "Galeri Arsip", href: "/galeri" },
  { label: "SOP Kunjungan", href: "/sop" },
] as const;

export interface SopStepItem {
  number: string;
  text: string;
  detail: string;
}

export interface SopCategory {
  id: "tugas-belajar" | "penelitian";
  title: string;
  shortTitle: string;
  subtitle: string;
  audience: string;
  posterImage: string;
  posterAlt: string;
  recommendedPackage: {
    label: string;
    href: string;
    bookHref: string;
  };
  steps: readonly SopStepItem[];
}

export const SOP_DATA = {
  eyebrow: "Standar Operasional Prosedur",
  title: "Panduan Izin Tugas Belajar & Penelitian",
  lead: "Ketentuan resmi Kampung Budaya Polowijen bagi pelajar, pembuat dokumentasi, serta peneliti akademik agar kegiatan berjalan tertib bersama warga.",
  contact: {
    name: "Ki Demang",
    phoneDisplay: "0815-5181-303",
    whatsappNumber: "628155181303",
    address: "Jl. Cakalang RT 3 RW 2, Polowijen, Blimbing, Kota Malang",
    socialLabel: "Kampung Budaya Polowijen",
    socialChannels: ["YouTube", "Facebook", "Instagram", "TikTok"] as const,
  },
  categories: [
    {
      id: "tugas-belajar",
      title: "Menyusun Tugas Belajar & Dokumentasi",
      shortTitle: "Tugas Belajar & Dokumentasi",
      subtitle: "Untuk pembuatan tugas video, liputan kampus, dan dokumentasi visual kegiatan budaya.",
      audience: "Pelajar, mahasiswa, komunitas media, dan tim dokumentasi",
      posterImage: "/images/sop-tugas-belajar.webp",
      posterAlt: "Poster SOP Menyusun Tugas Belajar dan Dokumentasi Kampung Budaya Polowijen",
      recommendedPackage: {
        label: "Paket Medayoh / Sobo Pawon",
        href: "/paket/paket-sobo-pawon",
        bookHref: "/book/paket-sobo-pawon",
      },
      steps: [
        {
          number: "01",
          text: "Meminta izin ke pengelola Kampung Budaya Polowijen (KBP).",
          detail: "Hubungi narahubung resmi sebelum jadwal pengambilan gambar agar pengelola dapat menyiapkan pendampingan.",
        },
        {
          number: "02",
          text: "Mengambil paket Medayoh atau Sobo Pawon.",
          detail: "Kegiatan dokumentasi dan tugas belajar diintegrasikan dengan salah satu paket kunjungan aktif kampung.",
        },
        {
          number: "03",
          text: "Diperkenankan memanfaatkan properti KBP.",
          detail: "Properti sanggar, topeng, dan sudut pelataran dapat digunakan dengan menjaga kondisi dan keutuhannya.",
        },
        {
          number: "04",
          text: "Diperkenankan melibatkan warga sebagai figur.",
          detail: "Warga dan penggiat seni kampung dapat dilibatkan dalam pengambilan gambar atas koordinasi pengelola.",
        },
        {
          number: "05",
          text: "Disarankan pengambilan gambar saat ada kegiatan.",
          detail: "Dokumentasi lebih optimal dilakukan bertepatan dengan aktivitas sanggar, membatik, atau pementasan warga.",
        },
        {
          number: "06",
          text: "Memberikan atau membagikan file/tautan video jadi.",
          detail: "Hasil dokumentasi final diserahkan ke pengelola sebagai bagian dari arsip hidup kampung.",
        },
        {
          number: "07",
          text: "Menjadi follower media sosial KBP.",
          detail: "Ikuti kanal resmi Kampung Budaya Polowijen di YouTube, Facebook, Instagram, dan TikTok.",
        },
        {
          number: "08",
          text: "Jika video diunggah, disarankan untuk diteruskan di media sosial KBP.",
          detail: "Tandai atau bagikan ulang publikasi karya Anda ke akun resmi KBP agar ikut mengarsipkan tradisi warga.",
        },
      ],
    },
    {
      id: "penelitian",
      title: "Penelitian, Skripsi, Tesis & Lainnya",
      shortTitle: "Penelitian / Skripsi / Tesis",
      subtitle: "Untuk riset akademik, observasi lapangan, pengumpulan data skripsi, tesis, hingga studi institusi.",
      audience: "Mahasiswa tugas akhir, dosen peneliti, dan lembaga kajian",
      posterImage: "/images/sop-penelitian.webp",
      posterAlt: "Poster SOP Penelitian, Skripsi, Tesis dan Lainnya Kampung Budaya Polowijen",
      recommendedPackage: {
        label: "Paket Riset Budaya",
        href: "/paket/paket-riset-budaya",
        bookHref: "/book/paket-riset-budaya",
      },
      steps: [
        {
          number: "01",
          text: "Membawa surat izin dari sekolah, kampus, atau institusi.",
          detail: "Sertakan surat pengantar resmi dari lembaga pendidikan atau instansi asal peneliti.",
        },
        {
          number: "02",
          text: "Menyerahkan proposal ke pengurus KBP.",
          detail: "Lampirkan ringkasan proposal dan daftar kebutuhan wawancara atau observasi sebelum turun ke lapangan.",
        },
        {
          number: "03",
          text: "Mengajukan izin penelitian ke Camat Blimbing.",
          detail: "Lengkapi prosedur izin wilayah tingkat Kecamatan Blimbing, Kota Malang sesuai ketentuan riset lapangan.",
        },
        {
          number: "04",
          text: "Menjadi follower media sosial KBP.",
          detail: "Ikuti kanal resmi Kampung Budaya Polowijen di YouTube, Facebook, Instagram, dan TikTok.",
        },
        {
          number: "05",
          text: "Bersedia memberikan kontribusi pada KBP.",
          detail: "Kontribusi disesuaikan dengan paket layanan riset atau kesepakatan dukungan pelestarian kampung.",
        },
        {
          number: "06",
          text: "Bersedia terlibat dalam kegiatan rutin atau kunjungan di KBP.",
          detail: "Peneliti berpartisipasi aktif mengikuti ritme kegiatan kampung selama masa observasi.",
        },
        {
          number: "07",
          text: "Bersedia turut menjaga kebersihan dan ketertiban KBP.",
          detail: "Patuhi tata krama lingkungan permukiman warga, area sumur, pendopo, dan sanggar.",
        },
        {
          number: "08",
          text: "Bersedia mengumpulkan salinan karya penelitian ke KBP.",
          detail: "Serahkan salinan laporan, skripsi, tesis, atau publikasi akhir ke perpustakaan arsip KBP.",
        },
      ],
    },
  ] as readonly SopCategory[],
} as const;

export const PAGE_COPY = {
  sejarah: {
    eyebrow: "Sejarah & Silsilah",
    title: "Akar yang masih bernapas",
    lead: "Polowijen menyimpan memori yang tidak hanya disimpan, tetapi masih dipakai: air, kayu, tari, dan cerita yang diwariskan dari generasi ke generasi.",
    image: "/images/arsip-topeng.webp",
    blocks: [
      {
        heading: "Sumur Windu",
        body: "Mata air kuno di Polowijen yang dalam tradisi lisan disebut sebagai petirtaan masa Tumapel. Airnya tidak pernah surut dan menjadi titik nol ekologi sekaligus riset kampung.",
      },
      {
        heading: "Ki Tjondro Suwono, Mbah Reni",
        body: "Maestro pahat dan tari Topeng Malangan. Langgam Polowijen lahir dari tatah kayu sengon untuk karakter Panji Asmorobangun, Sekartaji, dan Klana Sewandana.",
      },
      {
        heading: "Warisan yang dipakai",
        body: "Topeng tidak berhenti di lemari pajangan. Ia dipahat, dipakai, diajarkan, dan dibawa kembali ke pelataran kampung oleh generasi berikutnya.",
      },
    ],
  },
  stories: {
    eyebrow: "Cerita & Maestro",
    title: "Cerita dari dalam kampung",
    lead: "Catatan, agenda, dan suara dari sanggar serta dapur warga. Semua berangkat dari pengalaman yang terjadi di Polowijen.",
    image: "/images/arsip-galeri.webp",
    blocks: [],
  },
  pelestarian: {
    eyebrow: "Pelestarian Budaya",
    title: "Yang kami rawat, kami ajarkan",
    lead: "Pelestarian di Polowijen bekerja lewat tangan: memahat, menari, memasak, dan bercerita bersama rombongan yang datang.",
    image: "/images/arsip-tari.webp",
    blocks: [
      {
        heading: "Sanggar pahat",
        body: "Kayu sengon dipahat menjadi Topeng Malangan. Pengunjung mengikuti proses dari sketsa, tatah, hingga pewarnaan.",
      },
      {
        heading: "Dapur warga",
        body: "Resep dan jamu diturunkan di pawon tradisional. Makan bersama menjadi bagian dari pertemuan, bukan sekadar hidangan.",
      },
      {
        heading: "Meja panjang",
        body: "Rombongan dan warga duduk dalam satu meja. Dari percakapan itulah cerita kampung terus diperbaharui.",
      },
    ],
  },
  galeri: {
    eyebrow: "Galeri Arsip",
    title: "Jejak visual Polowijen",
    lead: "Arsip foto kampung: topeng, panggung, pelataran, dan dokumentasi kegiatan yang sudah dibagikan publik.",
    image: "/images/arsip-wayang.webp",
    blocks: [],
  },
  reservasi: {
    eyebrow: "Reservasi Rombongan",
    title: "Satu hari untuk kampung",
    lead: "Kunjungan dijalankan untuk satu rombongan setiap hari mulai pukul 10.00 WIB. Pilih paket dan jadwal, bayar penuh 100% tanpa DP, unggah bukti, lalu konfirmasi admin via WhatsApp.",
    image: "/images/hero.webp",
    blocks: [
      {
        heading: "01 · Paket, jadwal & rombongan",
        body: "Pilih salah satu dari lima paket budaya, tentukan tanggal tersedia dan jam kedatangan operasional mulai pukul 10.00 WIB, serta isi data rombongan.",
      },
      {
        heading: "02 · Bayar penuh & unggah bukti",
        body: "Pilih metode pembayaran (Transfer Bank atau QRIS) sebesar 100% tanpa DP, lalu unggah foto bukti transaksi secara langsung.",
      },
      {
        heading: "03 · Validasi & konfirmasi WA",
        body: "Pesanan langsung masuk antrean Menunggu Validasi. Gunakan tombol Konfirmasi Admin via WhatsApp untuk mempercepat pengesahan jadwal.",
      },
    ],
  },
} as const;

export const BOOKING_STEP = {
  label: "Mulai reservasi",
  href: "/book/paket-sambang-kampung",
};

export const LANDING_COPY = {
  hero: {
    lines: ["Warisi Tradisi", "Lestarikan Budaya"] as const,
    description:
      "Ruang hidup Topeng Malangan, mata air Sumur Windu, dan sanggar warga di jantung Polowijen, Malang.",
    ctaLabel: "Jelajahi Paket",
    ctaHref: "/paket",
    image: "/images/pendopo-topeng.webp",
    imageAlt: "Pementasan tari tradisi Topeng Malangan oleh penari Kampung Budaya Polowijen",
  },
  narrative: {
    eyebrow: "Akar yang Hidup",
    lead: "Di tepian sejarah Tumapel di Kota Malang, Kampung Budaya Polowijen merawat lima wujud tradisi yang masih bernapas setiap hari—dari tatahan kayu sengon menjadi topeng, petirtaan Sumur Windu, hingga pawon warga yang hangat.",
    sideNote:
      "Kami menjaga keseimbangan antara pelestarian adat dan perjumpaan warga. Setiap kunjungan dibuka terbatas satu rombongan per hari agar pengalaman belajar bersama maestro dan masyarakat tetap utuh.",
    rightPhoto: {
      src: "/images/arsip-topeng.webp",
      alt: "Koleksi Topeng Malangan khas Kampung Budaya Polowijen",
    },
    leftPhoto: {
      src: "/images/arsip-tari.webp",
      alt: "Perajin mencanting batik motif tradisional di Kampung Budaya Polowijen",
    },
  },
  statement: {
    eyebrow: "Pengalaman Budaya",
    body: "Setiap paket kunjungan dirancang untuk membuka pintu sanggar, dapur, dan panggung rakyat dari dekat. Dari memahat topeng kayu sengon, mencanting batik motif Polowijen, memasak bersama di pawon, hingga menyimak petuah sesepuh di pendopo—semuanya dijalankan oleh warga yang mewarisi langsung tradisinya.",
  },
  packages: {
    eyebrow: "Paket Kunjungan",
    intro:
      "Lima pilihan program kunjungan edukasi, riset budaya, kriya, hingga ritual selamatan yang disiapkan eksklusif untuk satu rombongan setiap hari.",
  },
  quote: {
    text: "“Langgam Polowijen tidak pernah berhenti sebagai pajangan museum; ia bernapas lewat pahatan kayu sengon, gerak tari topeng, dan suara warga yang terus mengajarkannya.”",
    author: "Ki Tjondro Suwono (Mbah Reni)",
    source: "Warisan Sanggar Topeng Polowijen",
  },
  showcaseFallback: [
    {
      src: "/images/paket-edukasi.webp",
      alt: "Lorong permukiman berornamen bambu dan gazebo asri Kampung Budaya Polowijen",
    },
    {
      src: "/images/kbp-mocopat.webp",
      alt: "Anak-anak dan warga belajar sinau tembang mocopat Jawa di pelataran bambu",
    },
    {
      src: "/images/arsip-galeri.webp",
      alt: "Penari dan tokoh kampung mengenakan kostum Topeng Malangan saat peresmian",
    },
    {
      src: "/images/arsip-wayang.webp",
      alt: "Pementasan tari Topeng Malangan di panggung malam Polowijen",
    },
    {
      src: "/images/kbp-kriya-pahat.webp",
      alt: "Bakal ukiran topeng kayu sengon khas sanggar pahat Polowijen",
    },
    {
      src: "/images/kbp-kunjungan-kampus.webp",
      alt: "Rombongan mahasiswa peserta outing class berkunjung ke Kampung Budaya Polowijen",
    },
  ],
  story: {
    eyebrow: "Kisah Kampung",
    lead: "Berakar pada silsilah panjang sejak masa Ki Tjondro Suwono dan dihidupkan kembali sejak 2017, Polowijen berdiri di atas gotong royong warga—mengubah gang kampung menjadi ruang belajar terbuka bagi seni, sejarah, dan adat Jawa Timur.",
    leftPhoto: {
      src: "/images/kbp-pendopo-bambu.webp",
      alt: "Rumah bambu berhiaskan koleksi Topeng Malangan di Kampung Budaya Polowijen",
    },
    rightPhoto: {
      src: "/images/kbp-sarasehan-gazebo.webp",
      alt: "Sesi dialog dan sarasehan budaya bersama pengunjung di gazebo bambu Polowijen",
    },
    caption:
      "Hari ini, seluruh aktivitas belajar, kuliner pawon, dan pelestarian topeng dikelola secara kolektif oleh warga dan penggerak Kampung Budaya Polowijen.",
  },
  conservation: {
    eyebrow: "Pelestarian",
    title: "Merawat Keseimbangan Tradisi",
    ctaLabel: "Pelajari Upaya Kami",
    ctaHref: "/pelestarian",
    images: [
      { src: "/images/arsip-topeng.webp", alt: "Koleksi Topeng Malangan Polowijen" },
      { src: "/images/hasta-karya.webp", alt: "Melukis karakter Topeng Malangan di sanggar" },
      { src: "/images/sobo-pawon.webp", alt: "Sajian kudapan tradisional dan nasi berkat pawon" },
      { src: "/images/medoyoh.webp", alt: "Suasana medayoh dan sarasehan warga di gazebo bambu" },
      { src: "/images/arsip-tari.webp", alt: "Proses mencanting batik motif Polowijen" },
      { src: "/images/kbp-kriya-pahat.webp", alt: "Pahatan topeng kayu sengon sebelum pewarnaan" },
    ],
  },
  community: {
    eyebrow: "Komunitas",
    lead: "Tujuan kami melampaui pelestarian benda—ia tentang manusia di dalamnya. Bersama perajin, ibu-ibu pawon, penari muda, dan peneliti kampus, setiap kunjungan ikut menggerakkan ekonomi warga Polowijen.",
    images: [
      { src: "/images/kbp-gladhi-tari.webp", alt: "Gladhi tari Topeng Malangan bersama penari kampung" },
      { src: "/images/kbp-pasar-jajanan.webp", alt: "Ibu-ibu warga menyajikan jajanan tradisional Pasar Minggu Legi" },
      { src: "/images/kbp-galeri-bambu.webp", alt: "Dinding anyaman bambu galeri foto dokumentasi KBP" },
      { src: "/images/kbp-dolanan-tradisi.webp", alt: "Permainan tradisional bersama warga dan pengunjung" },
      { src: "/images/kbp-musik-kothekan.webp", alt: "Anak-anak memainkan musik tradisi kothekan di pendopo" },
      { src: "/images/kbp-wayang-topeng.webp", alt: "Pementasan gebyak wayang topeng Polowijen" },
      { src: "/images/sambung-kampung.webp", alt: "Rombongan tamu menikmati sajian kuliner pawon bersama warga" },
      { src: "/images/kbp-sarasehan-gazebo.webp", alt: "Sarasehan budaya di gazebo bambu Kampung Budaya Polowijen" },
    ],
  },
  plan: {
    eyebrow: "Rencanakan Kunjungan",
    headline:
      "Tim pendamping kami menyiapkan rangkaian kunjungan yang sesuai kebutuhan riset, sekolah, maupun komunitas Anda dari awal hingga pulang.",
    body: "Pilih paket yang paling tepat, tentukan tanggal dan jam kunjungan mulai pukul 10.00 WIB di kalender eksklusif 1 grup per hari, bayar penuh tanpa DP, lalu konfirmasi via WhatsApp.",
    ctaLabel: "Pesan Kunjungan",
    image: "/images/selamatan-metri.webp",
    imageAlt: "Ritual jamasan dan selamatan tradisi bersama sesepuh Kampung Budaya Polowijen",
  },
} as const;
