"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCircle, Prohibit, WarningCircle } from "@phosphor-icons/react";

export function VerificationActions({
  bookingId,
  status,
  compact = false,
  canConfirm = true,
  canCancel = true,
}: {
  bookingId: number;
  status: string;
  compact?: boolean;
  canConfirm?: boolean;
  canCancel?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const update = async (nextStatus: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_booking_status",
          bookingId,
          status: nextStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(`Error: ${data.error || "Gagal memperbarui status."}`);
      } else {
        setFeedback(
          nextStatus === "CONFIRMED"
            ? "Pembayaran disahkan. Jadwal terkunci dan tiket diterbitkan."
            : nextStatus === "COMPLETED"
              ? "Kunjungan ditandai selesai."
              : nextStatus === "CANCELLED"
                ? "Transaksi ditolak. Tanggal kunjungan dibuka kembali."
                : "Status diperbarui ke Menunggu Validasi."
        );
        router.refresh();
      }
    } catch {
      setFeedback("Error: Gagal menghubungi server admin.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={compact ? "" : "space-y-3"}>
      {!compact && feedback && (
        <div
          className={`a-card px-4 py-3 text-[0.7rem] ${
            feedback.startsWith("Error:")
              ? "border-[#9f2d20]/40 bg-[#fdf2f0] text-[#7f1d1d]"
              : "border-[var(--accent)] text-[var(--ink)]"
          }`}
        >
          {feedback}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || !canConfirm || status === "CONFIRMED"}
          onClick={() => update("CONFIRMED")}
          className="a-btn a-btn-jade"
        >
          <Check size={14} weight="bold" /> Konfirmasi &amp; Kunci Kuota
        </button>
        <button
          type="button"
          disabled={busy || status !== "CONFIRMED"}
          onClick={() => update("COMPLETED")}
          className="a-btn"
        >
          <CheckCircle size={14} weight="bold" /> Selesai Berkunjung
        </button>
        <button
          type="button"
          disabled={busy || !canCancel || status === "CANCELLED"}
          onClick={() => update("CANCELLED")}
          className="a-btn a-btn-ghost !border-[var(--error)]/40 !text-[var(--error)]"
        >
          <Prohibit size={14} /> Tolak / Batalkan
        </button>
        {status !== "WAITING_VERIFICATION" && !["PAYMENT_REVIEW", "PARTIAL_PAYMENT", "PARTIAL_HOLD"].includes(status) && (
          <button
            type="button"
            disabled={busy}
            onClick={() => update("WAITING_VERIFICATION")}
            className="a-btn a-btn-ghost"
          >
            <WarningCircle size={14} /> Tandai Menunggu Validasi
          </button>
        )}
      </div>
      {compact && feedback && (
        <p className="mt-2 text-[0.65rem] text-[var(--accent)]">{feedback}</p>
      )}
    </div>
  );
}
