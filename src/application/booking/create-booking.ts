import {
  calculateTotalPrice,
  generateBookingCode,
  validatePaxCount,
  validatePaymentMethod,
  validateVisitTime,
} from "@/core/booking/rules";
import type { PaymentMethod } from "@/core/booking/types";
import type { SessionUser } from "@/core/user/types";
import { getBlockedDate } from "@/infrastructure/db/repositories/blocked-dates";
import { insertWebBookingWithProof } from "@/infrastructure/db/repositories/booking";
import { decodePaymentImage, inspectPaymentImage } from "@/application/booking/payment-verification";
import { getPackageById } from "@/infrastructure/db/repositories/package";
import { getSiteSettings } from "@/infrastructure/db/repositories/settings";
import { todayWibYmd } from "@/shared/format";
import type { Result } from "@/shared/result";

type Body = Record<string, any>;

export async function createBooking(
  body: Body,
  sessionUser: SessionUser | null
): Promise<Result<{ booking: unknown }>> {
  const packageId = Number(body.packageId);
  const visitDate = String(body.visitDate || "").trim();
  const visitTimeInput = String(body.visitTime || "").trim();
  const institutionName = String(body.institutionName || "").trim();
  const coordinatorName = String(body.coordinatorName || sessionUser?.name || "").trim();
  const coordinatorEmail = String(body.coordinatorEmail || sessionUser?.email || "")
    .trim()
    .toLowerCase();
  const whatsappNumber = String(body.whatsappNumber || sessionUser?.phone || "").trim();
  const paxCount = Number(body.paxCount);
  const paymentMethodInput = String(body.paymentMethod || "").trim();
  const paymentProofWebp = String(body.paymentProofWebp || "");
  const notes = body.notes ? String(body.notes).trim() : null;

  if (
    !packageId ||
    !/^\d{4}-\d{2}-\d{2}$/.test(visitDate) ||
    !institutionName ||
    !coordinatorName ||
    !coordinatorEmail ||
    !whatsappNumber
  ) {
    return {
      ok: false,
      status: 400,
      error: "Mohon lengkapi seluruh data rombongan, tanggal kunjungan, dan kontak koordinator.",
    };
  }

  if (visitDate <= todayWibYmd()) {
    return {
      ok: false,
      status: 400,
      error: "Tanggal kunjungan minimal H+1 dari hari ini.",
    };
  }

  const pkg = await getPackageById(packageId);
  if (!pkg || !pkg.is_active) {
    return { ok: false, status: 404, error: "Paket layanan budaya tidak tersedia." };
  }

  let visitTime: string;
  try {
    visitTime = validateVisitTime(visitTimeInput, pkg.slug);
  } catch (err) {
    return {
      ok: false,
      status: 400,
      error: err instanceof Error ? err.message : "Jam kunjungan tidak sesuai jam operasional.",
    };
  }

  let paymentMethod: PaymentMethod;
  try {
    paymentMethod = validatePaymentMethod(paymentMethodInput);
  } catch (err) {
    return {
      ok: false,
      status: 400,
      error: err instanceof Error ? err.message : "Metode pembayaran tidak valid.",
    };
  }

  const settings = await getSiteSettings();
  if (paymentMethod === "QRIS") {
    if (!settings.qris_image_webp || !settings.qris_merchant_name || !settings.qris_nmid) {
      return {
        ok: false,
        status: 400,
        error: "Pembayaran QRIS belum tersedia. Silakan pilih metode Transfer Bank.",
      };
    }
  }

  try { decodePaymentImage(paymentProofWebp); }
  catch (err) { return { ok: false, status: 400, error: err instanceof Error ? err.message : "Foto bukti tidak valid." }; }

  try {
    validatePaxCount(paxCount, Number(pkg.min_pax), Number(pkg.max_pax));
  } catch (err) {
    return {
      ok: false,
      status: 400,
      error: err instanceof Error ? err.message : "Jumlah peserta di luar kuota paket.",
    };
  }

  const blocked = await getBlockedDate(visitDate);
  if (blocked) {
    return {
      ok: false,
      status: 409,
      error: `Tanggal ${visitDate} sedang ditutup (${blocked.reason}). Silakan pilih tanggal kunjungan lain.`,
    };
  }

  const totalPrice = calculateTotalPrice(
    pkg.price_type,
    Number(pkg.price),
    paxCount,
    Number(pkg.min_pax),
    Number(pkg.max_pax)
  );

  let proof;
  try { proof = await inspectPaymentImage(paymentProofWebp, paymentMethod, settings, totalPrice); }
  catch (err) { return { ok: false, status: 400, error: err instanceof Error ? err.message : "Foto bukti tidak valid." }; }
  if (proof.verdict === "unggah ulang") {
    return { ok: false, status: 422, error: `${proof.reason} Unggah bukti lain sebelum reservasi dibuat.` };
  }
  const status = proof.verdict === "cocok"
    ? "WAITING_VERIFICATION"
    : proof.detectedAmount !== null && proof.detectedAmount < totalPrice
      ? "PARTIAL_PAYMENT"
      : "PAYMENT_REVIEW";

  try {
    const booking = await insertWebBookingWithProof({
      bookingCode: generateBookingCode(visitDate),
      userId: sessionUser?.id ?? null,
      packageId,
      visitDate,
      visitTime,
      institutionName,
      coordinatorName,
      coordinatorEmail,
      whatsappNumber,
      paxCount,
      totalPrice,
      dpAmount: 0,
      paymentMethod,
      paymentProofWebp,
      notes,
      source: "WEB",
      status,
    }, proof);
    return { ok: true, data: { booking } };
  } catch (dbErr: unknown) {
    const msg = dbErr instanceof Error ? dbErr.message : String(dbErr);
    if (msg.includes("uniq_payment_image_global")) {
      return { ok: false, status: 409, error: "Bukti yang sama sudah dipakai untuk reservasi lain. Unggah bukti transaksi yang berbeda." };
    }
    if (msg.includes("uniq_active_visit_date") || msg.includes("23505")) {
      return {
        ok: false,
        status: 409,
        error:
          "Tanggal tersebut sudah dibooking grup lain. Kampung Budaya Polowijen hanya menerima 1 grup per hari demi kualitas kunjungan.",
      };
    }
    throw dbErr;
  }
}
