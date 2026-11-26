/** Editorial copy shared by the landing index and its dedicated pages. */

export const LANDING_INDEX = [
  {
    index: "01",
    label: "Sejarah & Silsilah",
    essence: "Dari Sumur Windu ke tatah kayu Mbah Reni, jejak yang masih dipakai hari ini.",
    href: "/sejarah",
    image: "/images/arsip-topeng.webp",
  },
  {
    index: "02",
    label: "Paket Layanan",
    essence: "Tujuh cara masuk ke kampung: kriya, kuliner, ritual, dan permainan warga.",
    href: "/paket",
    image: "/images/paket-edukasi.webp",
  },
  {
    index: "03",
    label: "Cerita & Maestro",
    essence: "Kutipan, catatan, dan agenda dari orang-orang yang menjaga Polowijen.",
    href: "/stories",
    image: "/images/arsip-galeri.webp",
  },
  {
    index: "04",
    label: "Pelestarian Budaya",
    essence: "Sanggar, workshop, dan meja panjang tempat ilmu diturunkan.",
    href: "/pelestarian",
    image: "/images/arsip-tari.webp",
  },
  {
    index: "05",
    label: "Galeri Arsip",
    essence: "Topeng, panggung, dan pelataran dalam serangkaian foto warga.",
    href: "/galeri",
    image: "/images/arsip-wayang.webp",
  },
  {
    index: "06",
    label: "Reservasi Rombongan",
    essence: "Satu grup per hari, 10–30 peserta, tanpa biaya admin.",
    href: "/reservasi",
    image: "/images/hero.webp",
  },
] as const;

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
    lead: "Kunjungan dijalankan untuk satu rombongan setiap hari. Pilih paket, tentukan tanggal, lalu terima kode booking tanpa biaya admin.",
    image: "/images/hero.webp",
    blocks: [
      {
        heading: "01 · Pilih paket",
        body: "Tujuh paket tersedia, mulai dari edukasi dan kriya hingga ritual serta permainan tradisional.",
      },
      {
        heading: "02 · Isi formulir",
        body: "Cantumlah tanggal, jumlah peserta antara 10 hingga 30 orang, dan kebutuhan khusus rombongan.",
      },
      {
        heading: "03 · Bayar setelah kode terbit",
        body: "Kode booking diterbitkan lebih dulu. Pembayaran dilakukan setelah tanggal dan kuota dikonfirmasi.",
      },
    ],
  },
} as const;

export const BOOKING_STEP = {
  label: "Mulai reservasi",
  href: "/book/paket-sambang-kampung",
};
