import bcrypt from "bcryptjs";
import {
  calculateTotalPrice,
  generateBookingCode,
  validatePaxCount,
  validatePaymentMethod,
  validateVisitTime,
} from "@/core/booking/rules";
import type { BookingStatus, PaymentMethod } from "@/core/booking/types";
import type { PriceType } from "@/core/package/types";
import type { PostCategory } from "@/core/post/types";
import type { SessionUser } from "@/core/user/types";
import {
  addBlockedDate,
  getBlockedDate,
  removeBlockedDate,
} from "@/infrastructure/db/repositories/blocked-dates";
import {
  getActiveBookingOnDate,
  insertBooking,
  updateBookingOperations,
  updateBookingStatus as updateStatusRow,
  confirmPaymentProof,
  resolvePaymentRefund,
} from "@/infrastructure/db/repositories/booking";
import {
  countPackageBookings,
  deletePackage,
  getPackageById,
  savePackage,
  setPackageActive,
} from "@/infrastructure/db/repositories/package";
import {
  deletePost,
  savePost,
  setPostPublished,
} from "@/infrastructure/db/repositories/post";
import { updateSiteSettings } from "@/infrastructure/db/repositories/settings";
import {
  countAdmins,
  createStaffUser,
  emailExists,
  updateUserPassword,
  updateUserRole,
} from "@/infrastructure/db/repositories/user";
import type { Result } from "@/shared/result";

type Body = Record<string, any>;

const BOOKING_STATUSES: BookingStatus[] = [
  "PENDING_PAYMENT",
  "WAITING_VERIFICATION",
  "PAYMENT_REVIEW",
  "PARTIAL_PAYMENT",
  "PARTIAL_HOLD",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
];
const POST_CATEGORIES: PostCategory[] = ["NEWS", "EVENT", "GALLERY"];

function slugify(value: string, suffix = "") {
  const base =
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || `item-${Date.now()}`;
  return base + suffix;
}

export async function updateBookingStatus(body: Body): Promise<Result<{ booking: unknown }>> {
  const bookingId = Number(body.bookingId);
  const status = String(body.status || "") as BookingStatus;
  if (!bookingId || !BOOKING_STATUSES.includes(status)) {
    return { ok: false, status: 400, error: "Data status pesanan tidak valid." };
  }
  const booking = await updateStatusRow(bookingId, status);
  if (!booking) {
    return { ok: false, status: 409, error: "Pembayaran belum dikonfirmasi penuh atau reservasi tidak ditemukan." };
  }
  return { ok: true, data: { booking } };
}

export async function confirmPaymentProofAction(body: Body): Promise<Result<{ booking: unknown }>> {
  const bookingId = Number(body.bookingId);
  const proofId = Number(body.proofId);
  const amount = Number(body.confirmedAmount);
  if (!Number.isInteger(bookingId) || !Number.isInteger(proofId) ||
    !Number.isSafeInteger(amount) || amount < 0) {
    return { ok: false, status: 400, error: "Nominal konfirmasi bukti tidak valid." };
  }
  try {
    const booking = await confirmPaymentProof(bookingId, proofId, amount);
    if (!booking) return { ok: false, status: 409, error: "Bukti sudah diperiksa, total melebihi tagihan, atau tanggal tidak tersedia." };
    return { ok: true, data: { booking } };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("23505") || message.includes("uniq_active_visit_date")) {
      return { ok: false, status: 409, error: "Tanggal baru saja diambil grup lain. Pilih tanggal lain atau proses pengembalian dana." };
    }
    throw err;
  }
}

