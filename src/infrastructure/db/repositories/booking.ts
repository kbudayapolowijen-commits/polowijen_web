import { sql } from "@/infrastructure/db/client";
import type {
  AdminBooking,
  BookingCounts,
  BookingDetail,
  NewBookingInput,
  PaymentProofRecord,
  UserBooking,
} from "@/core/booking/types";
import type { ProofInspection } from "@/application/booking/payment-verification";

export async function getBookings(): Promise<AdminBooking[]> {
  await releaseExpiredPaymentHolds();
  const rows = await sql`
    SELECT
      b.id, b.booking_code, b.visit_date::text, b.visit_time,
      b.institution_name, b.coordinator_name, b.coordinator_email,
      b.whatsapp_number, b.pax_count, b.total_price, b.dp_amount,
      b.payment_method, b.notes, b.admin_notes, b.guide_name, b.source,
      (b.payment_proof_webp IS NOT NULL OR EXISTS
        (SELECT 1 FROM payment_proofs pp WHERE pp.booking_id = b.id)) AS has_payment_proof,
      b.payment_hold_expires_at::text, b.refund_requested_at::text,
      b.refund_resolved_at::text, b.status, b.created_at::text,
      b.refund_amount, b.refund_note,
      p.name AS package_name, p.slug AS package_slug,
      p.price_type, p.price AS unit_price, p.min_pax, p.max_pax, p.facilities
    FROM bookings b
    JOIN packages p ON p.id = b.package_id
    ORDER BY b.visit_date ASC, b.id DESC
  `;
  return rows as unknown as AdminBooking[];
}

export async function getCounts(): Promise<BookingCounts> {
  await releaseExpiredPaymentHolds();
  const rows = await sql`
    SELECT
      COUNT(*) FILTER (WHERE status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'PAYMENT_REVIEW', 'PARTIAL_PAYMENT', 'PARTIAL_HOLD', 'CONFIRMED', 'COMPLETED'))::int AS bookings,
      COUNT(*) FILTER (WHERE status IN ('WAITING_VERIFICATION', 'PAYMENT_REVIEW', 'PARTIAL_PAYMENT', 'PARTIAL_HOLD'))::int AS pending,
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
  await releaseExpiredPaymentHolds();
  const rows = await sql`
    SELECT DISTINCT visit_date FROM (
      SELECT visit_date::text AS visit_date
      FROM bookings
      WHERE status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'PARTIAL_HOLD', 'CONFIRMED', 'COMPLETED')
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
  await releaseExpiredPaymentHolds();
  const rows = excludeBookingId
    ? await sql`
        SELECT id, booking_code, institution_name, status
        FROM bookings
        WHERE visit_date = ${visitDate}
          AND id <> ${excludeBookingId}
          AND status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'PARTIAL_HOLD', 'CONFIRMED', 'COMPLETED')
        LIMIT 1
      `
    : await sql`
        SELECT id, booking_code, institution_name, status
        FROM bookings
        WHERE visit_date = ${visitDate}
          AND status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'PARTIAL_HOLD', 'CONFIRMED', 'COMPLETED')
        LIMIT 1
      `;
  return rows[0] as
    | { id: number; booking_code: string; institution_name: string; status: string }
    | undefined;
}

