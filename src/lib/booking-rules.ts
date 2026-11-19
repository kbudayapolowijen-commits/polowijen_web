export type PriceType = "PER_PERSON" | "PER_GROUP";

export function validatePaxCount(paxCount: number, minPax = 10, maxPax = 30): number {
  if (!Number.isInteger(paxCount) || paxCount < minPax || paxCount > maxPax) {
    throw new Error(`Kuota kunjungan wajib ${minPax} hingga ${maxPax} orang per grup (1 grup/hari).`);
  }
  return paxCount;
}

export function calculateTotalPrice(
  priceType: PriceType | string,
  unitPrice: number,
  paxCount: number,
  minPax = 10,
  maxPax = 30
): number {
  const validPax = validatePaxCount(paxCount, minPax, maxPax);
  if (unitPrice < 0 || !Number.isFinite(unitPrice)) {
    throw new Error("Harga paket tidak valid.");
  }
  return priceType === "PER_PERSON" ? unitPrice * validPax : unitPrice;
}

export function generateBookingCode(visitDate: string): string {
  const cleanDate = visitDate.replace(/[^0-9]/g, "").slice(0, 8);
  const rand = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `KBP-${cleanDate}-${rand}`;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}