export async function resolvePaymentRefundAction(body: Body): Promise<Result<{ booking: unknown }>> {
  const bookingId = Number(body.bookingId);
  const amount = Number(body.refundAmount);
  const note = String(body.refundNote || "").trim();
  if (!Number.isInteger(bookingId) || bookingId < 1) {
    return { ok: false, status: 400, error: "ID reservasi tidak valid." };
  }
  if (!Number.isSafeInteger(amount) || amount <= 0 || note.length < 3 || note.length > 500) {
    return { ok: false, status: 400, error: "Isi nominal pengembalian dan catatan transfer (3–500 karakter)." };
  }
  const booking = await resolvePaymentRefund(bookingId, amount, note);
  if (!booking) return { ok: false, status: 409, error: "Nominal pengembalian harus sama dengan dana masuk yang disahkan admin." };
  return { ok: true, data: { booking } };
}

export async function updateBookingOps(body: Body): Promise<Result<{ booking: unknown }>> {
  const bookingId = Number(body.bookingId);
  if (!bookingId) {
    return { ok: false, status: 400, error: "ID reservasi tidak valid." };
  }

  const status = body.status ? (String(body.status) as BookingStatus) : undefined;
  if (status && !BOOKING_STATUSES.includes(status)) {
    return { ok: false, status: 400, error: "Status reservasi tidak dikenali." };
  }

  const visitDate = body.visitDate ? String(body.visitDate).trim() : undefined;
  if (visitDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) {
      return { ok: false, status: 400, error: "Format tanggal kunjungan wajib YYYY-MM-DD." };
    }
    const blocked = await getBlockedDate(visitDate);
    if (blocked) {
      return {
        ok: false,
        status: 409,
        error: `Tanggal ${visitDate} sedang diblokir (${blocked.reason}).`,
      };
    }
    const conflict = await getActiveBookingOnDate(visitDate, bookingId);
    if (conflict) {
      return {
        ok: false,
        status: 409,
        error: `Tanggal ${visitDate} sudah terisi oleh ${conflict.institution_name} (${conflict.booking_code}).`,
      };
    }
  }

  const visitTimeInput = body.visitTime ? String(body.visitTime).trim() : undefined;
  let visitTime: string | undefined;
  if (visitTimeInput) {
    try {
      visitTime = validateVisitTime(visitTimeInput);
    } catch (err) {
      return {
        ok: false,
        status: 400,
        error: err instanceof Error ? err.message : "Jam kunjungan tidak valid.",
      };
    }
  }

  let paymentMethod: PaymentMethod | undefined;
  if (body.paymentMethod) {
    try {
      paymentMethod = validatePaymentMethod(String(body.paymentMethod));
    } catch (err) {
      return {
        ok: false,
        status: 400,
        error: err instanceof Error ? err.message : "Metode pembayaran tidak valid.",
      };
    }
  }

  const guideName =
    body.guideName !== undefined ? String(body.guideName || "").trim() || null : null;
  const adminNotes =
    body.adminNotes !== undefined ? String(body.adminNotes || "").trim() || null : null;

  try {
    const booking = await updateBookingOperations(bookingId, {
      status,
      visitDate,
      visitTime,
      paymentMethod,
      guideName,
      adminNotes,
    });
    if (!booking) {
      return { ok: false, status: 404, error: "Data reservasi tidak ditemukan." };
    }
    return { ok: true, data: { booking } };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("uniq_active_visit_date") || msg.includes("23505")) {
      return {
        ok: false,
        status: 409,
        error: "Tanggal tujuan sudah terisi reservasi aktif lain.",
      };
    }
    throw err;
  }
}

