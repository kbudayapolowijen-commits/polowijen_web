import type { PaymentMethod } from "@/core/booking/types";
import type { PriceType } from "@/core/package/types";

export const OPERATIONAL_TIME_SLOTS = [
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
] as const;

export const MEDAYOH_TIME_SLOTS = ["13:00", "14:00", "15:00"] as const;

export function getAllowedVisitTimes(packageSlug?: string): readonly string[] {
  return packageSlug === "paket-medoyoh" ? MEDAYOH_TIME_SLOTS : OPERATIONAL_TIME_SLOTS;
}

export function validateVisitTime(visitTime: string, packageSlug?: string): string {
  const clean = String(visitTime || "").trim();
  const allowed = getAllowedVisitTimes(packageSlug);
  if (!allowed.includes(clean)) {
    if (packageSlug === "paket-medoyoh") {
      throw new Error(
        "Paket Medayoh tersedia mulai pukul 13.00 hingga 15.00 WIB (jam operasional 13.00–17.00 WIB)."
      );
    }
    throw new Error(
      "Jam kunjungan wajib dipilih sesuai jam operasional mulai pukul 10.00 hingga 15.00 WIB."
    );
  }
  return clean;
}

export function validatePaymentMethod(method: string): PaymentMethod {
  const clean = String(method || "").trim().toUpperCase();
  if (clean === "BANK_TRANSFER" || clean === "QRIS") {
    return clean;
  }
  throw new Error("Metode pembayaran wajib dipilih antara Transfer Bank atau QRIS.");
}

export function formatPaymentMethodLabel(method: string | null | undefined): string {
  return String(method || "").toUpperCase() === "QRIS" ? "QRIS" : "Transfer Bank";
}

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
