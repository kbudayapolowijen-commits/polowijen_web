import { setPaymentProof } from "@/infrastructure/db/repositories/booking";
import type { Result } from "@/shared/result";

type Body = Record<string, any>;

export async function uploadPaymentProof(body: Body): Promise<Result<{ booking: unknown }>> {
  const bookingCode = String(body.bookingCode || "").trim().toUpperCase();
  const paymentProofWebp = String(body.paymentProofWebp || "");

  if (!bookingCode || !paymentProofWebp.startsWith("data:image/")) {
    return {
      ok: false,
      status: 400,
      error: "Kode booking dan gambar bukti pembayaran (WebP) wajib valid.",
    };
  }

  if (paymentProofWebp.length > 250 * 1024) {
    return {
      ok: false,
      status: 413,
      error: "Ukuran bukti pembayaran terlalu besar. Gunakan kompresi otomatis di halaman.",
    };
  }

  const booking = await setPaymentProof(bookingCode, paymentProofWebp);
  if (!booking) {
    return { ok: false, status: 404, error: "Kode booking tidak ditemukan." };
  }

  return { ok: true, data: { booking } };
}
