"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle,
  Eye,
  Newspaper,
  Package,
  PencilSimple,
  Plus,
  Trash,
  UploadSimple,
  XCircle,
} from "@phosphor-icons/react";
import { formatRupiah } from "@/lib/booking-rules";
import { compressImageToWebp } from "@/lib/image-compress";

export interface AdminBookingRow {
  id: number;
  booking_code: string;
  visit_date: string;
  institution_name: string;
  coordinator_name: string;
  coordinator_email: string;
  whatsapp_number: string;
  pax_count: number;
  total_price: number;
  notes: string | null;
  payment_proof_webp: string | null;
  status: string;
  package_name: string;
  price_type: string;
}

export interface AdminPackageRow {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  facilities: string[];
  price_type: "PER_PERSON" | "PER_GROUP";
  price: number;
  min_pax: number;
  max_pax: number;
  image_webp: string;
  is_active: boolean;
}

export interface AdminPostRow {
  id: number;
  category: "NEWS" | "EVENT" | "GALLERY";
  title: string;
  slug: string;
  content: string;
  event_date: string | null;
  image_webp: string;
}

export function AdminDashboardClient({
  initialBookings,
  initialPackages,
  initialPosts,
}: {
  initialBookings: AdminBookingRow[];
  initialPackages: AdminPackageRow[];
  initialPosts: AdminPostRow[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"BOOKINGS" | "PACKAGES" | "POSTS">("BOOKINGS");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [proofModal, setProofModal] = useState<string | null>(null);

  // Package Form State
  const [pkgId, setPkgId] = useState<number | null>(null);
  const [pkgName, setPkgName] = useState("");
  const [pkgTagline, setPkgTagline] = useState("");
  const [pkgDesc, setPkgDesc] = useState("");
  const [pkgPriceType, setPkgPriceType] = useState<"PER_PERSON" | "PER_GROUP">("PER_PERSON");
  const [pkgPrice, setPkgPrice] = useState(45000);
  const [pkgFacilities, setPkgFacilities] = useState("");
  const [pkgImage, setPkgImage] = useState("");

  // Post Form State
  const [postId, setPostId] = useState<number | null>(null);
  const [postCategory, setPostCategory] = useState<"NEWS" | "EVENT" | "GALLERY">("NEWS");
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postEventDate, setPostEventDate] = useState("");
  const [postImage, setPostImage] = useState("");

  const callAdminApi = async (payload: Record<string, unknown>, successMsg: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(`Error: ${data.error || "Gagal menyimpan perubahan."}`);
      } else {
        setFeedback(successMsg);
        router.refresh();
      }
    } catch {
      setFeedback("Error: Gagal menghubungi server admin.");
    } finally {
      setBusy(false);
    }
  };

  const handleBookingStatus = async (bookingId: number, status: string) => {
    await callAdminApi(
      { action: "update_booking_status", bookingId, status },
      `Status booking berhasil diperbarui menjadi ${status}.`
    );
  };

  const editPackage = (p: AdminPackageRow) => {
    setPkgId(p.id);
    setPkgName(p.name);
    setPkgTagline(p.tagline);
    setPkgDesc(p.description);
    setPkgPriceType(p.price_type);
    setPkgPrice(p.price);
    setPkgFacilities(p.facilities.join("\n"));
    setPkgImage(p.image_webp);
  };

  const resetPackageForm = () => {
    setPkgId(null);
    setPkgName("");
    setPkgTagline("");
    setPkgDesc("");
    setPkgPriceType("PER_PERSON");
    setPkgPrice(45000);
    setPkgFacilities("");
    setPkgImage("");
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    await callAdminApi(
      {
        action: "upsert_package",
        id: pkgId,
        name: pkgName,
        tagline: pkgTagline,
        description: pkgDesc,
        priceType: pkgPriceType,
        price: pkgPrice,
        facilities: pkgFacilities,
        imageWebp: pkgImage,
      },
      pkgId ? "Paket budaya berhasil diperbarui." : "Paket budaya baru berhasil ditambahkan."
    );
    resetPackageForm();
  };

  const editPost = (p: AdminPostRow) => {
    setPostId(p.id);
    setPostCategory(p.category);
    setPostTitle(p.title);
    setPostContent(p.content);
    setPostEventDate(p.event_date || "");
    setPostImage(p.image_webp);
  };

  const resetPostForm = () => {
    setPostId(null);
    setPostCategory("NEWS");
    setPostTitle("");
    setPostContent("");
    setPostEventDate("");
    setPostImage("");
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    await callAdminApi(
      {
        action: "upsert_post",
        id: postId,
        category: postCategory,
        title: postTitle,
        content: postContent,
        eventDate: postEventDate || null,
        imageWebp: postImage,
      },
      postId ? "Konten budaya berhasil diperbarui." : "Konten budaya baru berhasil diterbitkan."
    );
    resetPostForm();
  };

  const handleWebpFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const webp = await compressImageToWebp(file, 960, 75 * 1024);
    setter(webp);
  };

  return (
    <div className="phi-container pt-26 pb-20">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
          >
            <ArrowLeft size={14} weight="bold" />
            <span>Lihat Halaman Publik</span>
          </Link>
          <h1 className="font-display text-section-fluid font-extrabold text-[var(--ink)]">
            Dashboard Pengelola Kampung Budaya Polowijen.
          </h1>
        </div>

        {/* Section Switcher Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("BOOKINGS")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition-colors ${
              tab === "BOOKINGS"
                ? "bg-[var(--accent)] text-white"
                : "border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]"
            }`}
          >
            <CalendarCheck size={16} weight="bold" />
            <span>Verifikasi Booking ({initialBookings.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("PACKAGES")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition-colors ${
              tab === "PACKAGES"
                ? "bg-[var(--accent)] text-white"
                : "border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]"
            }`}
          >
            <Package size={16} weight="bold" />
            <span>CRUD Paket Layanan ({initialPackages.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("POSTS")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition-colors ${
              tab === "POSTS"
                ? "bg-[var(--accent)] text-white"
                : "border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]"
            }`}
          >
            <Newspaper size={16} weight="bold" />
            <span>CRUD Berita, Event &amp; Galeri ({initialPosts.length})</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="mb-6 rounded-[2px] border border-[var(--accent)] bg-[var(--surface)] px-5 py-3.5 text-xs font-semibold text-[var(--ink)]">
          {feedback}
        </div>
      )}

      {/* =====================================================================
          TAB 1: VERIFIKASI BOOKING & JADWAL 1 GRUP / HARI
         ===================================================================== */}
      {tab === "BOOKINGS" && (
        <div className="space-y-4">
          {initialBookings.length === 0 ? (
            <div className="rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
              Belum ada data pemesanan kunjungan grup yang masuk.
            </div>
          ) : (
            initialBookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-col justify-between gap-6 rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-6 lg:flex-row lg:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono-tech text-base font-extrabold text-[var(--ink)]">
                      {b.booking_code}
                    </span>
                    <span className="rounded-full border border-[var(--line)] bg-[var(--ground)] px-3 py-0.5 font-mono-tech text-xs font-bold text-[var(--accent)]">
                      Kunjungan: {b.visit_date}
                    </span>
                    <span
                      className={`rounded-full px-3 py-0.5 font-mono-tech text-[11px] font-bold text-white ${
                        b.status === "CONFIRMED"
                          ? "bg-[var(--jade)]"
                          : b.status === "WAITING_VERIFICATION"
                          ? "bg-amber-600"
                          : b.status === "CANCELLED"
                          ? "bg-red-600"
                          : "bg-[var(--accent)]"
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>

                  <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                    {b.institution_name} — {b.package_name}
                  </h2>

                  <p className="font-mono-tech text-xs text-[var(--muted)]">
                    Koordinator: {b.coordinator_name} ({b.coordinator_email} • WA:{" "}
                    {b.whatsapp_number}) •{" "}
                    <strong className="text-[var(--ink)]">{b.pax_count} Orang</strong> • Total:{" "}
                    <strong className="text-[var(--accent)]">
                      {formatRupiah(Number(b.total_price))}
                    </strong>
                  </p>
                </div>

                {/* Admin Verification Controls */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {b.payment_proof_webp && (
                    <button
                      type="button"
                      onClick={() => setProofModal(b.payment_proof_webp)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--ground)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
                    >
                      <Eye size={15} weight="bold" />
                      <span>Lihat Bukti WebP</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busy || b.status === "CONFIRMED"}
                    onClick={() => handleBookingStatus(b.id, "CONFIRMED")}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--jade)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    <CheckCircle size={15} weight="fill" />
                    <span>Setujui (Kunci Jadwal)</span>
                  </button>

                  <button
                    type="button"
                    disabled={busy || b.status === "CANCELLED"}
                    onClick={() => handleBookingStatus(b.id, "CANCELLED")}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    <XCircle size={15} weight="fill" />
                    <span>Batalkan (Buka Tanggal)</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 2: CRUD 6 PAKET LAYANAN BUDAYA (MIXED PRICING)
         ===================================================================== */}
      {tab === "PACKAGES" && (
        <div className="phi-grid-major-right">
          {/* Minor Golden Column (38.2%): Package Editor Form */}
          <form
            onSubmit={handleSavePackage}
            className="phi-card-pad space-y-4 rounded-[2px] border border-[var(--line)] bg-[var(--surface)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <h2 className="font-display text-base font-bold text-[var(--ink)]">
                {pkgId ? `Edit Paket #${pkgId}` : "Tambah Paket Layanan Baru"}
              </h2>
              {pkgId && (
                <button
                  type="button"
                  onClick={resetPackageForm}
                  className="text-xs font-semibold text-[var(--accent)]"
                >
                  Reset Form
                </button>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[var(--ink)]">Nama Paket</label>
              <input
                type="text"
                required
                value={pkgName}
                onChange={(e) => setPkgName(e.target.value)}
                placeholder="Contoh: Paket Edukasi Topeng & Tari"
                className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2 text-sm text-[var(--ink)]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[var(--ink)]">Tagline Singkat</label>
              <input
                type="text"
                required
                value={pkgTagline}
                onChange={(e) => setPkgTagline(e.target.value)}
                placeholder="Ringkasan nilai paket"
                className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2 text-sm text-[var(--ink)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[var(--ink)]">Tipe Tarif</label>
                <select
                  value={pkgPriceType}
                  onChange={(e) =>
                    setPkgPriceType(e.target.value as "PER_PERSON" | "PER_GROUP")
                  }
                  className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3 py-2 text-xs font-semibold text-[var(--ink)]"
                >
                  <option value="PER_PERSON">PER_PERSON (Per Orang)</option>
                  <option value="PER_GROUP">PER_GROUP (Per Rombongan)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[var(--ink)]">Harga (Rp)</label>
                <input
                  type="number"
                  required
                  min={1000}
                  value={pkgPrice}
                  onChange={(e) => setPkgPrice(Number(e.target.value))}
                  className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2 font-mono-tech text-sm text-[var(--ink)]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[var(--ink)]">Deskripsi Paket</label>
              <textarea
                rows={3}
                required
                value={pkgDesc}
                onChange={(e) => setPkgDesc(e.target.value)}
                className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2 text-sm text-[var(--ink)]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[var(--ink)]">
                Fasilitas (1 baris per fasilitas)
              </label>
              <textarea
                rows={3}
                required
                value={pkgFacilities}
                onChange={(e) => setPkgFacilities(e.target.value)}
                placeholder={"Pemandu sejarah\nMinuman tradisional"}
                className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2 text-xs text-[var(--ink)]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[var(--ink)]">
                URL Gambar atau Upload Kompresi WebP (&lt;80KB)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={pkgImage}
                  onChange={(e) => setPkgImage(e.target.value)}
                  placeholder="https://... atau upload file"
                  className="flex-1 rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3 py-2 text-xs text-[var(--ink)]"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
                  <UploadSimple size={15} />
                  <span>WebP</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleWebpFile(e, setPkgImage)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-xs font-semibold text-white"
            >
              <Plus size={16} weight="bold" />
              <span>{pkgId ? "Simpan Perubahan Paket" : "Tambah Paket Budaya"}</span>
            </button>
          </form>

          {/* Major Golden Column (61.8%): Package List */}
          <div className="space-y-3">
            {initialPackages.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-4 rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-white">
                      {p.price_type}
                    </span>
                    <span className="font-mono-tech text-xs font-bold text-[var(--ink)]">
                      {formatRupiah(p.price)}
                    </span>
                  </div>
                  <h3 className="font-display mt-1 text-base font-bold text-[var(--ink)]">
                    {p.name}
                  </h3>
                  <p className="text-xs text-[var(--muted)]">{p.tagline}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => editPackage(p)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--ground)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
                  >
                    <PencilSimple size={14} />
                    <span>Edit</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: CRUD BERITA BUDAYA, AGENDA EVENT & GALERI KEGIATAN
         ===================================================================== */}
      {tab === "POSTS" && (
        <div className="phi-grid-major-right">
          {/* Minor Golden Column (38.2%): Post Editor Form */}
          <form
            onSubmit={handleSavePost}
            className="phi-card-pad space-y-4 rounded-[2px] border border-[var(--line)] bg-[var(--surface)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <h2 className="font-display text-base font-bold text-[var(--ink)]">
                {postId ? `Edit Konten #${postId}` : "Terbitkan Berita / Event / Galeri"}
              </h2>
              {postId && (
                <button
                  type="button"
                  onClick={resetPostForm}
                  className="text-xs font-semibold text-[var(--accent)]"
                >
                  Reset Form
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[var(--ink)]">Kategori</label>
                <select
                  value={postCategory}
                  onChange={(e) =>
                    setPostCategory(e.target.value as "NEWS" | "EVENT" | "GALLERY")
                  }
                  className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3 py-2 text-xs font-semibold text-[var(--ink)]"
                >
                  <option value="NEWS">NEWS (Berita Budaya)</option>
                  <option value="EVENT">EVENT (Agenda Event)</option>
                  <option value="GALLERY">GALLERY (Galeri Kegiatan)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[var(--ink)]">
                  Tanggal Event (Opsional)
                </label>
                <input
                  type="date"
                  value={postEventDate}
                  onChange={(e) => setPostEventDate(e.target.value)}
                  className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3 py-2 font-mono-tech text-xs text-[var(--ink)]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[var(--ink)]">Judul Konten</label>
              <input
                type="text"
                required
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder="Judul berita, agenda event, atau dokumentasi galeri"
                className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2 text-sm text-[var(--ink)]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[var(--ink)]">Isi Narasi</label>
              <textarea
                rows={4}
                required
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2 text-sm text-[var(--ink)]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[var(--ink)]">
                Foto Dokumentasi (URL atau Upload Kompresi WebP)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={postImage}
                  onChange={(e) => setPostImage(e.target.value)}
                  placeholder="https://... atau upload file"
                  className="flex-1 rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3 py-2 text-xs text-[var(--ink)]"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]">
                  <UploadSimple size={15} />
                  <span>WebP</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleWebpFile(e, setPostImage)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-xs font-semibold text-white"
            >
              <Plus size={16} weight="bold" />
              <span>{postId ? "Simpan Perubahan Konten" : "Terbitkan Konten Budaya"}</span>
            </button>
          </form>

          {/* Major Golden Column (61.8%): Post List */}
          <div className="space-y-3">
            {initialPosts.map((post) => (
              <div
                key={post.id}
                className="flex flex-col justify-between gap-4 rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-white">
                      {post.category}
                    </span>
                    {post.event_date && (
                      <span className="font-mono-tech text-xs text-[var(--muted)]">
                        {post.event_date}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display mt-1 text-base font-bold text-[var(--ink)]">
                    {post.title}
                  </h3>
                  <p className="line-clamp-2 text-xs text-[var(--muted)]">{post.content}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => editPost(post)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--ground)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
                  >
                    <PencilSimple size={14} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      callAdminApi(
                        { action: "delete_post", id: post.id },
                        "Konten budaya berhasil dihapus."
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payment Proof Lightbox Modal */}
      {proofModal && (
        <div
          onClick={() => setProofModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg overflow-hidden rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-4"
          >
            <img
              src={proofModal}
              alt="Bukti Pembayaran"
              className="max-h-[75vh] w-full rounded-[2px] object-contain"
            />
            <button
              type="button"
              onClick={() => setProofModal(null)}
              className="mt-4 w-full cursor-pointer rounded-full bg-[var(--accent)] py-2.5 text-xs font-semibold text-white"
            >
              Tutup Pratinjau
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
