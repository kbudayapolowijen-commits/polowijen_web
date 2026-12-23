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
      default_institution TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'VISITOR' CHECK (role IN ('VISITOR', 'ADMIN')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS default_institution TEXT;`;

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
      visit_time TEXT NOT NULL DEFAULT '10:00',
      institution_name TEXT NOT NULL,
      coordinator_name TEXT NOT NULL,
      coordinator_email TEXT NOT NULL,
      whatsapp_number TEXT NOT NULL,
      pax_count INTEGER NOT NULL CHECK (pax_count BETWEEN 1 AND 30),
      total_price INTEGER NOT NULL,
      dp_amount INTEGER NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT 'BANK_TRANSFER',
      notes TEXT,
      admin_notes TEXT,
      guide_name TEXT,
      source TEXT NOT NULL DEFAULT 'WEB',
      payment_proof_webp TEXT,
      status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT'
        CHECK (status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'PAYMENT_REVIEW', 'PARTIAL_PAYMENT', 'PARTIAL_HOLD', 'CONFIRMED', 'COMPLETED', 'CANCELLED')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS visit_time TEXT NOT NULL DEFAULT '10:00';`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS dp_amount INTEGER NOT NULL DEFAULT 0;`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'BANK_TRANSFER';`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS admin_notes TEXT;`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS guide_name TEXT;`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'WEB';`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_hold_expires_at TIMESTAMPTZ;`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_hold_started_at TIMESTAMPTZ;`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS refund_requested_at TIMESTAMPTZ;`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS refund_resolved_at TIMESTAMPTZ;`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS refund_amount INTEGER;`;
  await sql`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS refund_note TEXT;`;

  await sql`
    ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_pax_range_check;
  `;
  await sql`
    ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_pax_count_check;
  `;
  await sql`
    ALTER TABLE bookings ADD CONSTRAINT bookings_pax_range_check CHECK (pax_count BETWEEN 1 AND 30);
  `;

  await sql`
    ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
  `;
  await sql`
    ALTER TABLE bookings ADD CONSTRAINT bookings_status_check
    CHECK (status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'PAYMENT_REVIEW', 'PARTIAL_PAYMENT', 'PARTIAL_HOLD', 'CONFIRMED', 'COMPLETED', 'CANCELLED'));
  `;

  await sql`
    ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_source_check;
  `;
  await sql`
    ALTER TABLE bookings ADD CONSTRAINT bookings_source_check
    CHECK (source IN ('WEB', 'ADMIN'));
  `;

  await sql`
    ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_payment_method_check;
  `;
  await sql`
    ALTER TABLE bookings ADD CONSTRAINT bookings_payment_method_check
    CHECK (payment_method IN ('BANK_TRANSFER', 'QRIS'));
  `;

  await sql`DROP INDEX IF EXISTS uniq_active_visit_date;`;
  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_visit_date
    ON bookings (visit_date)
    WHERE status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'PARTIAL_HOLD', 'CONFIRMED', 'COMPLETED');
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS blocked_dates (
      id SERIAL PRIMARY KEY,
      blocked_date DATE NOT NULL UNIQUE,
      reason TEXT NOT NULL,
      created_by TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS site_settings (
      id SERIAL PRIMARY KEY,
      bank_name TEXT NOT NULL,
      bank_account TEXT NOT NULL,
      bank_holder TEXT NOT NULL,
      whatsapp_number TEXT NOT NULL,
      whatsapp_label TEXT NOT NULL,
      service_hours TEXT NOT NULL,
      address TEXT NOT NULL,
      dp_percent INTEGER NOT NULL DEFAULT 100,
      qris_image_webp TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS qris_image_webp TEXT;`;
  await sql`ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS qris_merchant_name TEXT NOT NULL DEFAULT 'KAMPUNG BUDAYA POLOWIJEN, BLIMBING';`;
  await sql`ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS qris_nmid TEXT NOT NULL DEFAULT 'ID1025424403893';`;

  await sql`
    CREATE TABLE IF NOT EXISTS payment_proofs (
      id SERIAL PRIMARY KEY,
      booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      image_data TEXT NOT NULL,
      image_sha256 TEXT NOT NULL,
      detected_amount INTEGER,
      ocr_confidence INTEGER,
      confirmed_amount INTEGER,
      verification_status TEXT NOT NULL,
      verification_reason TEXT NOT NULL,
      extracted_text TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      confirmed_at TIMESTAMPTZ,
      CONSTRAINT payment_proofs_confirmed_amount_check CHECK (confirmed_amount IS NULL OR confirmed_amount >= 0)
    );
  `;
  await sql`ALTER TABLE payment_proofs ADD COLUMN IF NOT EXISTS ocr_confidence INTEGER;`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS uniq_booking_payment_image ON payment_proofs (booking_id, image_sha256);`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS uniq_payment_image_global ON payment_proofs (image_sha256) WHERE image_sha256 NOT LIKE 'legacy-%';`;

  await sql`
    INSERT INTO site_settings (
      id, bank_name, bank_account, bank_holder, whatsapp_number, whatsapp_label, service_hours, address, dp_percent, qris_image_webp
    )
    VALUES (
      1,
      'Bank Jatim / BRI',
      '0041-01-002938-50-7',
      'Pokdarwis Kampung Budaya Polowijen',
      '628155181303',
      'Ki Demang · 0815-5181-303',
      '10.00 – 17.00 WIB',
      'Jl. Cakalang RT 3 RW 2, Polowijen, Blimbing, Kota Malang',
      100,
      '/images/qris-polowijen.webp'
    )
    ON CONFLICT (id) DO NOTHING;
  `;

  await sql`
    UPDATE site_settings
    SET qris_image_webp = '/images/qris-polowijen.webp'
    WHERE id = 1 AND qris_image_webp IS NULL;
  `;

  await sql`
    UPDATE site_settings
    SET service_hours = '10.00 – 17.00 WIB', dp_percent = 100
    WHERE id = 1 AND service_hours = '08.00 – 17.00 WIB';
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

  // Seed default Admin and Visitor accounts only when passwords are supplied via env vars
  const seedAdminPassword = process.env.SEED_ADMIN_PASSWORD;
  const seedVisitorPassword = process.env.SEED_VISITOR_PASSWORD;

  if (seedAdminPassword && seedVisitorPassword) {
    const adminHash = await bcrypt.hash(seedAdminPassword, 10);
    const visitorHash = await bcrypt.hash(seedVisitorPassword, 10);

    await sql`
      INSERT INTO users (name, email, phone, password_hash, role)
      VALUES
        ('Pengelola KBP (Admin)', 'admin@polowijen.id', '081234567890', ${adminHash}, 'ADMIN'),
        ('Raka Pratama (Koordinator BEM)', 'koordinator@kampus.ac.id', '085712345678', ${visitorHash}, 'VISITOR')
      ON CONFLICT (email) DO NOTHING;
    `;
  } else {
    console.log(
      "Skipping default user seed: set SEED_ADMIN_PASSWORD and SEED_VISITOR_PASSWORD in .env.local to create initial accounts."
    );
  }

  // Seed 5 Official Cultural Packages matching public/images/Paket kbp.jpg
  const initialPackages = [
    {
      slug: "paket-sambang-kampung",
      name: "Paket Sambang Kampung",
      tagline: "Maks. 30 org Rp 1.000.000 (selebihnya Rp 30.000/org) · Sinau budaya, tari & batik",
      description:
        "Warisi Tradisi Lestarikan Budaya. Paket rombongan utama dengan kontribusi Rp 1.000.000 untuk maksimal 30 orang (kelebihan peserta Rp 30.000/orang). Mencakup sinau budaya adat dan tradisi, sajian tari tradisi/topeng, demo membatik/topeng, bebas dokumentasi, kudapan jajanan lawas, dan omben-omben jamu/dawet. Tambah makan sego berkat Rp 20.000/orang.",
      facilities: [
        "Maks. 30 org Rp 1.000.000, selebihnya Rp 30.000/org",
        "Sinau Budaya adat dan tradisi",
        "Sajian Tari Tradisi / Topeng",
        "Bebas dokumentasi",
        "Demo membatik / topeng",
        "Kudapan jajanan lawas",
        "Omben-omben jamu / dawet",
        "Tambah makan sego berkat Rp 20.000/orang",
      ],
      priceType: "PER_GROUP",
      price: 1000000,
      minPax: 10,
      maxPax: 30,
      imageWebp: "/images/sambung-kampung.webp",
    },
    {
      slug: "paket-sobo-pawon",
      name: "Paket Sobo Pawon",
      tagline: "Tiap orang Rp 30.000/org · Busana tradisional, masak cethik geni pawon & medayoh",
      description:
        "Pengalaman menyatu dengan keseharian dapur warga Polowijen seharga Rp 30.000 per orang. Tersedia busana tradisional, bebas dokumentasi, aktivitas memasak cethik geni pawon, membatik/mewarnai kerajinan, medayoh ke omah warga, serta omben-omben kopi dan rempah-rempah. Tambah makan sego berkat Rp 20.000/orang.",
      facilities: [
        "Tiap orang Rp 30.000/org",
        "Sedia busana tradisional",
        "Bebas dokumentasi",
        "Masak Cethik Geni Pawon",
        "Membatik / mewarnai kerajinan",
        "Medayoh ke omah warga",
        "Omben-omben kopi / rempah-rempah",
        "Tambah makan sego berkat Rp 20.000/org",
      ],
      priceType: "PER_PERSON",
      price: 30000,
      minPax: 10,
      maxPax: 30,
      imageWebp: "/images/sobo-pawon.webp",
    },
    {
      slug: "paket-medoyoh",
      name: "Paket Medayoh",
      tagline: "Khusus Sabtu (13.00–17.00) · Kelompok 3–10 org · Rp 30.000/org",
      description:
        "Sesi bertamu (Medayoh) khusus setiap hari Sabtu pukul 13.00–17.00 WIB untuk kelompok 3–10 orang dengan biaya Rp 30.000 per orang. Meliputi sinau budaya dan wawancara, sajian gladhi tari Topeng, bebas dokumentasi, serta omben-omben dan jajanan lawas. Tambah makan sego berkat Rp 20.000/org.",
      facilities: [
        "Khusus Sabtu (13.00–17.00)",
        "Kelompok 3–10 org",
        "Tiap orang @ Rp 30.000",
        "Sinau budaya & wawancara",
        "Bebas dokumentasi",
        "Sajian gladhi tari Topeng",
        "Omben-omben dan jajanan lawas",
        "Tambah makan sego berkat Rp 20.000/org",
      ],
      priceType: "PER_PERSON",
      price: 30000,
      minPax: 3,
      maxPax: 10,
      imageWebp: "/images/medoyoh.webp",
    },
    {
      slug: "paket-selamatan-metri",
      name: "Paket Selametan / Metri",
      tagline: "Rp 1.000.000 untuk 20 org · Cocok untuk metri weton (kelahiran & pernikahan)",
      description:
        "Upacara adat selametan dengan paket Rp 1.000.000 untuk hingga 20 orang, cocok untuk metri weton (ulang tahun kelahiran maupun pernikahan). Rombongan memakai busana adat lengkap dengan Sego Tumpeng / sego berkat, Jenang Sengkolo, jajanan lawas, wedangan, dan ngopi. Area bisa didekorasi dan bebas dokumentasi.",
      facilities: [
        "Rp 1.000.000 untuk 20 org",
        "Cocok untuk metri weton (ulang tahun kelahiran, pernikahan)",
        "Memakai busana adat",
        "Sego Tumpeng / sego berkat",
        "Jenang Sengkolo",
        "Jajanan lawas, Wedangan, Ngopi",
        "Bisa didekorasi, Bebas dokumentasi",
      ],
      priceType: "PER_GROUP",
      price: 1000000,
      minPax: 1,
      maxPax: 20,
      imageWebp: "/images/selamatan-metri.webp",
    },
    {
      slug: "paket-hasta-karya",
      name: "Paket Hasta Karya",
      tagline: "Workshop kriya mulai Rp 25.000/org · Memahat topeng, membatik/ecoprint & melukis",
      description:
        "Lokakarya kriya langsung bersama perajin Kampung Budaya Polowijen dengan pilihan kegiatan per orang: memahat topeng Rp 100.000/org, membatik/ecoprint Rp 50.000/org, melukis topeng Rp 25.000/org, melukis jaranan Rp 25.000/org, melukis anyaman bambu Rp 25.000/org, atau melukis wayang Rp 25.000/org. Cantumkan pilihan karya di catatan pemesanan.",
      facilities: [
        "Memahat topeng Rp 100.000/org",
        "Membatik / ecoprint Rp 50.000/org",
        "Melukis topeng Rp 25.000/org",
        "Melukis jaranan Rp 25.000/org",
        "Melukis anyaman bambu Rp 25.000/org",
        "Melukis wayang Rp 25.000/org",
      ],
      priceType: "PER_PERSON",
      price: 25000,
      minPax: 10,
      maxPax: 30,
      imageWebp: "/images/hasta-karya.webp",
    },
  ];

  for (const pkg of initialPackages) {
    await sql`
      INSERT INTO packages (slug, name, tagline, description, facilities, price_type, price, min_pax, max_pax, image_webp, is_active)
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
        ${pkg.imageWebp},
        TRUE
      )
      ON CONFLICT (slug) DO UPDATE SET
        name = EXCLUDED.name,
        tagline = EXCLUDED.tagline,
        description = EXCLUDED.description,
        facilities = EXCLUDED.facilities,
        price_type = EXCLUDED.price_type,
        price = EXCLUDED.price,
        min_pax = EXCLUDED.min_pax,
        max_pax = EXCLUDED.max_pax,
        image_webp = EXCLUDED.image_webp,
        is_active = TRUE;
    `;
  }

  // Deactivate legacy package slugs replaced by the 5 packages above while preserving existing bookings FK
  await sql`
    UPDATE packages
    SET is_active = FALSE
    WHERE slug NOT IN (
      'paket-sambang-kampung',
      'paket-sobo-pawon',
      'paket-medoyoh',
      'paket-selamatan-metri',
      'paket-hasta-karya'
    );
  `;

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
        "/images/arsip-topeng.webp",
    },
    {
      category: "EVENT",
      title: "Gelar Budaya & Metri Situs Sumur Windu Tahunan",
      slug: "gelar-budaya-metri-situs-sumur-windu",
      content:
        "Agenda tahunan bersih desa, kirab topeng, dan sarasehan sejarah Ken Dedes di pelataran Situs Sumur Windu Polowijen.",
      eventDate: "2026-12-12",
      imageWebp:
        "/images/arsip-tari.webp",
    },
    {
      category: "GALLERY",
      title: "Kunjungan Studi Lapangan 25 Mahasiswa Arsitektur & Budaya",
      slug: "galeri-kunjungan-studi-mahasiswa",
      content:
        "Dokumentasi kegiatan Paket Edukasi dan Hasta Karya mewarnai Topeng Malangan di gazebo bambu Kampung Budaya Polowijen.",
      eventDate: null,
      imageWebp:
        "/images/arsip-galeri.webp",
    },
    {
      category: "EVENT",
      title: "Lokakarya Kriya Topeng Kayu Sengon & Batik Polowijen",
      slug: "lokakarya-kriya-topeng-kayu-sengon",
      content:
        "Sesi terbuka pembelajaran teknik pahat dasar dan pencantingan motif sulur Sumur Windu bersama perajin senior.",
      eventDate: "2026-11-28",
      imageWebp:
        "/images/arsip-wayang.webp",
    },
    {
      category: "GALLERY",
      title: "Suasana Jamuan Sobo Pawon & Kuliner Tradisional Warga",
      slug: "galeri-jamuan-sobo-pawon",
      content:
        "Keakraban peserta kunjungan grup saat mencicipi sajian dapur tradisional warga Polowijen.",
      eventDate: null,
      imageWebp:
        "/images/sobo-pawon.webp",
    },
    {
      category: "NEWS",
      title: "Sistem Kuota 1 Grup Per Hari Diterapkan Demi Kualitas Riset & Edukasi",
      slug: "sistem-kuota-satu-grup-per-hari",
      content:
        "Untuk menjaga keintiman interaksi antara warga, pemandu, dan peserta (10-30 orang), KBP kini membuka jadwal eksklusif 1 rombongan per hari.",
      eventDate: null,
      imageWebp:
        "/images/hero.webp",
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
