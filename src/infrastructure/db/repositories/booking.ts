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
      b.id, b.booking_code, b.visit_date::text, b.visit_time,
      b.institution_name, b.coordinator_name, b.coordinator_email,
      b.whatsapp_number, b.pax_count, b.total_price, b.dp_amount,
      b.payment_method, b.notes, b.admin_notes, b.guide_name, b.source,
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
      COUNT(*) FILTER (WHERE status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'CONFIRMED', 'COMPLETED'))::int AS bookings,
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

/** Egress optimization: tanggal yang terisi booking aktif maupun diblokir admin. */
export async function listActiveBookedDates(): Promise<string[]> {
  const rows = await sql`
    SELECT DISTINCT visit_date FROM (
      SELECT visit_date::text AS visit_date
      FROM bookings
      WHERE status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'CONFIRMED', 'COMPLETED')
        AND visit_date >= CURRENT_DATE
      UNION
      SELECT blocked_date::text AS visit_date
      FROM blocked_dates
      WHERE blocked_date >= CURRENT_DATE
    ) d
    ORDER BY visit_date ASC
    LIMIT 365
  `;
  return rows.map((r) => String(r.visit_date));
}

export async function getActiveBookingOnDate(visitDate: string, excludeBookingId?: number) {
  const rows = excludeBookingId
    ? await sql`
        SELECT id, booking_code, institution_name, status
        FROM bookings
        WHERE visit_date = ${visitDate}
          AND id <> ${excludeBookingId}
          AND status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'CONFIRMED', 'COMPLETED')
        LIMIT 1
      `
    : await sql`
        SELECT id, booking_code, institution_name, status
        FROM bookings
        WHERE visit_date = ${visitDate}
          AND status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'CONFIRMED', 'COMPLETED')
        LIMIT 1
      `;
  return rows[0] as
    | { id: number; booking_code: string; institution_name: string; status: string }
    | undefined;
}

export async function getBookingDetail(code: string): Promise<BookingDetail | null> {
  const rows = await sql`
    SELECT
      b.id,
      b.user_id,
      b.booking_code,
      b.visit_date::text AS visit_date,
      b.visit_time,
      b.institution_name,
      b.coordinator_name,
      b.coordinator_email,
      b.whatsapp_number,
      b.pax_count,
      b.total_price,
      b.dp_amount,
      b.payment_method,
      b.notes,
      b.guide_name,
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
      b.visit_time,
      b.institution_name,
      b.pax_count,
      b.total_price,
      b.dp_amount,
      b.payment_method,
      b.guide_name,
      b.payment_proof_webp,
      b.notes,
      b.whatsapp_number,
      b.status,
      b.created_at::text AS created_at,
      p.name AS package_name,
      p.slug AS package_slug,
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
    visit_time: String(r.visit_time || "10:00"),
    institution_name: String(r.institution_name),
    pax_count: Number(r.pax_count),
    total_price: Number(r.total_price),
    dp_amount: Number(r.dp_amount ?? 0),
    payment_method: String(r.payment_method || "BANK_TRANSFER"),
    status: String(r.status),
    package_name: String(r.package_name),
    package_slug: String(r.package_slug),
    price_type: String(r.price_type),
    guide_name: r.guide_name ? String(r.guide_name) : null,
    payment_proof_webp: r.payment_proof_webp ? String(r.payment_proof_webp) : null,
    notes: r.notes ? String(r.notes) : null,
    whatsapp_number: String(r.whatsapp_number),
    created_at: String(r.created_at),
  }));
}

export async function insertBooking(input: NewBookingInput) {
  const rows = await sql`
    INSERT INTO bookings (
      booking_code,
      user_id,
      package_id,
      visit_date,
      visit_time,
      institution_name,
      coordinator_name,
      coordinator_email,
      whatsapp_number,
      pax_count,
      total_price,
      dp_amount,
      payment_method,
      payment_proof_webp,
      notes,
      admin_notes,
      guide_name,
      source,
      status
    ) VALUES (
      ${input.bookingCode},
      ${input.userId},
      ${input.packageId},
      ${input.visitDate},
      ${input.visitTime ?? "10:00"},
      ${input.institutionName},
      ${input.coordinatorName},
      ${input.coordinatorEmail},
      ${input.whatsappNumber},
      ${input.paxCount},
      ${input.totalPrice},
      ${input.dpAmount ?? 0},
      ${input.paymentMethod ?? "BANK_TRANSFER"},
      ${input.paymentProofWebp ?? null},
      ${input.notes},
      ${input.adminNotes ?? null},
      ${input.guideName ?? null},
      ${input.source ?? "WEB"},
      ${input.status ?? "PENDING_PAYMENT"}
    )
    RETURNING id, booking_code, visit_date::text AS visit_date, visit_time, total_price, dp_amount, payment_method, status, source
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

export async function updateBookingOperations(
  id: number,
  input: {
    status?: string;
    visitDate?: string;
    visitTime?: string;
    paymentMethod?: string;
    guideName?: string | null;
    adminNotes?: string | null;
    dpAmount?: number;
  }
) {
  const rows = await sql`
    UPDATE bookings
    SET
      status = COALESCE(${input.status ?? null}, status),
      visit_date = COALESCE(${input.visitDate ?? null}::date, visit_date),
      visit_time = COALESCE(${input.visitTime ?? null}, visit_time),
      payment_method = COALESCE(${input.paymentMethod ?? null}, payment_method),
      guide_name = ${input.guideName ?? null},
      admin_notes = ${input.adminNotes ?? null},
      dp_amount = COALESCE(${input.dpAmount ?? null}::int, dp_amount)
    WHERE id = ${id}
    RETURNING id, booking_code, status, visit_date::text AS visit_date, visit_time, payment_method, guide_name, admin_notes, dp_amount
  `;
  return rows[0];
}

export async function setPaymentProof(bookingCode: string, paymentProofWebp: string) {
  const rows = await sql`
    UPDATE bookings
    SET
      payment_proof_webp = ${paymentProofWebp},
      status = 'WAITING_VERIFICATION'
    WHERE UPPER(booking_code) = ${bookingCode}
      AND status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION')
    RETURNING booking_code, status
  `;
  return rows[0];
}

export async function visitorUpdateVisitDate(
  id: number,
  visitDate: string,
  visitTime?: string
) {
  const rows = await sql`
    UPDATE bookings
    SET
      visit_date = ${visitDate}::date,
      visit_time = COALESCE(${visitTime ?? null}, visit_time)
    WHERE id = ${id}
      AND status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION')
    RETURNING id, booking_code, visit_date::text AS visit_date, visit_time, status
  `;
  return rows[0];
}

export async function visitorCancelBooking(id: number) {
  const rows = await sql`
    UPDATE bookings
    SET status = 'CANCELLED'
    WHERE id = ${id}
      AND status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION')
    RETURNING id, booking_code, status, visit_date::text AS visit_date
  `;
  return rows[0];
}

export async function claimBookingById(bookingId: number, userId: number) {
  const rows = await sql`
    UPDATE bookings
    SET user_id = ${userId}
    WHERE id = ${bookingId} AND (user_id IS NULL OR user_id = ${userId})
    RETURNING id, booking_code
  `;
  return rows[0];
}