export async function createManualBooking(body: Body): Promise<Result<{ booking: unknown }>> {
  const packageId = Number(body.packageId);
  const visitDate = String(body.visitDate || "").trim();
  const visitTimeInput = String(body.visitTime || "10:00").trim();
  const institutionName = String(body.institutionName || "").trim();
  const coordinatorName = String(body.coordinatorName || "").trim();
  const coordinatorEmail = String(body.coordinatorEmail || "walkin@polowijen.id")
    .trim()
    .toLowerCase();
  const whatsappNumber = String(body.whatsappNumber || "").trim();
  const paxCount = Number(body.paxCount);
  const notes = body.notes ? String(body.notes).trim() : null;
  const adminNotes = body.adminNotes ? String(body.adminNotes).trim() : null;
  const guideName = body.guideName ? String(body.guideName).trim() : null;
  const paymentMethodInput = String(body.paymentMethod || "BANK_TRANSFER").trim();
  const requestedStatus = String(body.status || "CONFIRMED") as BookingStatus;

  if (
    !packageId ||
    !/^\d{4}-\d{2}-\d{2}$/.test(visitDate) ||
    !institutionName ||
    !coordinatorName ||
    !whatsappNumber
  ) {
    return {
      ok: false,
      status: 400,
      error: "Lengkapi paket, tanggal kunjungan, nama instansi, koordinator, dan WhatsApp.",
    };
  }

  if (!["PENDING_PAYMENT", "WAITING_VERIFICATION", "CONFIRMED"].includes(requestedStatus)) {
    return { ok: false, status: 400, error: "Status awal booking manual tidak valid." };
  }

  const pkg = await getPackageById(packageId);
  if (!pkg) {
    return { ok: false, status: 404, error: "Paket layanan budaya tidak ditemukan." };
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
      error: `Tanggal ${visitDate} sedang diblokir (${blocked.reason}). Buka blokir terlebih dahulu jika ingin menjadwalkan kunjungan.`,
    };
  }

  const conflict = await getActiveBookingOnDate(visitDate);
  if (conflict) {
    return {
      ok: false,
      status: 409,
      error: `Tanggal ${visitDate} sudah terisi oleh ${conflict.institution_name} (${conflict.booking_code}).`,
    };
  }

  const totalPrice = calculateTotalPrice(
    pkg.price_type,
    Number(pkg.price),
    paxCount,
    Number(pkg.min_pax),
    Number(pkg.max_pax)
  );

  const booking = await insertBooking({
    bookingCode: generateBookingCode(visitDate),
    userId: null,
    packageId,
    visitDate,
    visitTime,
    institutionName,
    coordinatorName,
    coordinatorEmail,
    whatsappNumber,
    paxCount,
    totalPrice,
    dpAmount: requestedStatus === "CONFIRMED" ? totalPrice : 0,
    paymentMethod,
    notes,
    adminNotes,
    guideName,
    source: "ADMIN",
    status: requestedStatus,
  });

  return { ok: true, data: { booking } };
}

export async function addBlockedDateAction(
  body: Body,
  actor: SessionUser
): Promise<Result<{ blockedDate: unknown }>> {
  const blockedDate = String(body.blockedDate || "").trim();
  const reason = String(body.reason || "").trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(blockedDate) || !reason) {
    return { ok: false, status: 400, error: "Tanggal (YYYY-MM-DD) dan alasan pemblokiran wajib diisi." };
  }

  const conflict = await getActiveBookingOnDate(blockedDate);
  if (conflict) {
    return {
      ok: false,
      status: 409,
      error: `Tidak dapat memblokir ${blockedDate}: sudah ada reservasi aktif dari ${conflict.institution_name} (${conflict.booking_code}).`,
    };
  }

  const row = await addBlockedDate(blockedDate, reason, actor.name);
  return { ok: true, data: { blockedDate: row } };
}

export async function removeBlockedDateAction(body: Body): Promise<Result<{ ok: true }>> {
  const id = Number(body.id);
  if (!id) return { ok: false, status: 400, error: "ID blokir tanggal tidak valid." };
  await removeBlockedDate(id);
  return { ok: true, data: { ok: true } };
}

