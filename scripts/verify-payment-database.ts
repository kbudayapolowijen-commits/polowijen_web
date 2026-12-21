import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import { Client } from "@neondatabase/serverless";

config({ path: ".env.local" });
config({ path: ".env" });

async function main() {
  const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL tidak tersedia.");
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query("BEGIN");
    const pkg = await client.query("SELECT id FROM packages LIMIT 1");
    assert.ok(pkg.rows[0], "Paket uji tidak tersedia");
    const booking = await client.query(`
      INSERT INTO bookings (booking_code, package_id, visit_date, institution_name,
        coordinator_name, coordinator_email, whatsapp_number, pax_count, total_price,
        dp_amount, status)
      VALUES ($1, $2, '2099-12-30', 'Uji sementara', 'Uji', 'uji@example.invalid',
        '0800000000', 15, 1000000, 0, 'PARTIAL_PAYMENT') RETURNING id
    `, [`KBP-TEST-${randomUUID()}`, pkg.rows[0].id]);
    const bookingId = booking.rows[0].id;
    const firstProof = await client.query(`INSERT INTO payment_proofs
      (booking_id, image_data, image_sha256, detected_amount, verification_status, verification_reason)
      VALUES ($1, 'data:image/webp;base64,dGVzdA==', $2, 100000, 'perlu ditinjau', 'uji') RETURNING id`,
    [bookingId, randomUUID()]);
    const first = await client.query("SELECT * FROM confirm_payment_proof($1, $2, 100000)", [bookingId, firstProof.rows[0].id]);
    assert.equal(first.rows[0]?.status, "PARTIAL_HOLD");
    assert.equal(first.rows[0]?.dp_amount, 100000);
    assert.ok(first.rows[0]?.payment_hold_expires_at);
    const duplicate = await client.query("SELECT * FROM confirm_payment_proof($1, $2, 100000)", [bookingId, firstProof.rows[0].id]);
    assert.equal(duplicate.rows.length, 0);
    await client.query("UPDATE bookings SET payment_hold_expires_at = NOW() - INTERVAL '1 minute' WHERE id = $1", [bookingId]);
    await client.query(`UPDATE bookings SET status = 'PARTIAL_PAYMENT', payment_hold_expires_at = NULL
      WHERE id = $1 AND status = 'PARTIAL_HOLD' AND payment_hold_expires_at <= NOW()`, [bookingId]);
    const afterExpiry = await client.query("SELECT status, payment_hold_expires_at FROM bookings WHERE id = $1", [bookingId]);
    assert.equal(afterExpiry.rows[0]?.status, "PARTIAL_PAYMENT");
    assert.equal(afterExpiry.rows[0]?.payment_hold_expires_at, null);
    const secondProof = await client.query(`INSERT INTO payment_proofs
      (booking_id, image_data, image_sha256, detected_amount, verification_status, verification_reason)
      VALUES ($1, 'data:image/webp;base64,dGVzdDI=', $2, 900000, 'cocok', 'uji') RETURNING id`,
    [bookingId, randomUUID()]);
    const competing = await client.query(`INSERT INTO bookings (booking_code, package_id, visit_date,
      institution_name, coordinator_name, coordinator_email, whatsapp_number, pax_count,
      total_price, status) VALUES ($1, $2, '2099-12-30', 'Rombongan lain', 'Uji',
      'uji2@example.invalid', '0800000001', 15, 1000000, 'PENDING_PAYMENT') RETURNING id`,
    [`KBP-TEST-${randomUUID()}`, pkg.rows[0].id]);
    const unavailable = await client.query("SELECT * FROM confirm_payment_proof($1, $2, 900000)", [bookingId, secondProof.rows[0].id]);
    assert.equal(unavailable.rows.length, 0);
    await client.query("UPDATE bookings SET status = 'CANCELLED' WHERE id = $1", [competing.rows[0].id]);
    const full = await client.query("SELECT * FROM confirm_payment_proof($1, $2, 900000)", [bookingId, secondProof.rows[0].id]);
    assert.equal(full.rows[0]?.status, "CONFIRMED");
    assert.equal(full.rows[0]?.dp_amount, 1_000_000);
    assert.equal(full.rows[0]?.payment_hold_expires_at, null);
    const refundBooking = await client.query(`INSERT INTO bookings (booking_code, package_id, visit_date,
      institution_name, coordinator_name, coordinator_email, whatsapp_number, pax_count,
      total_price, status, refund_requested_at) VALUES ($1, $2, '2099-12-31', 'Uji refund',
      'Uji', 'uji3@example.invalid', '0800000002', 15, 1000000, 'PARTIAL_PAYMENT', NOW()) RETURNING id`,
    [`KBP-TEST-${randomUUID()}`, pkg.rows[0].id]);
    const refundBookingId = refundBooking.rows[0].id;
    const refundProof = await client.query(`INSERT INTO payment_proofs
      (booking_id, image_data, image_sha256, detected_amount, verification_status, verification_reason)
      VALUES ($1, 'data:image/webp;base64,dGVzdDM=', $2, 100000, 'perlu ditinjau', 'uji') RETURNING id`,
    [refundBookingId, randomUUID()]);
    const verifiedRefund = await client.query("SELECT * FROM confirm_payment_proof($1, $2, 100000)",
      [refundBookingId, refundProof.rows[0].id]);
    assert.equal(verifiedRefund.rows[0]?.status, "PARTIAL_PAYMENT");
    assert.equal(verifiedRefund.rows[0]?.payment_hold_expires_at, null);
    const resolved = await client.query(`UPDATE bookings SET refund_resolved_at = NOW(),
      refund_amount = 100000, refund_note = 'Uji referensi', status = 'CANCELLED'
      WHERE id = $1 AND refund_requested_at IS NOT NULL AND dp_amount = 100000 RETURNING refund_amount`,
    [refundBookingId]);
    assert.equal(resolved.rows[0]?.refund_amount, 100000);
    console.log("Pembayaran sebagian, kedaluwarsa, pelunasan terlambat, dan pengembalian dana lulus.");
  } finally {
    await client.query("ROLLBACK");
    await client.end();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