export async function getBookingDetail(code: string): Promise<BookingDetail | null> {
  await releaseExpiredPaymentHolds();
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
      b.payment_hold_expires_at::text,
      b.refund_requested_at::text,
      b.refund_resolved_at::text,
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
      (b.payment_proof_webp IS NOT NULL OR EXISTS
        (SELECT 1 FROM payment_proofs pp WHERE pp.booking_id = b.id)) AS has_payment_proof,
      b.payment_hold_expires_at::text,
      b.refund_requested_at::text,
      b.refund_resolved_at::text,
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
    has_payment_proof: Boolean(r.has_payment_proof),
    payment_hold_expires_at: r.payment_hold_expires_at ? String(r.payment_hold_expires_at) : null,
    refund_requested_at: r.refund_requested_at ? String(r.refund_requested_at) : null,
    refund_resolved_at: r.refund_resolved_at ? String(r.refund_resolved_at) : null,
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

export async function insertWebBookingWithProof(input: NewBookingInput, proof: ProofInspection) {
  await releaseExpiredPaymentHolds();
  const rows = await sql`
    WITH new_booking AS (
      INSERT INTO bookings (
        booking_code, user_id, package_id, visit_date, visit_time,
        institution_name, coordinator_name, coordinator_email, whatsapp_number,
        pax_count, total_price, dp_amount, payment_method, payment_proof_webp,
        notes, source, status
      ) VALUES (
        ${input.bookingCode}, ${input.userId}, ${input.packageId}, ${input.visitDate},
        ${input.visitTime ?? "10:00"}, ${input.institutionName}, ${input.coordinatorName},
        ${input.coordinatorEmail}, ${input.whatsappNumber}, ${input.paxCount},
        ${input.totalPrice}, ${input.dpAmount ?? 0}, ${input.paymentMethod ?? "BANK_TRANSFER"},
        NULL, ${input.notes}, 'WEB', ${input.status ?? "PAYMENT_REVIEW"}
      ) RETURNING id, booking_code, visit_date, visit_time, total_price, payment_method, status
    ), new_proof AS (
      INSERT INTO payment_proofs (
        booking_id, image_data, image_sha256, detected_amount, ocr_confidence,
        verification_status, verification_reason, extracted_text
      )
      SELECT id, ${input.paymentProofWebp ?? ""}, ${proof.imageSha256}, ${proof.detectedAmount}, ${Math.round(proof.confidence)},
        ${proof.verdict}, ${proof.reason}, ${proof.extractedText}
      FROM new_booking
      RETURNING id
    )
    SELECT new_booking.id, new_booking.booking_code, new_booking.visit_date::text,
      new_booking.visit_time, new_booking.total_price, new_booking.payment_method,
      new_booking.status, new_proof.id AS proof_id,
      ${proof.detectedAmount}::int AS detected_amount,
      ${proof.verdict}::text AS verification_status
    FROM new_booking CROSS JOIN new_proof
  `;
  return rows[0];
}

export async function addPaymentProof(bookingId: number, imageData: string, proof: ProofInspection) {
  const rows = await sql`
    WITH allowed AS (
      SELECT id FROM bookings WHERE id = ${bookingId}
        AND refund_requested_at IS NULL
        AND status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'PAYMENT_REVIEW', 'PARTIAL_PAYMENT', 'PARTIAL_HOLD')
      FOR UPDATE
    )
    INSERT INTO payment_proofs (
      booking_id, image_data, image_sha256, detected_amount, ocr_confidence,
      verification_status, verification_reason, extracted_text
    ) SELECT allowed.id, ${imageData}, ${proof.imageSha256}, ${proof.detectedAmount}, ${Math.round(proof.confidence)},
      ${proof.verdict}, ${proof.reason}, ${proof.extractedText}
    FROM allowed
    ON CONFLICT DO NOTHING
    RETURNING id, detected_amount, verification_status, verification_reason
  `;
  return rows[0];
}

export async function listPaymentProofs(bookingId: number): Promise<PaymentProofRecord[]> {
  await sql`
    INSERT INTO payment_proofs (
      booking_id, image_data, image_sha256, confirmed_amount,
      verification_status, verification_reason, confirmed_at
    )
    SELECT b.id, b.payment_proof_webp, 'legacy-' || md5(b.payment_proof_webp),
      CASE WHEN b.status IN ('CONFIRMED', 'COMPLETED') THEN b.total_price ELSE NULL END,
      'perlu ditinjau', 'Bukti lama sebelum fitur OCR; periksa secara manual.',
      CASE WHEN b.status IN ('CONFIRMED', 'COMPLETED') THEN b.created_at ELSE NULL END
    FROM bookings b
    WHERE b.id = ${bookingId} AND b.payment_proof_webp IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM payment_proofs p WHERE p.booking_id = b.id)
    ON CONFLICT DO NOTHING
  `;
  const rows = await sql`
    SELECT id, booking_id, detected_amount, ocr_confidence, confirmed_amount,
      verification_status, verification_reason, created_at::text, confirmed_at::text
    FROM payment_proofs WHERE booking_id = ${bookingId} ORDER BY id
  `;
  return rows as unknown as PaymentProofRecord[];
}

export async function getPaymentProofImage(proofId: number) {
  const rows = await sql`
    SELECT p.image_data, b.booking_code
    FROM payment_proofs p JOIN bookings b ON b.id = p.booking_id
    WHERE p.id = ${proofId} LIMIT 1
  `;
  return rows[0] as { image_data: string; booking_code: string } | undefined;
}

export async function releaseExpiredPaymentHolds() {
  await sql`
    UPDATE bookings SET status = 'PARTIAL_PAYMENT', payment_hold_expires_at = NULL
    WHERE status = 'PARTIAL_HOLD' AND payment_hold_expires_at <= NOW()
  `;
}

export async function confirmPaymentProof(bookingId: number, proofId: number, amount: number) {
  await releaseExpiredPaymentHolds();
  const rows = await sql`
    SELECT * FROM confirm_payment_proof(${bookingId}, ${proofId}, ${amount})
  `;
  return rows[0];
}

export async function requestPaymentRefund(bookingId: number) {
  const rows = await sql`
    UPDATE bookings SET refund_requested_at = NOW(), status = 'PARTIAL_PAYMENT',
      payment_hold_expires_at = NULL
    WHERE id = ${bookingId}
      AND status IN ('PAYMENT_REVIEW', 'PARTIAL_PAYMENT', 'PARTIAL_HOLD')
      AND refund_requested_at IS NULL
    RETURNING id, booking_code, refund_requested_at::text
  `;
  return rows[0];
}

export async function resolvePaymentRefund(bookingId: number, amount: number, note: string) {
  const rows = await sql`
    UPDATE bookings SET refund_resolved_at = NOW(), refund_amount = ${amount},
      refund_note = ${note}, status = 'CANCELLED'
    WHERE id = ${bookingId} AND refund_requested_at IS NOT NULL AND refund_resolved_at IS NULL
      AND ${amount} = dp_amount AND ${amount} > 0
    RETURNING id, booking_code, refund_resolved_at::text, refund_amount
  `;
  return rows[0];
}

export async function updateBookingStatus(id: number, status: string) {
  const rows = await sql`
    UPDATE bookings
    SET status = ${status}
    WHERE id = ${id}
      AND (${status} NOT IN ('PAYMENT_REVIEW', 'PARTIAL_PAYMENT', 'PARTIAL_HOLD') OR status = ${status})
      AND (${status} NOT IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION')
        OR status NOT IN ('PAYMENT_REVIEW', 'PARTIAL_PAYMENT', 'PARTIAL_HOLD') OR source = 'ADMIN')
      AND (${status} NOT IN ('CONFIRMED', 'COMPLETED') OR source = 'ADMIN'
        OR (SELECT COALESCE(SUM(confirmed_amount), 0) FROM payment_proofs WHERE booking_id = ${id}) >= total_price)
      AND (${status} NOT IN ('CONFIRMED', 'COMPLETED') OR refund_requested_at IS NULL)
      AND (${status} <> 'CANCELLED' OR dp_amount = 0 OR refund_resolved_at IS NOT NULL)
      AND (${status} <> 'COMPLETED' OR status = 'CONFIRMED')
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
      AND (${input.status ?? null}::text IS NULL OR ${input.status ?? null}::text = status OR source = 'ADMIN')
      AND (${input.status ?? null}::text IS NULL OR ${input.status ?? null}::text NOT IN ('CONFIRMED', 'COMPLETED') OR refund_requested_at IS NULL)
      AND (${input.status ?? null}::text IS NULL OR ${input.status ?? null}::text NOT IN ('CONFIRMED', 'COMPLETED')
        OR source = 'ADMIN' OR (SELECT COALESCE(SUM(confirmed_amount), 0)
          FROM payment_proofs WHERE booking_id = ${id}) >= total_price)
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
