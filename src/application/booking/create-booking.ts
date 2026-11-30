import { calculateTotalPrice, generateBookingCode, validatePaxCount } from "@/core/booking/rules";
import type { SessionUser } from "@/core/user/types";
import { getBlockedDate } from "@/infrastructure/db/repositories/blocked-dates";
import { getPackageById } from "@/infrastructure/db/repositories/package";
import { insertBooking } from "@/infrastructure/db/repositories/booking";
import type { Result } from "@/shared/result";

type Body = Record<string, any>;

export async function createBooking(
  body: Body,
  sessionUser: SessionUser | null
): Promise<Result<{ booking: unknown }>> {
  const packageId = Number(body.packageId);
  const visitDate = String(body.visitDate || "").trim();
  const institutionName = String(body.institutionName || "").trim();
  const coordinatorName = String(body.coordinatorName || sessionUser?.name || "").trim();
  const coordinatorEmail = String(body.coordinatorEmail || sessionUser?.email || "")
    .trim()
    .toLowerCase();
  const whatsappNumber = String(body.whatsappNumber || sessionUser?.phone || "").trim();
  const paxCount = Number(body.paxCount);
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

  const pkg = await getPackageById(packageId);
  if (!pkg || !pkg.is_active) {
    return { ok: false, status: 404, error: "Paket layanan budaya tidak tersedia." };
  }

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

  try {
    const booking = await insertBooking({
      bookingCode: generateBookingCode(visitDate),
      userId: sessionUser?.id ?? null,
      packageId,
      visitDate,
      institutionName,
      coordinatorName,
      coordinatorEmail,
      whatsappNumber,
      paxCount,
      totalPrice,
      notes,
      source: "WEB",
      status: "PENDING_PAYMENT",
    });
    return { ok: true, data: { booking } };
  } catch (dbErr: unknown) {
    const msg = dbErr instanceof Error ? dbErr.message : String(dbErr);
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