export async function upsertPackage(body: Body): Promise<Result<{ package: unknown }>> {
  const id = body.id ? Number(body.id) : null;
  const name = String(body.name || "").trim();
  const slug = slugify(String(body.slug || name));
  const tagline = String(body.tagline || "").trim();
  const description = String(body.description || "").trim();
  const priceType: PriceType = body.priceType === "PER_GROUP" ? "PER_GROUP" : "PER_PERSON";
  const price = Number(body.price || 0);
  const minPax = Number(body.minPax ?? 10);
  const maxPax = Number(body.maxPax ?? 30);
  const facilities = Array.isArray(body.facilities)
    ? body.facilities.map((f: unknown) => String(f).trim()).filter(Boolean)
    : String(body.facilities || "")
        .split("\n")
        .map((f) => f.trim())
        .filter(Boolean);
  const imageWebp = String(body.imageWebp || "").trim() || "/images/sambung-kampung.webp";

  if (!name || !tagline || !description || price <= 0) {
    return { ok: false, status: 400, error: "Nama, tagline, deskripsi, dan harga paket wajib diisi." };
  }

  if (!Number.isInteger(minPax) || !Number.isInteger(maxPax) || minPax < 1 || maxPax > 100 || minPax > maxPax) {
    return {
      ok: false,
      status: 400,
      error: "Batas peserta (min_pax dan max_pax) harus bilangan bulat valid antara 1 hingga 100.",
    };
  }

  const pkg = await savePackage({
    id,
    slug,
    name,
    tagline,
    description,
    facilities,
    priceType,
    price,
    minPax,
    maxPax,
    imageWebp,
  });
  return { ok: true, data: { package: pkg } };
}

export async function togglePackage(body: Body): Promise<Result<{ package: unknown }>> {
  const pkg = await setPackageActive(Number(body.id), Boolean(body.isActive));
  return { ok: true, data: { package: pkg } };
}

export async function removePackage(body: Body): Promise<Result<{ ok: true }>> {
  const id = Number(body.id);
  if (!id) return { ok: false, status: 400, error: "ID paket tidak valid." };

  const linkedCount = await countPackageBookings(id);
  if (linkedCount > 0) {
    return {
      ok: false,
      status: 409,
      error: `Paket terhubung dengan ${linkedCount} riwayat reservasi dan tidak bisa dihapus permanen. Ubah status tayang ke Draft untuk menyembunyikannya dari publik.`,
    };
  }

  await deletePackage(id);
  return { ok: true, data: { ok: true } };
}

export async function upsertPost(body: Body): Promise<Result<{ post: unknown }>> {
  const id = body.id ? Number(body.id) : null;
  const category: PostCategory = POST_CATEGORIES.includes(body.category) ? body.category : "NEWS";
  const title = String(body.title || "").trim();
  const slug = slugify(String(body.slug || title), id ? "" : `-${Date.now().toString(36)}`);
  const content = String(body.content || "").trim();
  const eventDate = body.eventDate ? String(body.eventDate).trim() : null;
  const imageWebp = String(body.imageWebp || "").trim() || "/images/arsip-tari.webp";
  const isPublished = body.isPublished === undefined ? true : Boolean(body.isPublished);

  if (!title || !content) {
    return { ok: false, status: 400, error: "Judul dan isi konten budaya wajib diisi." };
  }

  const post = await savePost({
    id,
    category,
    title,
    slug,
    content,
    eventDate,
    imageWebp,
    isPublished,
  });
  return { ok: true, data: { post } };
}

export async function togglePost(body: Body): Promise<Result<{ post: unknown }>> {
  const post = await setPostPublished(Number(body.id), Boolean(body.isPublished));
  return { ok: true, data: { post } };
}

export async function removePost(body: Body): Promise<Result<{ ok: true }>> {
  await deletePost(Number(body.id));
  return { ok: true, data: { ok: true } };
}

