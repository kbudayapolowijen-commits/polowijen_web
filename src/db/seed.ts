import { config } from "dotenv";
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

config({ path: ".env.local" });
config({ path: ".env" });

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("Missing DATABASE_URL in .env.local");
}

const sql = neon(connectionString);
const db = drizzle(sql, { schema });

export async function ensureSchemaAndSeed() {
  // Create tables and partial unique index idempotently
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'VISITOR' CHECK (role IN ('VISITOR', 'ADMIN')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS packages (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      description TEXT NOT NULL,
      facilities TEXT[] NOT NULL,
      price_type TEXT NOT NULL CHECK (price_type IN ('PER_PERSON', 'PER_GROUP')),
      price INTEGER NOT NULL,
      min_pax INTEGER NOT NULL DEFAULT 10,
      max_pax INTEGER NOT NULL DEFAULT 30,
      image_webp TEXT NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      booking_code TEXT NOT NULL UNIQUE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      package_id INTEGER NOT NULL REFERENCES packages(id) ON DELETE RESTRICT,
      visit_date DATE NOT NULL,
      institution_name TEXT NOT NULL,
      coordinator_name TEXT NOT NULL,
      coordinator_email TEXT NOT NULL,
      whatsapp_number TEXT NOT NULL,
      pax_count INTEGER NOT NULL CHECK (pax_count BETWEEN 10 AND 30),
      total_price INTEGER NOT NULL,
      notes TEXT,
      payment_proof_webp TEXT,
      status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT'
        CHECK (status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'CONFIRMED', 'CANCELLED')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_visit_date
    ON bookings (visit_date)
    WHERE status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'CONFIRMED');
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS posts (
      id SERIAL PRIMARY KEY,
      category TEXT NOT NULL CHECK (category IN ('NEWS', 'EVENT', 'GALLERY')),
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      content TEXT NOT NULL,
      event_date DATE,
      image_webp TEXT NOT NULL,
      is_published BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  // Seed default Admin and Visitor accounts
  const adminHash = await bcrypt.hash("polowijen123", 10);
  const visitorHash = await bcrypt.hash("mahasiswa123", 10);

  await sql`
    INSERT INTO users (name, email, phone, password_hash, role)
    VALUES
      ('Pengelola KBP (Admin)', 'admin@polowijen.id', '081234567890', ${adminHash}, 'ADMIN'),
      ('Raka Pratama (Koordinator BEM)', 'koordinator@kampus.ac.id', '085712345678', ${visitorHash}, 'VISITOR')
    ON CONFLICT (email) DO NOTHING;
  `;

  // Seed 6 Authentic Cultural Packages (Mixed Pricing: PER_PERSON & PER_GROUP)
  const initialPackages = [
    {
      slug: "paket-edukasi",
      name: "Paket Edukasi Topeng & Tari",
      tagline: "Riset akademis & apresiasi langsung pahatan Topeng Malangan",
      description:
        "Dirancang khusus untuk rombongan mahasiswa, pelajar, dan peneliti budaya. Peserta mempelajari silsilah gaya Topeng Malangan Polowijen, filosofi karakter Panji, serta praktik gerak dasar tari topeng dipandu seniman sanggar lokal.",
      facilities: [
        "Sesi materi sejarah Topeng Malangan & Mbah Reni",
        "Praktik gerak dasar Tari Topeng Malangan",
        "Pemandu riset & diskusi akademik",
        "Minuman rempah tradisional & sertifikat kunjungan",
      ],
      priceType: "PER_PERSON",
      price: 45000,
      minPax: 10,
      maxPax: 30,
      imageWebp:
        "https://images.unsplash.com/photo-1584810359583-96fc3448beaa?auto=format&fit=crop&w=1200&q=80",
    },
    {
      slug: "paket-sobo-pawon",
      name: "Paket Sobo Pawon",
      tagline: "Eksplorasi gastronomi tradisional di dapur warga Polowijen",
      description:
        "Pengalaman menyatu dengan kehidupan warga melalui kuliner warisan Jawa Timur. Rombongan diajak mengenal bahan pangan lokal, memasak hidangan klasik di pawon tradisional, dan menikmati santap bersama di pelataran bambu.",
      facilities: [
        "Tur dapur tradisional (Pawon) warga lokal",
        "Workshop pengolahan kudapan & jamu Polowijen",
        "Makan siang prasmanan menu desa lengkap",
        "Resep arsip kuliner tradisional Polowijen",
      ],
      priceType: "PER_PERSON",
      price: 55000,
      minPax: 10,
      maxPax: 30,
      imageWebp:
        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80",
    },
    {
      slug: "paket-sambung-kampung",
      name: "Paket Sambung Kampung",
      tagline: "Ekspedisi lanskap sejarah Situs Sumur Windu & makam Mbah Reni",
      description:
        "Penelusuran jejak arkeologis dan ekologis Kampung Budaya Polowijen dalam satu tarif grup. Menyusuri Situs Sumur Windu yang dikisahkan sebagai tempat pemandian Ken Dedes, hingga ziarah budaya ke makam maestro Topeng Malangan Ki Tjondro Suwono (Mbah Reni).",
      facilities: [
        "1 Pemandu sejarah utama untuk 1 grup penuh (10-30 orang)",
        "Rute eksklusif Situs Sumur Windu & Makam Mbah Reni",
        "Pemaparan arsip sejarah Ken Dedes & Polowijen Kuno",
        "Air kelapa muda / wedang tradisi di pendopo utama",
      ],
      priceType: "PER_GROUP",
      price: 750000,
      minPax: 10,
      maxPax: 30,
      imageWebp:
        "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80",
    },
    {
      slug: "paket-medoyoh",
      name: "Paket Medoyoh Sarasehan",
      tagline: "Dialog budaya mendalam bersama sesepuh & penggerak kampung",
      description:
        "Sesi bertamu (Medoyoh) formal maupun semi-formal untuk universitas, instansi, dan komunitas riset yang membutuhkan wawancara mendalam mengenai pemberdayaan masyarakat berbasis pelestarian budaya di Polowijen.",
      facilities: [
        "Reservasi eksklusif Pendopo Sarasehan untuk 1 grup",
        "Narasumber utama penggerak Kampung Budaya Polowijen",
        "Sesi tanya-jawab riset & izin dokumentasi ilmiah",
        "Suguhan polo pendem & kopi/teh tubruk lokal",
      ],
      priceType: "PER_GROUP",
      price: 850000,
      minPax: 10,
      maxPax: 30,
      imageWebp:
        "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1200&q=80",
    },
    {
      slug: "paket-selamatan-metri",
      name: "Paket Selamatan / Metri",
      tagline: "Penghayatan tata upacara adat, doa tradisi, dan tumpengan",
      description:
        "Menghadirkan pengalaman sakral tradisi Metri / Selamatan Jawa bagi rombongan yang ingin mempelajari antropologi ritual, simbolisme tumpeng, serta filosofi syukur masyarakat Polowijen.",
      facilities: [
        "Penyajian Tumpeng Adat lengkap untuk 10-30 peserta",
        "Penjelasan simbolisme ubo rampe & doa tradisi",
        "Iringan karawitan / mocopat pembuka",
        "Santap tumpeng bersama warga & sesepuh",
      ],
      priceType: "PER_GROUP",
      price: 1250000,
      minPax: 10,
      maxPax: 30,
      imageWebp:
        "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1200&q=80",
    },
    {
      slug: "paket-hasta-karya",
      name: "Paket Hasta Karya Kriya",
      tagline: "Praktik membatik motif Polowijen & melukis Topeng Malangan",
      description:
        "Setiap anggota rombongan mempraktikkan langsung pewarnaan Topeng Malangan berbahan kayu/gipsum atau mencanting batik motif khas Polowijen. Hasil karya menjadi cendera mata edukasi yang dibawa pulang oleh masing-masing peserta.",
      facilities: [
        "1 kit bahan kriya (Topeng polos / kain batik) per peserta",
        "Peralatan cat, kuas, canting, dan malam selama sesi",
        "Pendampingan langsung oleh perajin kriya Polowijen",
        "Hasil karya dibawa pulang oleh setiap peserta",
      ],
      priceType: "PER_PERSON",
      price: 65000,
      minPax: 10,
      maxPax: 30,
      imageWebp:
        "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80",
    },
  ];

  for (const pkg of initialPackages) {
    await sql`
      INSERT INTO packages (slug, name, tagline, description, facilities, price_type, price, min_pax, max_pax, image_webp)
      VALUES (
        ${pkg.slug},
        ${pkg.name},
        ${pkg.tagline},
        ${pkg.description},
        ${pkg.facilities},
        ${pkg.priceType},
        ${pkg.price},
        ${pkg.minPax},
        ${pkg.maxPax},
        ${pkg.imageWebp}
      )
      ON CONFLICT (slug) DO UPDATE SET
        name = EXCLUDED.name,
        tagline = EXCLUDED.tagline,
        description = EXCLUDED.description,
        facilities = EXCLUDED.facilities,
        price_type = EXCLUDED.price_type,
        price = EXCLUDED.price,
        image_webp = EXCLUDED.image_webp;
    `;
  }

  // Seed initial Posts (NEWS, EVENT, GALLERY)
  const initialPosts = [
    {
      category: "NEWS",
      title: "Revitalisasi Arsip Topeng Malangan Gaya Polowijen Bersama Peneliti Kampus",
      slug: "revitalisasi-arsip-topeng-malangan-polowijen",
      content:
        "Kampung Budaya Polowijen mendokumentasikan ulang karakter pahatan topeng warisan Ki Tjondro Suwono (Mbah Reni) bersama puluhan mahasiswa antropologi dan desain visual.",
      eventDate: null,
      imageWebp:
        "https://images.unsplash.com/photo-1584810359583-96fc3448beaa?auto=format&fit=crop&w=1000&q=80",
    },
    {
      category: "EVENT",
      title: "Gelar Budaya & Metri Situs Sumur Windu Tahunan",
      slug: "gelar-budaya-metri-situs-sumur-windu",
      content:
        "Agenda tahunan bersih desa, kirab topeng, dan sarasehan sejarah Ken Dedes di pelataran Situs Sumur Windu Polowijen.",
      eventDate: "2026-12-12",
      imageWebp:
        "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1000&q=80",
    },
    {
      category: "GALLERY",
      title: "Kunjungan Studi Lapangan 25 Mahasiswa Arsitektur & Budaya",
      slug: "galeri-kunjungan-studi-mahasiswa",
      content:
        "Dokumentasi kegiatan Paket Edukasi dan Hasta Karya mewarnai Topeng Malangan di gazebo bambu Kampung Budaya Polowijen.",
      eventDate: null,
      imageWebp:
        "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80",
    },
    {
      category: "EVENT",
      title: "Lokakarya Kriya Topeng Kayu Sengon & Batik Polowijen",
      slug: "lokakarya-kriya-topeng-kayu-sengon",
      content:
        "Sesi terbuka pembelajaran teknik pahat dasar dan pencantingan motif sulur Sumur Windu bersama perajin senior.",
      eventDate: "2026-11-28",
      imageWebp:
        "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=80",
    },
    {
      category: "GALLERY",
      title: "Suasana Jamuan Sobo Pawon & Kuliner Tradisional Warga",
      slug: "galeri-jamuan-sobo-pawon",
      content:
        "Keakraban peserta kunjungan grup saat mencicipi sajian dapur tradisional warga Polowijen.",
      eventDate: null,
      imageWebp:
        "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80",
    },
    {
      category: "NEWS",
      title: "Sistem Kuota 1 Grup Per Hari Diterapkan Demi Kualitas Riset & Edukasi",
      slug: "sistem-kuota-satu-grup-per-hari",
      content:
        "Untuk menjaga keintiman interaksi antara warga, pemandu, dan peserta (10-30 orang), KBP kini membuka jadwal eksklusif 1 rombongan per hari.",
      eventDate: null,
      imageWebp:
        "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1000&q=80",
    },
  ];

  for (const post of initialPosts) {
    await sql`
      INSERT INTO posts (category, title, slug, content, event_date, image_webp)
      VALUES (
        ${post.category},
        ${post.title},
        ${post.slug},
        ${post.content},
        ${post.eventDate},
        ${post.imageWebp}
      )
      ON CONFLICT (slug) DO UPDATE SET
        title = EXCLUDED.title,
        content = EXCLUDED.content,
        event_date = EXCLUDED.event_date,
        image_webp = EXCLUDED.image_webp;
    `;
  }

  console.log("Database schema & initial cultural heritage data seeded successfully.");
}

if (require.main === module) {
  ensureSchemaAndSeed().catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
}
