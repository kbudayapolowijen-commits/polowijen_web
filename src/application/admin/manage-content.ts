import type { PriceType } from "@/core/package/types";
import type { PostCategory } from "@/core/post/types";
import {
  deletePackage,
  savePackage,
  setPackageActive,
} from "@/infrastructure/db/repositories/package";
import { deletePost, savePost } from "@/infrastructure/db/repositories/post";
import { updateBookingStatus as updateStatusRow } from "@/infrastructure/db/repositories/booking";
import type { Result } from "@/shared/result";

type Body = Record<string, any>;

const BOOKING_STATUSES = ["PENDING_PAYMENT", "WAITING_VERIFICATION", "CONFIRMED", "CANCELLED"];
const POST_CATEGORIES = ["NEWS", "EVENT", "GALLERY"];

function slugify(value: string, suffix = "") {
  const base =
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || `paket-${Date.now()}`;
  return base + suffix;
}

export async function updateBookingStatus(body: Body): Promise<Result<{ booking: unknown }>> {
  const bookingId = Number(body.bookingId);
  const status = String(body.status || "");
  if (!bookingId || !BOOKING_STATUSES.includes(status)) {
    return { ok: false, status: 400, error: "Data status pesanan tidak valid." };
  }
  const booking = await updateStatusRow(bookingId, status);
  return { ok: true, data: { booking } };
}

export async function upsertPackage(body: Body): Promise<Result<{ package: unknown }>> {
  const id = body.id ? Number(body.id) : null;
  const name = String(body.name || "").trim();
  const slug = slugify(String(body.slug || name));
  const tagline = String(body.tagline || "").trim();
  const description = String(body.description || "").trim();
  const priceType: PriceType = body.priceType === "PER_GROUP" ? "PER_GROUP" : "PER_PERSON";
  const price = Number(body.price || 0);
  const minPax = Number(body.minPax || 10);
  const maxPax = Number(body.maxPax || 30);
  const facilities = Array.isArray(body.facilities)
    ? body.facilities.map((f: unknown) => String(f).trim()).filter(Boolean)
    : String(body.facilities || "")
        .split("\n")
        .map((f) => f.trim())
        .filter(Boolean);
  const imageWebp = String(body.imageWebp || "").trim() || "/images/arsip-topeng.webp";

  if (!name || !tagline || !description || price <= 0) {
    return { ok: false, status: 400, error: "Nama, tagline, deskripsi, dan harga paket wajib diisi." };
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
  await deletePackage(Number(body.id));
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

  if (!title || !content) {
    return { ok: false, status: 400, error: "Judul dan isi konten budaya wajib diisi." };
  }

  const post = await savePost({ id, category, title, slug, content, eventDate, imageWebp });
  return { ok: true, data: { post } };
}

export async function removePost(body: Body): Promise<Result<{ ok: true }>> {
  await deletePost(Number(body.id));
  return { ok: true, data: { ok: true } };
}
