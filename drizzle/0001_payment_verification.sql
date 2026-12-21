ALTER TABLE site_settings
  ADD COLUMN IF NOT EXISTS qris_merchant_name text NOT NULL DEFAULT 'KAMPUNG BUDAYA POLOWIJEN, BLIMBING',
  ADD COLUMN IF NOT EXISTS qris_nmid text NOT NULL DEFAULT 'ID1025424403893';

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS payment_hold_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS payment_hold_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS refund_requested_at timestamptz,
  ADD COLUMN IF NOT EXISTS refund_resolved_at timestamptz,
  ADD COLUMN IF NOT EXISTS refund_amount integer,
  ADD COLUMN IF NOT EXISTS refund_note text;

ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_status_check
  CHECK (status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'PAYMENT_REVIEW', 'PARTIAL_PAYMENT', 'PARTIAL_HOLD', 'CONFIRMED', 'COMPLETED', 'CANCELLED'));

DROP INDEX IF EXISTS uniq_active_visit_date;
CREATE UNIQUE INDEX uniq_active_visit_date ON bookings (visit_date)
  WHERE status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'PARTIAL_HOLD', 'CONFIRMED', 'COMPLETED');

CREATE TABLE IF NOT EXISTS payment_proofs (
  id serial PRIMARY KEY,
  booking_id integer NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  image_data text NOT NULL,
  image_sha256 text NOT NULL,
  detected_amount integer,
  ocr_confidence integer,
  confirmed_amount integer,
  verification_status text NOT NULL,
  verification_reason text NOT NULL,
  extracted_text text,
  created_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz,
  CONSTRAINT payment_proofs_confirmed_amount_check CHECK (confirmed_amount IS NULL OR confirmed_amount >= 0)
);
ALTER TABLE payment_proofs ADD COLUMN IF NOT EXISTS ocr_confidence integer;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_booking_payment_image ON payment_proofs (booking_id, image_sha256);
CREATE UNIQUE INDEX IF NOT EXISTS uniq_payment_image_global ON payment_proofs (image_sha256)
  WHERE image_sha256 NOT LIKE 'legacy-%';

INSERT INTO payment_proofs (
  booking_id, image_data, image_sha256, detected_amount, confirmed_amount,
  verification_status, verification_reason, confirmed_at
)
SELECT id, payment_proof_webp, 'legacy-' || md5(payment_proof_webp), NULL,
  CASE WHEN status IN ('CONFIRMED', 'COMPLETED') THEN total_price ELSE NULL END,
  'perlu ditinjau', 'Bukti lama sebelum fitur OCR; periksa secara manual.',
  CASE WHEN status IN ('CONFIRMED', 'COMPLETED') THEN created_at ELSE NULL END
FROM bookings b WHERE payment_proof_webp IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM payment_proofs p WHERE p.booking_id = b.id)
ON CONFLICT (booking_id, image_sha256) DO NOTHING;

UPDATE bookings SET dp_amount = 0
WHERE source = 'WEB' AND status = 'WAITING_VERIFICATION' AND payment_proof_webp IS NOT NULL;

CREATE OR REPLACE FUNCTION confirm_payment_proof(p_booking_id integer, p_proof_id integer, p_amount integer)
RETURNS TABLE (id integer, booking_code text, status text, dp_amount integer, total_price integer, payment_hold_expires_at text)
LANGUAGE plpgsql AS $$
DECLARE
  current_booking bookings%ROWTYPE;
  current_proof payment_proofs%ROWTYPE;
  paid integer;
BEGIN
  IF p_amount < 0 THEN RETURN; END IF;
  SELECT * INTO current_booking FROM bookings b WHERE b.id = p_booking_id FOR UPDATE;
  IF NOT FOUND OR current_booking.status NOT IN ('WAITING_VERIFICATION', 'PAYMENT_REVIEW', 'PARTIAL_PAYMENT', 'PARTIAL_HOLD') THEN RETURN; END IF;
  IF p_amount > 0 AND current_booking.refund_requested_at IS NULL
    AND (EXISTS (SELECT 1 FROM bookings other WHERE other.visit_date = current_booking.visit_date
      AND other.id <> current_booking.id
      AND other.status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'PARTIAL_HOLD', 'CONFIRMED', 'COMPLETED'))
    OR EXISTS (SELECT 1 FROM blocked_dates d WHERE d.blocked_date = current_booking.visit_date)) THEN RETURN; END IF;
  SELECT * INTO current_proof FROM payment_proofs p
    WHERE p.id = p_proof_id AND p.booking_id = p_booking_id FOR UPDATE;
  IF NOT FOUND OR current_proof.confirmed_amount IS NOT NULL THEN RETURN; END IF;
  SELECT COALESCE(SUM(p.confirmed_amount), 0)::integer INTO paid
    FROM payment_proofs p WHERE p.booking_id = p_booking_id;
  paid := paid + p_amount;
  IF paid > current_booking.total_price THEN RETURN; END IF;

  UPDATE payment_proofs p SET confirmed_amount = p_amount, confirmed_at = NOW() WHERE p.id = p_proof_id;
  UPDATE bookings b SET
    dp_amount = paid,
    status = CASE WHEN b.refund_requested_at IS NOT NULL THEN 'PARTIAL_PAYMENT'
      WHEN paid >= b.total_price THEN 'CONFIRMED'
      WHEN paid = 0 THEN 'PAYMENT_REVIEW'
      WHEN b.payment_hold_started_at IS NULL THEN 'PARTIAL_HOLD'
      WHEN b.payment_hold_expires_at > NOW() THEN 'PARTIAL_HOLD'
      ELSE 'PARTIAL_PAYMENT' END,
    payment_hold_started_at = CASE WHEN b.refund_requested_at IS NULL AND paid > 0 AND paid < b.total_price
      AND b.payment_hold_started_at IS NULL THEN NOW() ELSE b.payment_hold_started_at END,
    payment_hold_expires_at = CASE WHEN b.refund_requested_at IS NOT NULL OR paid >= b.total_price THEN NULL
      WHEN paid > 0 AND b.payment_hold_started_at IS NULL THEN NOW() + INTERVAL '24 hours'
      ELSE b.payment_hold_expires_at END
  WHERE b.id = p_booking_id;

  RETURN QUERY SELECT b.id, b.booking_code, b.status, b.dp_amount, b.total_price,
    b.payment_hold_expires_at::text FROM bookings b WHERE b.id = p_booking_id;
END;
$$;
