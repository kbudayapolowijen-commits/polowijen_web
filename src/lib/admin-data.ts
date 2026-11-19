import { redirect } from "next/navigation";
import { sql } from "@/db";
import { getSessionUser, type SessionUser } from "@/lib/auth";

export const ACTIVE_STATUSES = ["PENDING_PAYMENT", "WAITING_VERIFICATION", "CONFIRMED"];

export type AdminBooking = {
  id: number;
  booking_code: string;
  visit_date: string;
  institution_name: string;
  coordinator_name: string;
  coordinator_email: string;
  whatsapp_number: string;
  pax_count: number;
  total_price: number;
  notes: string | null;
  payment_proof_webp: string | null;
  status: string;
  created_at: string;
  package_name: string;
  package_slug: string;
  price_type: string;
  unit_price: number;
  min_pax: number;
  max_pax: number;
  facilities: string[];
};

export type AdminPackage = {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  facilities: string[];
  price_type: "PER_PERSON" | "PER_GROUP";
  price: number;
  min_pax: number;
  max_pax: number;
  image_webp: string;
  is_active: boolean;
};

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") redirect("/auth");
  return user;
}

export async function getBookings(): Promise<AdminBooking[]> {
  const rows = await sql`
    SELECT
      b.id, b.booking_code, b.visit_date::text,
      b.institution_name, b.coordinator_name, b.coordinator_email,
      b.whatsapp_number, b.pax_count, b.total_price, b.notes,
      b.payment_proof_webp, b.status, b.created_at::text,
      p.name AS package_name, p.slug AS package_slug,
      p.price_type, p.price AS unit_price, p.min_pax, p.max_pax, p.facilities
    FROM bookings b
    JOIN packages p ON p.id = b.package_id
    ORDER BY b.visit_date ASC, b.id DESC
  `;
  return rows as unknown as AdminBooking[];
}

export async function getPackages(): Promise<AdminPackage[]> {
  const rows = await sql`
    SELECT * FROM packages ORDER BY id ASC
  `;
  return rows as unknown as AdminPackage[];
}

export async function getCounts() {
  const rows = await sql`
    SELECT
      COUNT(*) FILTER (WHERE status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'CONFIRMED'))::int AS bookings,
      COUNT(*) FILTER (WHERE status = 'WAITING_VERIFICATION')::int AS pending,
      (SELECT COUNT(*)::int FROM packages) AS packages,
      (SELECT COUNT(*)::int FROM posts) AS posts
    FROM bookings
  `;
  const row = rows[0] as { bookings: number; pending: number; packages: number; posts: number };
  return {
    bookings: Number(row.bookings),
    pending: Number(row.pending),
    packages: Number(row.packages),
    posts: Number(row.posts),
  };
}

export function statusPill(status: string) {
  if (status === "CONFIRMED") return { label: "Lunas / Terkunci", cls: "a-pill--ok" };
  if (status === "WAITING_VERIFICATION") return { label: "Perlu Verifikasi", cls: "a-pill--wait" };
  if (status === "CANCELLED") return { label: "Dibatalkan", cls: "a-pill--danger" };
  return { label: "Menunggu DP", cls: "a-pill--info" };
}

export function formatDateId(date: string) {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return date;
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  return `${days[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d} ${months[m - 1]} ${y}`;
}
