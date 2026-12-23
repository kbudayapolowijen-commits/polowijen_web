import assert from "node:assert/strict";
import {
  MEDAYOH_TIME_SLOTS,
  OPERATIONAL_TIME_SLOTS,
  calculateTotalPrice,
  formatPaymentMethodLabel,
  getAllowedVisitTimes,
  validatePaymentMethod,
  validateVisitTime,
} from "../src/core/booking/rules";
import { statusPill } from "../src/shared/status";

// 1. Mixed pricing calculation tests (100% full payment without DP)
assert.equal(calculateTotalPrice("PER_PERSON", 35000, 10), 350000, "PER_PERSON min 10 pax");
assert.equal(calculateTotalPrice("PER_PERSON", 35000, 25), 875000, "PER_PERSON 25 pax");
assert.equal(calculateTotalPrice("PER_GROUP", 750000, 10), 750000, "PER_GROUP flat 10 pax");
assert.equal(calculateTotalPrice("PER_GROUP", 750000, 30), 750000, "PER_GROUP flat 30 pax");

// 2. Group quota boundary tests (10-30 pax)
assert.throws(() => calculateTotalPrice("PER_PERSON", 35000, 9), /10 hingga 30/);
assert.throws(() => calculateTotalPrice("PER_GROUP", 750000, 31), /10 hingga 30/);
assert.throws(() => calculateTotalPrice("PER_PERSON", 35000, 15.5), /10 hingga 30/);

// 3. Operational visit time tests (starting 10:00 WIB; Medayoh 13:00-15:00)
assert.deepEqual(
  getAllowedVisitTimes("paket-sambang-kampung"),
  OPERATIONAL_TIME_SLOTS,
  "Regular package uses 10:00-15:00 slots"
);
assert.deepEqual(
  getAllowedVisitTimes("paket-medoyoh"),
  MEDAYOH_TIME_SLOTS,
  "Medoyoh package uses 13:00-15:00 slots"
);
assert.equal(validateVisitTime("10:00", "paket-sambang-kampung"), "10:00");
assert.equal(validateVisitTime("15:00", "paket-sambang-kampung"), "15:00");
assert.throws(() => validateVisitTime("08:00", "paket-sambang-kampung"), /operasional/i);
assert.throws(() => validateVisitTime("09:00", "paket-sambang-kampung"), /operasional/i);
assert.throws(() => validateVisitTime("16:00", "paket-sambang-kampung"), /operasional/i);
assert.throws(() => validateVisitTime("10:00", "paket-medoyoh"), /13\.00/);
assert.equal(validateVisitTime("13:00", "paket-medoyoh"), "13:00");

// 4. Payment method tests (full 100%, Transfer Bank or QRIS)
assert.equal(validatePaymentMethod("BANK_TRANSFER"), "BANK_TRANSFER");
assert.equal(validatePaymentMethod("qris"), "QRIS");
assert.throws(() => validatePaymentMethod("DP_50"), /metode pembayaran/i);
assert.equal(formatPaymentMethodLabel("BANK_TRANSFER"), "Transfer Bank");
assert.equal(formatPaymentMethodLabel("QRIS"), "QRIS");

// 5. Status pill labels (no DP terminology)
assert.equal(statusPill("WAITING_VERIFICATION").label, "Menunggu Validasi");
assert.equal(statusPill("PENDING_PAYMENT").label, "Menunggu Pembayaran");

console.log(
  "PASS: Booking rules (pricing, operational visit times >=10:00, payment methods, status labels) verified."
);