export async function saveSiteSettingsAction(body: Body): Promise<Result<{ settings: unknown }>> {
  const bank_name = String(body.bank_name || "").trim();
  const bank_account = String(body.bank_account || "").trim();
  const bank_holder = String(body.bank_holder || "").trim();
  const whatsapp_number = String(body.whatsapp_number || "").replace(/[^0-9]/g, "");
  const whatsapp_label = String(body.whatsapp_label || "").trim();
  const service_hours = String(body.service_hours || "").trim();
  const address = String(body.address || "").trim();
  const qrisRaw = body.qris_image_webp
    ? String(body.qris_image_webp).trim()
    : "/images/qris-polowijen.webp";
  const qris_merchant_name = String(body.qris_merchant_name || "").trim();
  const qris_nmid = String(body.qris_nmid || "").trim().toUpperCase();

  if (
    !bank_name ||
    !bank_account ||
    !bank_holder ||
    !whatsapp_number ||
    !whatsapp_label ||
    !service_hours ||
    !address ||
    !qris_merchant_name ||
    !/^ID[A-Z0-9]{10,25}$/.test(qris_nmid)
  ) {
    return { ok: false, status: 400, error: "Seluruh kolom konfigurasi sanggar wajib diisi." };
  }

  const isLocalAsset = qrisRaw.startsWith("/images/");
  if (!isLocalAsset && !qrisRaw.startsWith("data:image/")) {
    return { ok: false, status: 400, error: "Format gambar QRIS wajib berupa gambar atau aset resmi." };
  }
  if (!isLocalAsset && qrisRaw.length > 250 * 1024) {
    return { ok: false, status: 413, error: "Ukuran gambar QRIS terlalu besar (maks. 250 KB)." };
  }

  const settings = await updateSiteSettings({
    bank_name,
    bank_account,
    bank_holder,
    whatsapp_number,
    whatsapp_label,
    service_hours,
    address,
    dp_percent: 100,
    qris_image_webp: qrisRaw,
    qris_merchant_name,
    qris_nmid,
  });

  return { ok: true, data: { settings } };
}

export async function createStaffAction(body: Body): Promise<Result<{ user: unknown }>> {
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const phone = String(body.phone || "").trim() || null;
  const password = String(body.password || "");
  const role: "ADMIN" | "VISITOR" = body.role === "VISITOR" ? "VISITOR" : "ADMIN";

  if (!name || !email || password.length < 6) {
    return { ok: false, status: 400, error: "Nama, email, dan password minimal 6 karakter wajib diisi." };
  }

  if (await emailExists(email)) {
    return { ok: false, status: 409, error: "Email sudah terdaftar pada sistem." };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const created = await createStaffUser({ name, email, phone, passwordHash, role });
  return { ok: true, data: { user: created } };
}

export async function updateUserRoleAction(
  body: Body,
  actor: SessionUser
): Promise<Result<{ user: unknown }>> {
  const id = Number(body.id);
  const role: "ADMIN" | "VISITOR" = body.role === "ADMIN" ? "ADMIN" : "VISITOR";
  if (!id) return { ok: false, status: 400, error: "ID pengguna tidak valid." };

  if (id === actor.id && role !== "ADMIN") {
    return {
      ok: false,
      status: 400,
      error: "Anda tidak dapat menurunkan peran akun admin yang sedang Anda gunakan.",
    };
  }

  if (role !== "ADMIN" && (await countAdmins()) <= 1) {
    return {
      ok: false,
      status: 400,
      error: "Sistem wajib memiliki minimal 1 akun Admin Pengelola aktif.",
    };
  }

  const updated = await updateUserRole(id, role);
  if (!updated) return { ok: false, status: 404, error: "Akun tidak ditemukan." };
  return { ok: true, data: { user: updated } };
}

export async function resetUserPasswordAction(body: Body): Promise<Result<{ ok: true }>> {
  const id = Number(body.id);
  const password = String(body.password || "");
  if (!id || password.length < 6) {
    return { ok: false, status: 400, error: "Password baru minimal 6 karakter." };
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const updated = await updateUserPassword(id, passwordHash);
  if (!updated) return { ok: false, status: 404, error: "Akun tidak ditemukan." };
  return { ok: true, data: { ok: true } };
}
