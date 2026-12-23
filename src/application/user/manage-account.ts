import bcrypt from "bcryptjs";
import type { SessionUser } from "@/core/user/types";
import { setSessionCookie } from "@/infrastructure/auth/session";
import { claimBookingById, getBookingDetail } from "@/infrastructure/db/repositories/booking";
import {
  getUserAuthHashById,
  updateUserPassword,
  updateUserProfile,
} from "@/infrastructure/db/repositories/user";
import { normalizeWhatsapp } from "@/shared/format";
import type { Result } from "@/shared/result";

type Body = Record<string, any>;

export async function updateProfileAction(
  body: Body,
  sessionUser: SessionUser
): Promise<Result<{ profile: unknown }>> {
  const name = String(body.name || "").trim();
  const phone = String(body.phone || "").trim() || null;
  const default_institution = String(body.defaultInstitution ?? body.default_institution ?? "").trim() || null;

  if (name.length < 2) {
    return { ok: false, status: 400, error: "Nama lengkap minimal 2 karakter." };
  }

  if (phone && normalizeWhatsapp(phone).length < 8) {
    return { ok: false, status: 400, error: "Masukkan nomor WhatsApp aktif yang valid." };
  }

  const updated = await updateUserProfile(sessionUser.id, {
    name,
    phone,
    default_institution,
  });

  if (!updated) {
    return { ok: false, status: 404, error: "Akun tidak ditemukan." };
  }

  await setSessionCookie({
    id: updated.id,
    name: updated.name,
    email: updated.email,
    phone: updated.phone,
    default_institution: updated.default_institution,
    role: updated.role,
  });

  return { ok: true, data: { profile: updated } };
}

export async function changePasswordAction(
  body: Body,
  sessionUser: SessionUser
): Promise<Result<{ ok: true }>> {
  const currentPassword = String(body.currentPassword || "");
  const newPassword = String(body.newPassword || "");
  const confirmPassword = body.confirmPassword !== undefined ? String(body.confirmPassword) : newPassword;

  if (!currentPassword || newPassword.length < 6) {
    return {
      ok: false,
      status: 400,
      error: "Kata sandi saat ini wajib diisi dan kata sandi baru minimal 6 karakter.",
    };
  }

  if (newPassword !== confirmPassword) {
    return { ok: false, status: 400, error: "Konfirmasi kata sandi baru tidak cocok." };
  }

  const existingHash = await getUserAuthHashById(sessionUser.id);
  if (!existingHash || !(await bcrypt.compare(currentPassword, existingHash))) {
    return { ok: false, status: 401, error: "Kata sandi saat ini tidak sesuai." };
  }

  const nextHash = await bcrypt.hash(newPassword, 10);
  await updateUserPassword(sessionUser.id, nextHash);
  return { ok: true, data: { ok: true } };
}

export async function lookupBookingPreviewAction(
  body: Body,
  sessionUser: SessionUser
): Promise<Result<Record<string, unknown>>> {
  const bookingCode = String(body.bookingCode || "").trim().toUpperCase();
  if (!bookingCode) {
    return { ok: false, status: 400, error: "Masukkan kode booking terlebih dahulu." };
  }

  const booking = await getBookingDetail(bookingCode);
  if (!booking) {
    return { ok: false, status: 404, error: `Kode reservasi ${bookingCode} tidak ditemukan.` };
  }

  const isOwner =
    booking.user_id === sessionUser.id ||
    booking.coordinator_email.toLowerCase() === sessionUser.email.toLowerCase();
  const alreadyClaimedByOther =
    booking.user_id !== null && booking.user_id !== sessionUser.id;
  const accountWaMatch =
    Boolean(sessionUser.phone) &&
    normalizeWhatsapp(sessionUser.phone) !== "" &&
    normalizeWhatsapp(sessionUser.phone) === normalizeWhatsapp(booking.whatsapp_number);

  return {
    ok: true,
    data: {
      preview: {
        booking_code: booking.booking_code,
        package_name: booking.package_name,
        visit_date: booking.visit_date,
        visit_time: booking.visit_time,
        institution_name: booking.institution_name,
        pax_count: booking.pax_count,
        total_price: booking.total_price,
        status: booking.status,
      },
      isOwner,
      alreadyClaimedByOther,
      canAutoClaim: !isOwner && !alreadyClaimedByOther && accountWaMatch,
      needsWhatsappVerify: !isOwner && !alreadyClaimedByOther && !accountWaMatch,
    },
  };
}

export async function claimBookingAction(
  body: Body,
  sessionUser: SessionUser
): Promise<Result<{ bookingCode: string; claimed: true }>> {
  const bookingCode = String(body.bookingCode || "").trim().toUpperCase();
  const verifyWhatsapp = normalizeWhatsapp(String(body.verifyWhatsapp || ""));

  if (!bookingCode) {
    return { ok: false, status: 400, error: "Kode booking wajib diisi." };
  }

  const booking = await getBookingDetail(bookingCode);
  if (!booking) {
    return { ok: false, status: 404, error: `Kode reservasi ${bookingCode} tidak ditemukan.` };
  }

  if (booking.user_id && booking.user_id !== sessionUser.id) {
    return {
      ok: false,
      status: 403,
      error: "Reservasi ini sudah terhubung dengan akun koordinator lain.",
    };
  }

  const bookingWa = normalizeWhatsapp(booking.whatsapp_number);
  const emailMatch =
    booking.coordinator_email.toLowerCase() === sessionUser.email.toLowerCase();
  const accountWaMatch =
    Boolean(sessionUser.phone) && normalizeWhatsapp(sessionUser.phone) === bookingWa;
  const inputWaMatch = Boolean(verifyWhatsapp) && verifyWhatsapp === bookingWa;

  if (!emailMatch && !accountWaMatch && !inputWaMatch) {
    return {
      ok: false,
      status: 403,
      error:
        "Nomor WhatsApp konfirmasi belum cocok dengan data reservasi ini. Periksa kembali atau hubungi WhatsApp Admin.",
    };
  }

  await claimBookingById(booking.id, sessionUser.id);
  return { ok: true, data: { bookingCode: booking.booking_code, claimed: true } };
}
