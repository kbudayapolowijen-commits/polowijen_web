"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  CloudArrowUp,
  ImageSquare,
  SpinnerGap,
} from "@phosphor-icons/react";
import { compressImageToWebp } from "@/shared/image-compress";

export function PaymentProofUploader({
  bookingCode,
  existingProof,
  status,
}: {
  bookingCode: string;
  existingProof: string | null;
  status: string;
}) {
  const router = useRouter();
  const [preview, setPreview] = useState<string | null>(existingProof);
  const [sizeKb, setSizeKb] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    setMessage(null);

    try {
      // Compress in browser to <80KB WebP data URI
      const compressedWebp = await compressImageToWebp(file, 960, 75 * 1024);
      const approxBytes = Math.round((compressedWebp.length * 3) / 4);
      setSizeKb(Math.round(approxBytes / 1024));
      setPreview(compressedWebp);

      const res = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingCode,
          paymentProofWebp: compressedWebp,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengunggah bukti pembayaran.");
      } else {
        setMessage(
          "Bukti pembayaran berhasil dikompresi (WebP) dan diunggah! Menunggu verifikasi Admin."
        );
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memproses gambar bukti bayar."
      );
    } finally {
      setUploading(false);
    }
  };

  const canUpload = status === "PENDING_PAYMENT" || status === "WAITING_VERIFICATION";

  return (
    <div className="rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-display text-base font-bold text-[var(--ink)]">
            Unggah Bukti Pembayaran Kunjungan
          </h3>
          <p className="text-xs text-[var(--muted)]">
            Kompresi WebP otomatis di browser (&lt; 80 KB) untuk verifikasi
            instan.
          </p>
        </div>
        {sizeKb && (
          <span className="rounded-full border border-[var(--line)] bg-[var(--ground)] px-3 py-1 font-mono-tech text-[11px] text-[var(--jade)]">
            WebP • {sizeKb} KB
          </span>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-[2px] border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
          {error}
        </div>
      )}

      {message && (
        <div className="mb-4 flex items-center gap-2 rounded-[2px] border border-[var(--jade)] bg-[var(--jade)]/15 p-3 text-xs font-medium text-[var(--ink)]">
          <CheckCircle size={18} weight="fill" className="text-[var(--jade)]" />
          <span>{message}</span>
        </div>
      )}

      {preview ? (
        <div className="mb-4 overflow-hidden rounded-[2px] border border-[var(--line)] bg-[var(--ground)]">
          <img
            src={preview}
            alt={`Bukti Pembayaran ${bookingCode}`}
            className="max-h-80 w-full object-contain"
          />
        </div>
      ) : (
        <div className="mb-4 flex flex-col items-center justify-center rounded-[2px] border border-dashed border-[var(--line)] bg-[var(--ground)] py-10 text-center">
          <ImageSquare size={36} className="mb-2 text-[var(--muted)]" />
          <p className="text-xs text-[var(--muted)]">
            Belum ada bukti transfer yang diunggah.
          </p>
        </div>
      )}

      {canUpload ? (
        <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-xs font-semibold text-white transition-transform active:scale-98">
          {uploading ? (
            <>
              <SpinnerGap size={18} className="animate-spin" />
              <span>Mengompresi ke WebP &amp; Mengunggah...</span>
            </>
          ) : (
            <>
              <CloudArrowUp size={18} weight="bold" />
              <span>
                {preview
                  ? "Ganti Foto Bukti Pembayaran"
                  : "Pilih & Upload Foto Bukti Pembayaran"}
              </span>
            </>
          )}
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      ) : (
        <div className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-4 py-3 text-center text-xs text-[var(--muted)]">
          {status === "CANCELLED"
            ? "Reservasi dibatalkan — unggah bukti pembayaran ditutup."
            : "Pembayaran telah diverifikasi & jadwal selesai dikunci."}
        </div>
      )}
    </div>
  );
}
