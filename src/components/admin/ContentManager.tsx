"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, PencilSimple, Plus, Trash, UploadSimple } from "@phosphor-icons/react";
import type { AdminPost, PostCategory } from "@/core/post/types";
import { compressImageToWebp } from "@/shared/image-compress";
import { AdminSection, EmptyState } from "@/components/admin/AdminFrame";

const CATEGORIES: Array<{ key: "ALL" | PostCategory; label: string }> = [
  { key: "ALL", label: "Semua" },
  { key: "NEWS", label: "Berita" },
  { key: "EVENT", label: "Agenda Event" },
  { key: "GALLERY", label: "Galeri" },
];

export function ContentManager({ initialPosts }: { initialPosts: AdminPost[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<"ALL" | PostCategory>("ALL");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [postId, setPostId] = useState<number | null>(null);
  const [category, setCategory] = useState<PostCategory>("NEWS");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [imageWebp, setImageWebp] = useState("");
  const [isPublished, setIsPublished] = useState(true);

  const resetForm = () => {
    setPostId(null);
    setCategory("NEWS");
    setTitle("");
    setContent("");
    setEventDate("");
    setImageWebp("");
    setIsPublished(true);
  };

  const startEdit = (post: AdminPost) => {
    setPostId(post.id);
    setCategory(post.category);
    setTitle(post.title);
    setContent(post.content);
    setEventDate(post.event_date ? post.event_date.slice(0, 10) : "");
    setImageWebp(post.image_webp);
    setIsPublished(post.is_published);
    setFeedback(null);
  };

  const callApi = async (payload: Record<string, unknown>, okMessage: string) => {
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
        setFeedback(`Error: ${data.error || "Gagal memproses konten."}`);
        return false;
      }
      setFeedback(okMessage);
      router.refresh();
      return true;
    } catch {
      setFeedback("Error: Gagal menghubungi server admin.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await callApi(
      {
        action: "upsert_post",
        id: postId,
        category,
        title,
        content,
        eventDate: eventDate || null,
        imageWebp,
        isPublished,
      },
      postId ? "Perubahan konten disimpan." : "Konten budaya baru diterbitkan."
    );
    if (ok) resetForm();
  };

  const shown =
    filter === "ALL" ? initialPosts : initialPosts.filter((p) => p.category === filter);

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`a-card px-4 py-3 text-xs font-medium ${
            feedback.startsWith("Error:")
              ? "border-[#9f2d20]/40 bg-[#fdf2f0] text-[#7f1d1d]"
              : "border-[var(--jade)]/40 bg-[#e7eee0] text-[#40592f]"
          }`}
        >
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <AdminSection
          title={postId ? "Edit Konten" : "Tambah Konten Baru"}
          note={postId ? "Perbarui narasi, kategori, atau foto dokumentasi" : "Berita, agenda, atau foto galeri"}
          className="lg:col-span-5"
          action={
            postId ? (
              <button type="button" onClick={resetForm} className="a-btn a-btn-ghost">
                Batal Edit
              </button>
            ) : undefined
          }
        >
          <form onSubmit={handleSave} className="space-y-4 p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="a-label">Kategori</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PostCategory)}
                  className="a-field mt-1.5"
                >
                  <option value="NEWS">NEWS (Berita)</option>
                  <option value="EVENT">EVENT (Agenda)</option>
                  <option value="GALLERY">GALLERY (Galeri)</option>
                </select>
              </label>

              <label className="block">
                <span className="a-label">Tanggal Event (Opsional)</span>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="a-field mt-1.5 font-mono"
                />
              </label>
            </div>

            <label className="block">
              <span className="a-label">Judul Publikasi</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Judul berita, agenda event, atau dokumentasi"
                className="a-field mt-1.5"
              />
            </label>

            <label className="block">
              <span className="a-label">Isi Narasi</span>
              <textarea
                rows={4}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tuliskan ringkasan kegiatan atau catatan budaya"
                className="a-field mt-1.5 resize-y"
              />
            </label>

            <label className="block">
              <span className="a-label">Foto Dokumentasi (URL atau WebP &lt;80 KB)</span>
              <div className="mt-1.5 flex gap-2">
                <input
                  type="text"
                  value={imageWebp}
                  onChange={(e) => setImageWebp(e.target.value)}
                  placeholder="/images/arsip-tari.webp atau upload"
                  className="a-field flex-1 font-mono text-xs"
                />
                <label className="a-btn a-btn-ghost shrink-0 cursor-pointer">
                  <UploadSimple size={14} />
                  <span>Unggah</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) setImageWebp(await compressImageToWebp(file, 960, 75 * 1024));
                    }}
                  />
                </label>
              </div>
            </label>

            <div className="flex items-center justify-between rounded border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5">
              <div>
                <p className="text-xs font-semibold text-[var(--ink)]">Status Publikasi</p>
                <p className="text-[0.65rem] text-[var(--muted)]">
                  {isPublished ? "Terbit langsung di situs publik" : "Simpan sebagai Draft internal"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPublished((v) => !v)}
                aria-label="Toggle publikasi konten"
                className={`flex h-7 w-12 cursor-pointer items-center rounded-full p-1 transition-colors ${
                  isPublished ? "justify-end bg-[var(--jade)]" : "justify-start bg-[var(--surface-3)]"
                }`}
              >
                <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
              </button>
            </div>

            <button type="submit" disabled={busy} className="a-btn w-full">
              {postId ? <Check size={14} weight="bold" /> : <Plus size={14} weight="bold" />}
              {postId ? "Simpan Perubahan Konten" : "Terbitkan Konten"}
            </button>
          </form>
        </AdminSection>

        <AdminSection
          title="Daftar Publikasi"
          note={`${shown.length} konten ditampilkan`}
          className="lg:col-span-7"
          action={
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setFilter(c.key)}
                  className={`a-pill cursor-pointer ${
                    filter === c.key ? "a-pill--wait" : "a-pill--muted"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          }
        >
          {shown.length === 0 ? (
            <EmptyState>Belum ada konten untuk kategori ini.</EmptyState>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {shown.map((post) => (
                <article
                  key={post.id}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5"
                >
                  <div className="flex min-w-0 gap-3.5">
                    <div className="h-16 w-20 shrink-0 overflow-hidden rounded bg-[var(--surface-3)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.image_webp}
                        alt={post.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="a-pill a-pill--info">{post.category}</span>
                        <span
                          className={`a-pill ${post.is_published ? "a-pill--ok" : "a-pill--muted"}`}
                        >
                          {post.is_published ? "Terbit" : "Draft"}
                        </span>
                        {post.event_date && (
                          <span className="font-mono text-[0.65rem] text-[var(--muted)]">
                            {post.event_date}
                          </span>
                        )}
                      </div>
                      <h3 className="a-display mt-1.5 text-sm text-[var(--ink)]">{post.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--muted)]">{post.content}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        callApi(
                          { action: "toggle_post", id: post.id, isPublished: !post.is_published },
                          post.is_published ? "Konten dipindahkan ke Draft." : "Konten diterbitkan."
                        )
                      }
                      className="a-btn a-btn-ghost !px-2.5 !py-1.5 !text-[11px]"
                    >
                      {post.is_published ? "Jadikan Draft" : "Terbitkan"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => startEdit(post)}
                      className="a-btn a-btn-ghost !px-2.5 !py-1.5 !text-[11px]"
                    >
                      <PencilSimple size={13} /> Edit
                    </button>
                    {confirmDeleteId === post.id ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          const ok = await callApi(
                            { action: "delete_post", id: post.id },
                            "Konten berhasil dihapus."
                          );
                          if (ok) setConfirmDeleteId(null);
                        }}
                        className="a-btn !border-[#9f2d20] !bg-[#9f2d20] !px-2.5 !py-1.5 !text-[11px] !text-white"
                      >
                        Konfirmasi Hapus
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(post.id)}
                        aria-label={`Hapus ${post.title}`}
                        className="a-btn a-btn-ghost !border-[var(--error)]/40 !px-2.5 !py-1.5 !text-[var(--error)]"
                      >
                        <Trash size={13} />
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </AdminSection>
      </div>
    </div>
  );
}
