import { getBookingDetail, getActiveBookingOnDate, addPaymentProof, listPaymentProofs } from "@/infrastructure/db/repositories/booking";
import { decodePaymentImage, inspectPaymentImage } from "@/application/booking/payment-verification";
import { getSiteSettings } from "@/infrastructure/db/repositories/settings";
import { getBlockedDate } from "@/infrastructure/db/repositories/blocked-dates";
import type { Result } from "@/shared/result";

type Body = Record<string, any>;

export async function uploadPaymentProof(body: Body): Promise<Result<{ booking: unknown; proof: unknown }>> {
  const bookingCode = String(body.bookingCode || "").trim().toUpperCase();
  const paymentProofWebp = String(body.paymentProofWebp || "");

  if (!bookingCode) {
    return {
      ok: false,
      status: 400,
      error: "Kode booking wajib diisi.",
    };
  }

  try { decodePaymentImage(paymentProofWebp); }
  catch (err) { return { ok: false, status: 400, error: err instanceof Error ? err.message : "Foto bukti tidak valid." }; }

  const existing = await getBookingDetail(bookingCode);
  if (!existing) {
    return { ok: false, status: 404, error: "Kode booking tidak ditemukan." };
  }

  if (!["PENDING_PAYMENT", "WAITING_VERIFICATION", "PAYMENT_REVIEW", "PARTIAL_PAYMENT", "PARTIAL_HOLD"].includes(existing.status)) {
    return {
      ok: false,
      status: 409,
      error: `Bukti pembayaran tidak dapat diunggah karena reservasi berstatus ${existing.status}.`,
    };
  }

  if (existing.refund_requested_at) {
    return { ok: false, status: 409, error: "Permintaan pengembalian dana sedang diproses." };
  }
  if (existing.status === "PARTIAL_PAYMENT" &&
    ((await getActiveBookingOnDate(existing.visit_date, existing.id)) || (await getBlockedDate(existing.visit_date)))) {
    return { ok: false, status: 409, error: "Tanggal kunjungan sudah terisi. Pilih tanggal lain atau minta pengembalian dana." };
  }
  const oldProofs = await listPaymentProofs(existing.id);
  if (oldProofs.length >= 10) {
    return { ok: false, status: 409, error: "Batas bukti pembayaran tercapai. Hubungi admin." };
  }
  const settings = await getSiteSettings();
  const remaining = Math.max(0, existing.total_price - existing.dp_amount);
  let proof;
  try {
    proof = await inspectPaymentImage(paymentProofWebp,
      existing.payment_method === "QRIS" ? "QRIS" : "BANK_TRANSFER", settings, remaining);
  } catch (err) {
    return { ok: false, status: 400, error: err instanceof Error ? err.message : "Foto bukti tidak valid." };
  }
  if (proof.verdict === "unggah ulang") {
    return { ok: false, status: 422, error: `${proof.reason} Unggah foto bukti lain.` };
  }
  const saved = await addPaymentProof(existing.id, paymentProofWebp, proof);
  if (!saved) return { ok: false, status: 409, error: "Bukti yang sama sudah pernah diunggah." };
  return { ok: true, data: { booking: { booking_code: existing.booking_code, status: existing.status }, proof: saved } };
}
