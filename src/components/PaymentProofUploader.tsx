"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
  proofs = [],
  totalPrice = 0,
  confirmedAmount = 0,
  holdExpiresAt = null,
  refundRequestedAt = null,
  canRequestRefund = false,
}: {
  bookingCode: string;
  existingProof: string | null;
  status: string;
  proofs?: { id: number; detected_amount: number | null; confirmed_amount: number | null; verification_status: string; verification_reason: string }[];
  totalPrice?: number;
  confirmedAmount?: number;
  holdExpiresAt?: string | null;
  refundRequestedAt?: string | null;
  canRequestRefund?: boolean;
}) {
  const router = useRouter();
  const [preview, setPreview] = useState<string | null>(
    proofs.length ? `/api/bookings/proofs/${proofs.at(-1)?.id}?code=${encodeURIComponent(bookingCode)}` : existingProof
  );
  const [sizeKb, setSizeKb] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refundBusy, setRefundBusy] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    setMessage(null);

    try {
      const compressedWebp = await compressImageToWebp(file);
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
        setMessage(`Bukti tambahan dicatat. ${data.proof?.verification_reason || "Admin akan memeriksa dana yang masuk."}`);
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

  const canUpload = !refundRequestedAt && ["PENDING_PAYMENT", "WAITING_VERIFICATION", "PAYMENT_REVIEW", "PARTIAL_PAYMENT", "PARTIAL_HOLD"].includes(status);
  const remaining = Math.max(0, totalPrice - confirmedAmount);

  const requestRefund = async () => {
    setRefundBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/bookings", { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request_refund", bookingCode }) });
      const data = await response.json();
      if (!response.ok) setError(data.error || "Gagal mencatat permintaan pengembalian dana.");
      else { setMessage("Permintaan pengembalian dana dicatat. Admin akan menghubungi Anda melalui WhatsApp."); router.refresh(); }
    } catch { setError("Gagal menghubungi server."); }
    finally { setRefundBusy(false); }
  };

  return (
    <div className="rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-display text-base font-bold text-[var(--ink)]">
            Unggah Bukti Pembayaran Kunjungan
          </h3>
          <p className="text-xs text-[var(--muted)]">
            WebP, PNG, JPG, atau JPEG · otomatis dikompresi agar tulisan tetap terbaca.
          </p>
        </div>
        {sizeKb && (
          <span className="rounded-full border border-[var(--line)] bg-[var(--ground)] px-3 py-1 font-mono-tech text-[11px] text-[var(--jade)]">
            WebP • {sizeKb} KB
          </span>
        )}
      </div>

      {totalPrice > 0 && <div className="mb-4 rounded border border-[var(--line)] bg-[var(--ground)] p-3 text-xs">
        <p>Tagihan: Rp{totalPrice.toLocaleString("id-ID")} · Dana disahkan: Rp{confirmedAmount.toLocaleString("id-ID")}</p>
        <p className="mt-1 font-semibold">Sisa: Rp{remaining.toLocaleString("id-ID")}</p>
        {holdExpiresAt && <p className="mt-1">Tanggal ditahan sampai {new Date(holdExpiresAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB.</p>}
        {status === "PARTIAL_PAYMENT" && <p className="mt-1">Penahanan telah berakhir atau belum dimulai. Pelunasan memerlukan tanggal yang masih tersedia.</p>}
      </div>}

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

      {proofs.length > 0 && <div className="mb-4 space-y-2">
        {proofs.map((proof, index) => <div key={proof.id} className="rounded border border-[var(--line)] p-3 text-xs">
          <p className="font-semibold">Bukti {index + 1} · {proof.verification_status}</p>
          <p className="mt-1 text-[var(--muted)]">{proof.verification_reason}</p>
          <p className="mt-1">OCR: {proof.detected_amount === null ? "belum terbaca" : `Rp${proof.detected_amount.toLocaleString("id-ID")}`} · Dana disahkan: {proof.confirmed_amount === null ? "menunggu admin" : `Rp${proof.confirmed_amount.toLocaleString("id-ID")}`}</p>
        </div>)}
      </div>}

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
                  ? "Unggah Bukti Pembayaran Tambahan"
                  : "Pilih & Upload Foto Bukti Pembayaran"}
              </span>
            </>
          )}
          <input
            type="file"
            accept="image/webp,image/png,image/jpeg,.jpg,.jpeg"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      ) : (
        <div className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-4 py-3 text-center text-xs text-[var(--muted)]">
          {refundRequestedAt
            ? "Permintaan pengembalian dana sedang ditangani admin."
            : status === "CANCELLED"
            ? "Reservasi dibatalkan — unggah bukti pembayaran ditutup."
            : "Pembayaran telah divalidasi & jadwal selesai dikunci."}
        </div>
      )}
      {canRequestRefund && !refundRequestedAt && ["PAYMENT_REVIEW", "PARTIAL_PAYMENT", "PARTIAL_HOLD"].includes(status) &&
        <button type="button" disabled={refundBusy} onClick={requestRefund}
          className="mt-3 w-full rounded-full border border-[var(--line)] px-4 py-3 text-xs font-semibold text-[var(--ink)]">
          {refundBusy ? "Mengirim permintaan..." : "Minta Pengembalian Dana"}
        </button>}
      {!canRequestRefund && !refundRequestedAt && ["PAYMENT_REVIEW", "PARTIAL_PAYMENT", "PARTIAL_HOLD"].includes(status) &&
        <p className="mt-3 text-center text-xs text-[var(--muted)]">
          <Link href="/auth" className="font-semibold text-[var(--accent)] underline">Masuk dengan email koordinator</Link> untuk meminta pengembalian dana.
        </p>}
    </div>
  );
}
