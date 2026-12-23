import { config } from "dotenv";
import bcrypt from "bcryptjs";
import sharp from "sharp";
import fs from "node:fs";
import { neon } from "@neondatabase/serverless";

config({ path: ".env.local" });
const sql = neon(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL);

const PASSWORD = process.env.TEST_ACCOUNT_PASSWORD;
if (!PASSWORD) {
  throw new Error("Missing TEST_ACCOUNT_PASSWORD in .env.local");
}
const hash = await bcrypt.hash(PASSWORD, 10);

// Small WebP proof so the admin verification screen has something to inspect.
const proofSource = fs.readFileSync("public/images/arsip-topeng.webp");
const proof =
  "data:image/webp;base64," +
  (await sharp(proofSource).resize({ width: 640 }).webp({ quality: 60 }).toBuffer()).toString("base64");

const USERS = [
  { email: "koordinator@kampus.ac.id", name: "Raka Pratama (Koordinator BEM)", phone: "085712345678" },
  { email: "nadia@budaya.id", name: "Nadia Putri (Komunitas Budaya)", phone: "081233334444" },
  { email: "dimas@riset.ac.id", name: "Dimas Anggara (Peneliti)", phone: "081355556666" },
  { email: "sari@komunitas.id", name: "Sari Wulandari (Penggiat Seni)", phone: "081377778888" },
  { email: "bagus@sekolah.id", name: "Bagus Setiawan (Guru SMA)", phone: "081399990000" },
];

for (const u of USERS) {
  await sql`
    INSERT INTO users (name, email, phone, password_hash, role)
    VALUES (${u.name}, ${u.email}, ${u.phone}, ${hash}, 'VISITOR')
    ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, phone = EXCLUDED.phone,
      password_hash = EXCLUDED.password_hash, role = 'VISITOR'
  `;
}

const uid = async (email) =>
  (await sql`select id from users where email = ${email}`)[0].id;

const BOOKINGS = [
  {
    code: "KBP-20261203-001",
    email: "koordinator@kampus.ac.id",
    pkg: 1,
    date: "2026-12-03",
    institution: "BEM Universitas Negeri Malang",
    coordinator: "Raka Pratama",
    wa: "085712345678",
    pax: 15,
    total: 675000,
    status: "WAITING_VERIFICATION",
    proof: true,
    notes: "Riset gaya topeng Polowijen, membawa kamera dokumentasi.",
  },
  {
    code: "KBP-20261209-002",
    email: "koordinator@kampus.ac.id",
    pkg: 6,
    date: "2026-12-09",
    institution: "BEM Universitas Negeri Malang",
    coordinator: "Raka Pratama",
    wa: "085712345678",
    pax: 12,
    total: 780000,
    status: "CONFIRMED",
    proof: true,
    notes: "Praktik melukis topeng untuk 12 peserta.",
  },
  {
    code: "KBP-20261204-003",
    email: "nadia@budaya.id",
    pkg: 2,
    date: "2026-12-04",
    institution: "Komunitas Budaya Malang",
    coordinator: "Nadia Putri",
    wa: "081233334444",
    pax: 20,
    total: 1100000,
    status: "PENDING_PAYMENT",
    proof: false,
    notes: "Menunggu konfirmasi menu dari pawon warga.",
  },
  {
    code: "KBP-20261205-004",
    email: "dimas@riset.ac.id",
    pkg: 3,
    date: "2026-12-05",
    institution: "Pusat Riset Kebudayaan",
    coordinator: "Dimas Anggara",
    wa: "081355556666",
    pax: 25,
    total: 750000,
    status: "CONFIRMED",
    proof: true,
    notes: "Tarif grup, Permintaan akses foto situs Sumur Windu.",
  },
  {
    code: "KBP-20261206-005",
    email: "sari@komunitas.id",
    pkg: 4,
    date: "2026-12-06",
    institution: "Sanggar Seni Nusantara",
    coordinator: "Sari Wulandari",
    wa: "081377778888",
    pax: 10,
    total: 850000,
    status: "CANCELLED",
    proof: false,
    notes: "Dibatalkan karena perubahan jadwal.",
  },
  {
    code: "KBP-20261207-006",
    email: "bagus@sekolah.id",
    pkg: 5,
    date: "2026-12-07",
    institution: "SMA Negeri 4 Malang",
    coordinator: "Bagus Setiawan",
    wa: "081399990000",
    pax: 30,
    total: 1250000,
    status: "WAITING_VERIFICATION",
    proof: true,
    notes: "Kelas XI, periode study tour semester ganjil.",
  },
  {
    code: "KBP-20261208-007",
    email: null,
    pkg: 2,
    date: "2026-12-08",
    institution: "Tamu Umum (Tanpa Akun)",
    coordinator: "Fajar Nugroho",
    wa: "081311112222",
    pax: 10,
    total: 550000,
    status: "PENDING_PAYMENT",
    proof: false,
    notes: "Booking tamu untuk uji lacak kode tanpa login.",
  },
];

for (const b of BOOKINGS) {
  await sql`
    INSERT INTO bookings (
      booking_code, user_id, package_id, visit_date, institution_name, coordinator_name,
      coordinator_email, whatsapp_number, pax_count, total_price, notes,
      payment_proof_webp, status
    )
    VALUES (
      ${b.code},
      ${b.email ? await uid(b.email) : null},
      ${b.pkg},
      ${b.date},
      ${b.institution},
      ${b.coordinator},
      ${b.email ?? "fajar.tamu@polowijen.test"},
      ${b.wa},
      ${b.pax},
      ${b.total},
      ${b.notes},
      ${b.proof ? proof : null},
      ${b.status}
    )
    ON CONFLICT (booking_code) DO UPDATE SET
      user_id = EXCLUDED.user_id, package_id = EXCLUDED.package_id,
      visit_date = EXCLUDED.visit_date, pax_count = EXCLUDED.pax_count,
      total_price = EXCLUDED.total_price, status = EXCLUDED.status,
      payment_proof_webp = EXCLUDED.payment_proof_webp, notes = EXCLUDED.notes
  `;
}

console.log("Test accounts and bookings seeded.");
