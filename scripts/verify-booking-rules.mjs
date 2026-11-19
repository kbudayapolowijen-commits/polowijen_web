import assert from "node:assert/strict";

function validatePaxCount(paxCount, minPax = 10, maxPax = 30) {
  if (!Number.isInteger(paxCount) || paxCount < minPax || paxCount > maxPax) {
    throw new Error(`Kuota kunjungan wajib ${minPax} hingga ${maxPax} orang per grup.`);
  }
  return paxCount;
}

function calculateTotalPrice(priceType, unitPrice, paxCount, minPax = 10, maxPax = 30) {
  const validPax = validatePaxCount(paxCount, minPax, maxPax);
  return priceType === "PER_PERSON" ? unitPrice * validPax : unitPrice;
}

// 1. Mixed pricing calculation tests
assert.equal(calculateTotalPrice("PER_PERSON", 35000, 10), 350000, "PER_PERSON min 10 pax");
assert.equal(calculateTotalPrice("PER_PERSON", 35000, 25), 875000, "PER_PERSON 25 pax");
assert.equal(calculateTotalPrice("PER_GROUP", 750000, 10), 750000, "PER_GROUP flat 10 pax");
assert.equal(calculateTotalPrice("PER_GROUP", 750000, 30), 750000, "PER_GROUP flat 30 pax");

// 2. Group quota boundary tests (10-30 pax)
assert.throws(() => calculateTotalPrice("PER_PERSON", 35000, 9), /10 hingga 30/);
assert.throws(() => calculateTotalPrice("PER_GROUP", 750000, 31), /10 hingga 30/);
assert.throws(() => calculateTotalPrice("PER_PERSON", 35000, 15.5), /10 hingga 30/);

console.log("PASS: Booking rules (mixed pricing PER_PERSON / PER_GROUP & 10-30 pax group quota) verified.");
