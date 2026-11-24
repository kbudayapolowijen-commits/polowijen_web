"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, UploadSimple } from "@phosphor-icons/react";
import type { AdminPackage } from "@/core/package/types";
import { compressImageToWebp } from "@/shared/image-compress";

export function PackageEditor({ initial }: { initial: AdminPackage | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: initial?.name || "",
    slug: initial?.slug || "",
    tagline: initial?.tagline || "",
    description: initial?.description || "",
    priceType: initial?.price_type || "PER_PERSON",
    price: initial?.price || 45000,
    minPax: initial?.min_pax || 10,
    maxPax: initial?.max_pax || 30,
    facilities: initial?.facilities.join("\n") || "",
    imageWebp: initial?.image_webp || "/images/paket-edukasi.webp",
  });
  const [active, setActive] = useState(initial?.is_active ?? true);

  const set = (key: keyof typeof form, value: string | number) =>
    setForm((f) => ({ ...f, [key]: value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_package",
          id: initial?.id || null,
          slug: form.slug || undefined,
          name: form.name,
          tagline: form.tagline,
          description: form.description,
          priceType: form.priceType,
          price: Number(form.price),
          minPax: Number(form.minPax),
          maxPax: Number(form.maxPax),
          facilities: form.facilities,
          imageWebp: form.imageWebp,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(`Error: ${data.error || "Gagal menyimpan paket."}`);
        return;
      }
      setFeedback("Perubahan paket tersimpan.");
      router.refresh();
      if (!initial && data.package?.slug) router.push(`/admin/paket/${data.package.slug}`);
    } catch {
      setFeedback("Error: Gagal menghubungi server admin.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async () => {
    if (!initial) return;
    setBusy(true);
    try {
      await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_package",
          id: initial.id,
          isActive: !active,
        }),
      });
      setActive(!active);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="grid gap-4 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        <div className="a-card p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
            <h2 className="a-display text-sm text-[var(--ink)]">Informasi Utama &amp; Filosofi</h2>
            <span className="a-label">MODUL 01</span>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="a-label">Nama paket budaya</span>
              <input
                required
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                className="a-field mt-1.5"
              />
            </label>
            <label className="block">
              <span className="a-label">Slug URL</span>
              <input
                value={form.slug}
                onChange={(e) => set("slug", e.target.value)}
                placeholder="otomatis dari nama"
                className="a-field mt-1.5 font-mono"
              />
            </label>
            <label className="block">
              <span className="a-label">Tagline</span>
              <input
                required
                value={form.tagline}
                onChange={(e) => set("tagline", e.target.value)}
                className="a-field mt-1.5"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="a-label">Deskripsi narasi &amp; silabus</span>
              <textarea
                required
                rows={5}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                className="a-field mt-1.5 resize-y"
              />
            </label>
          </div>
        </div>

        <div className="a-card p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
            <h2 className="a-display text-sm text-[var(--ink)]">Rincian Logistik &amp; Fasilitas</h2>
            <span className="a-label">MODUL 03</span>
          </div>
          <label className="mt-4 block">
            <span className="a-label">Fasilitas (1 baris per item)</span>
            <textarea
              required
              rows={5}
              value={form.facilities}
              onChange={(e) => set("facilities", e.target.value)}
              className="a-field mt-1.5 resize-y"
            />
          </label>
          <label className="mt-4 block">
            <span className="a-label">Foto paket (URL atau unggah WebP &lt;80 KB)</span>
            <div className="mt-1.5 flex gap-2">
              <input
                value={form.imageWebp}
                onChange={(e) => set("imageWebp", e.target.value)}
                className="a-field font-mono text-xs"
              />
              <label className="a-btn a-btn-ghost shrink-0 cursor-pointer">
                <UploadSimple size={14} />
                <span className="hidden sm:inline">Unggah</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) set("imageWebp", await compressImageToWebp(file, 960, 75 * 1024));
                  }}
                />
              </label>
            </div>
          </label>
        </div>
      </div>

      <div className="space-y-4 lg:col-span-5">
        <div className="a-card p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
            <h2 className="a-display text-sm text-[var(--ink)]">Biaya &amp; Kuota Rombongan</h2>
            <span className="a-label">MODUL 02</span>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="a-label">Tipe tarif</span>
              <select
                value={form.priceType}
                onChange={(e) => set("priceType", e.target.value)}
                className="a-field mt-1.5"
              >
                <option value="PER_PERSON">PER_PERSON</option>
                <option value="PER_GROUP">PER_GROUP</option>
              </select>
            </label>
            <label className="block">
              <span className="a-label">Harga (Rp)</span>
              <input
                type="number"
                required
                min={1000}
                value={form.price}
                onChange={(e) => set("price", Number(e.target.value))}
                className="a-field mt-1.5 font-mono"
              />
            </label>
            <label className="block">
              <span className="a-label">Min. pax</span>
              <input
                type="number"
                required
                min={10}
                max={30}
                value={form.minPax}
                onChange={(e) => set("minPax", Number(e.target.value))}
                className="a-field mt-1.5 font-mono"
              />
            </label>
            <label className="block">
              <span className="a-label">Maks. pax</span>
              <input
                type="number"
                required
                min={10}
                max={30}
                value={form.maxPax}
                onChange={(e) => set("maxPax", Number(e.target.value))}
                className="a-field mt-1.5 font-mono"
              />
            </label>
          </div>
          <p className="mt-3 border-t border-[var(--line)] pt-3 text-[0.65rem] text-[var(--muted)]">
            Kuota mengikuti aturan sanggar: 10–30 peserta dan satu grup per hari.
          </p>
        </div>

        <div className="a-card p-4 sm:p-5">
          <span className="a-label">Status tayang</span>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[var(--ink)]">
                {active ? "Aktif Publik" : "Draft (Tersembunyi)"}
              </p>
              <p className="mt-1 text-[0.65rem] text-[var(--muted)]">
                {initial ? "Perubahan langsung tercermin di reservation." : "Aktif setelah disimpan."}
              </p>
            </div>
            <button
              type="button"
              disabled={!initial || busy}
              onClick={toggle}
              aria-label="Ubah status tayang"
              className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${
                active ? "justify-end bg-[var(--jade)]" : "justify-start bg-[var(--surface-4)]"
              } disabled:opacity-40`}
            >
              <span className="h-5 w-5 rounded-full bg-[var(--ink)]" />
            </button>
          </div>
        </div>

        {feedback && (
          <div className="a-card border-[var(--accent)] px-4 py-3 text-[0.7rem] text-[var(--accent-soft)]">
            {feedback}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={busy} className="a-btn flex-1">
            <Check size={14} /> {initial ? "Simpan Perubahan" : "Tambah Paket Budaya"}
          </button>
          {initial && (
            <a
              href={`/book/${initial.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="a-btn a-btn-ghost"
            >
              <Eye size={14} /> Pratinjau
            </a>
          )}
        </div>
      </div>
    </form>
  );
}
