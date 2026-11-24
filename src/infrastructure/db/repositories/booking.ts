import { sql } from "@/infrastructure/db/client";
import type {
  AdminBooking,
  BookingCounts,
  BookingDetail,
  NewBookingInput,
  UserBooking,
} from "@/core/booking/types";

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

export async function getCounts(): Promise<BookingCounts> {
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

/** Egress optimization: hanya string tanggal yang terkunci, untuk kalender ketersediaan. */
export async function listActiveBookedDates(): Promise<string[]> {
  const rows = await sql`
    SELECT visit_date::text AS visit_date
    FROM bookings
    WHERE status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'CONFIRMED')
      AND visit_date >= CURRENT_DATE
    ORDER BY visit_date ASC
    LIMIT 365
  `;
  return rows.map((r) => String(r.visit_date));
}

export async function getBookingDetail(code: string): Promise<BookingDetail | null> {
  const rows = await sql`
    SELECT
      b.id,
      b.booking_code,
      b.visit_date::text AS visit_date,
      b.institution_name,
      b.coordinator_name,
      b.coordinator_email,
      b.whatsapp_number,
      b.pax_count,
      b.total_price,
      b.notes,
      b.payment_proof_webp,
      b.status,
      b.created_at::text AS created_at,
      p.name AS package_name,
      p.slug AS package_slug,
      p.price_type,
      p.price AS unit_price
    FROM bookings b
    JOIN packages p ON p.id = b.package_id
    WHERE UPPER(b.booking_code) = ${code}
    LIMIT 1
  `;
  return (rows[0] as unknown as BookingDetail) ?? null;
}

export async function listUserBookings(userId: number, email: string): Promise<UserBooking[]> {
  const rows = await sql`
    SELECT
      b.id,
      b.booking_code,
      b.visit_date::text AS visit_date,
      b.institution_name,
      b.pax_count,
      b.total_price,
      b.status,
      b.created_at::text AS created_at,
      p.name AS package_name,
      p.price_type
    FROM bookings b
    JOIN packages p ON p.id = b.package_id
    WHERE b.user_id = ${userId} OR LOWER(b.coordinator_email) = ${email.toLowerCase()}
    ORDER BY b.visit_date DESC, b.id DESC
    LIMIT 50
  `;
  return rows.map((r) => ({
    id: Number(r.id),
    booking_code: String(r.booking_code),
    visit_date: String(r.visit_date),
    institution_name: String(r.institution_name),
    pax_count: Number(r.pax_count),
    total_price: Number(r.total_price),
    status: String(r.status),
    package_name: String(r.package_name),
  }));
}

export async function insertBooking(input: NewBookingInput) {
  const rows = await sql`
    INSERT INTO bookings (
      booking_code,
      user_id,
      package_id,
      visit_date,
      institution_name,
      coordinator_name,
      coordinator_email,
      whatsapp_number,
      pax_count,
      total_price,
      notes,
      status
    ) VALUES (
      ${input.bookingCode},
      ${input.userId},
      ${input.packageId},
      ${input.visitDate},
      ${input.institutionName},
      ${input.coordinatorName},
      ${input.coordinatorEmail},
      ${input.whatsappNumber},
      ${input.paxCount},
      ${input.totalPrice},
      ${input.notes},
      'PENDING_PAYMENT'
    )
    RETURNING booking_code, visit_date::text AS visit_date, total_price, status
  `;
  return rows[0];
}

export async function updateBookingStatus(id: number, status: string) {
  const rows = await sql`
    UPDATE bookings
    SET status = ${status}
    WHERE id = ${id}
    RETURNING id, booking_code, status, visit_date::text AS visit_date
  `;
  return rows[0];
}

export async function setPaymentProof(bookingCode: string, paymentProofWebp: string) {
  const rows = await sql`
    UPDATE bookings
    SET
      payment_proof_webp = ${paymentProofWebp},
      status = CASE WHEN status = 'CONFIRMED' THEN 'CONFIRMED' ELSE 'WAITING_VERIFICATION' END
    WHERE UPPER(booking_code) = ${bookingCode}
    RETURNING booking_code, status
  `;
  return rows[0];
}
