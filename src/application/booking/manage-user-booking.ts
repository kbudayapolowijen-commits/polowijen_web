import { validateVisitTime } from "@/core/booking/rules";
import type { SessionUser } from "@/core/user/types";
import { getBlockedDate } from "@/infrastructure/db/repositories/blocked-dates";
import {
  getActiveBookingOnDate,
  getBookingDetail,
  requestPaymentRefund,
  visitorCancelBooking,
  visitorUpdateVisitDate,
} from "@/infrastructure/db/repositories/booking";
import { todayWibYmd } from "@/shared/format";
import type { Result } from "@/shared/result";

type Body = Record<string, any>;

const MUTABLE_STATUSES = ["PENDING_PAYMENT", "WAITING_VERIFICATION", "PAYMENT_REVIEW", "PARTIAL_PAYMENT", "PARTIAL_HOLD"];

async function getMutableBookingForUser(bookingCode: string, sessionUser: SessionUser | null) {
  if (!sessionUser) {
    return {
      ok: false as const,
      status: 401,
      error: "Silakan masuk ke akun untuk mengelola reservasi secara mandiri.",
    };
  }

  if (!bookingCode) {
    return { ok: false as const, status: 400, error: "Kode booking wajib diisi." };
  }

  const booking = await getBookingDetail(bookingCode);
  if (!booking) {
    return { ok: false as const, status: 404, error: "Kode reservasi tidak ditemukan." };
  }

  const isOwner =
    sessionUser.role === "ADMIN" ||
    booking.user_id === sessionUser.id ||
    booking.coordinator_email.toLowerCase() === sessionUser.email.toLowerCase();

  if (!isOwner) {
    return {
      ok: false as const,
      status: 403,
      error: "Anda tidak memiliki akses untuk mengubah reservasi ini.",
    };
  }

  if (booking.refund_requested_at) {
    return { ok: false as const, status: 409, error: "Permintaan pengembalian dana sedang diproses. Perubahan jadwal ditutup sementara." };
  }

  if (!MUTABLE_STATUSES.includes(booking.status)) {
    return {
      ok: false as const,
      status: 409,
      error:
        "Perubahan jadwal dan pembatalan mandiri hanya tersedia sebelum status Terkonfirmasi. Silakan hubungi WhatsApp pengelola.",
    };
  }

  return { ok: true as const, booking };
}

export async function rescheduleVisitorBooking(
  body: Body,
  sessionUser: SessionUser | null
): Promise<Result<{ booking: unknown }>> {
  const bookingCode = String(body.bookingCode || "").trim().toUpperCase();
  const visitDate = String(body.visitDate || "").trim();
  const visitTimeInput = body.visitTime !== undefined ? String(body.visitTime).trim() : undefined;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) {
    return { ok: false, status: 400, error: "Format tanggal kunjungan wajib YYYY-MM-DD." };
  }

  if (visitDate < todayWibYmd()) {
    return {
      ok: false,
      status: 400,
      error: "Tanggal kunjungan baru tidak boleh lebih awal dari hari ini.",
    };
  }

  const check = await getMutableBookingForUser(bookingCode, sessionUser);
  if (!check.ok) return check;
  const { booking } = check;

  let nextVisitTime: string | undefined;
  if (visitTimeInput !== undefined) {
    try {
      nextVisitTime = validateVisitTime(visitTimeInput, booking.package_slug);
    } catch (err) {
      return {
        ok: false,
        status: 400,
        error: err instanceof Error ? err.message : "Jam kunjungan tidak valid.",
      };
    }
  }

  if (booking.visit_date === visitDate && (!nextVisitTime || booking.visit_time === nextVisitTime)) {
    return {
      ok: true,
      data: {
        booking: {
          id: booking.id,
          booking_code: booking.booking_code,
          visit_date: booking.visit_date,
          visit_time: booking.visit_time,
          status: booking.status,
        },
      },
    };
  }

  if (booking.visit_date !== visitDate) {
    const blocked = await getBlockedDate(visitDate);
    if (blocked) {
      return {
        ok: false,
        status: 409,
        error: `Tanggal ${visitDate} sedang ditutup (${blocked.reason}). Silakan pilih tanggal lain.`,
      };
    }

    const conflict = await getActiveBookingOnDate(visitDate, booking.id);
    if (conflict) {
      return {
        ok: false,
        status: 409,
        error: `Tanggal ${visitDate} sudah terisi oleh rombongan lain (Kuota 1 grup/hari).`,
      };
    }
  }

  try {
    const updated = await visitorUpdateVisitDate(booking.id, visitDate, nextVisitTime);
    if (!updated) {
      return { ok: false, status: 409, error: "Status reservasi tidak lagi dapat diubah." };
    }
    return { ok: true, data: { booking: updated } };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("uniq_active_visit_date") || msg.includes("23505")) {
      return {
        ok: false,
        status: 409,
        error: `Tanggal ${visitDate} baru saja terisi oleh grup lain.`,
      };
    }
    throw err;
  }
}

export async function cancelVisitorBooking(
  body: Body,
  sessionUser: SessionUser | null
): Promise<Result<{ booking: unknown }>> {
  const bookingCode = String(body.bookingCode || "").trim().toUpperCase();
  const check = await getMutableBookingForUser(bookingCode, sessionUser);
  if (!check.ok) return check;
  if (check.booking.dp_amount > 0 || ["PARTIAL_PAYMENT", "PARTIAL_HOLD"].includes(check.booking.status)) {
    return { ok: false, status: 409, error: "Pembayaran yang sudah masuk perlu diajukan untuk pengembalian dana." };
  }

  const updated = await visitorCancelBooking(check.booking.id);
  if (!updated) {
    return { ok: false, status: 409, error: "Reservasi tidak dapat dibatalkan." };
  }
  return { ok: true, data: { booking: updated } };
}

export async function requestVisitorRefund(
  body: Body,
  sessionUser: SessionUser | null
): Promise<Result<{ booking: unknown }>> {
  const bookingCode = String(body.bookingCode || "").trim().toUpperCase();
  const check = await getMutableBookingForUser(bookingCode, sessionUser);
  if (!check.ok) return check;
  if (!["PAYMENT_REVIEW", "PARTIAL_PAYMENT", "PARTIAL_HOLD"].includes(check.booking.status)) {
    return { ok: false, status: 409, error: "Pengembalian dana tersedia untuk pembayaran yang masih perlu diselesaikan." };
  }
  const booking = await requestPaymentRefund(check.booking.id);
  if (!booking) return { ok: false, status: 409, error: "Permintaan pengembalian dana sudah dicatat." };
  return { ok: true, data: { booking } };
}
