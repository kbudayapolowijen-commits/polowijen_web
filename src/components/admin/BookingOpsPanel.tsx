"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "@phosphor-icons/react";
import { formatRupiah } from "@/shared/format";

export function BookingOpsPanel({
  bookingId,
  initialVisitDate,
  initialStatus,
  initialGuideName,
  initialAdminNotes,
  initialDpAmount,
  totalPrice,
  dpPercent = 50,
}: {
  bookingId: number;
  initialVisitDate: string;
  initialStatus: string;
  initialGuideName: string | null;
  initialAdminNotes: string | null;
  initialDpAmount: number;
  totalPrice: number;
  dpPercent?: number;
}) {
  const router = useRouter();
  const [visitDate, setVisitDate] = useState(initialVisitDate.slice(0, 10));
  const [status, setStatus] = useState(initialStatus);
  const [guideName, setGuideName] = useState(initialGuideName || "");
  const [adminNotes, setAdminNotes] = useState(initialAdminNotes || "");
  const [dpAmount, setDpAmount] = useState<number>(initialDpAmount || 0);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const recommendedDp = Math.round((totalPrice * dpPercent) / 100);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_booking_ops",
          bookingId,
          status,
          visitDate: visitDate !== initialVisitDate.slice(0, 10) ? visitDate : undefined,
          guideName,
          adminNotes,
          dpAmount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(`Error: ${data.error || "Gagal menyimpan data operasional."}`);
      } else {
        setFeedback("Data operasional & penjadwalan tersimpan.");
        router.refresh();
      }
    } catch {
      setFeedback("Error: Gagal menghubungi server admin.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4 p-4 sm:p-5">
      {feedback && (
        <div
          className={`rounded border px-3.5 py-2.5 text-xs font-medium ${
            feedback.startsWith("Error:")
              ? "border-[#9f2d20]/35 bg-[#fdf2f0] text-[#7f1d1d]"
              : "border-[var(--jade)]/35 bg-[#e7eee0] text-[#40592f]"
          }`}
        >
          {feedback}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="a-label">Tanggal Kunjungan (Reschedule)</span>
          <input
            type="date"
            required
            value={visitDate}
            onChange={(e) => setVisitDate(e.target.value)}
            className="a-field mt-1.5 font-mono"
          />
        </label>

        <label className="block">
          <span className="a-label">Status Kunjungan</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="a-field mt-1.5"
          >
            <option value="PENDING_PAYMENT">Menunggu DP</option>
            <option value="WAITING_VERIFICATION">Perlu Verifikasi</option>
            <option value="CONFIRMED">Terkonfirmasi (Terkunci)</option>
            <option value="COMPLETED">Selesai Berkunjung</option>
            <option value="CANCELLED">Dibatalkan</option>
          </select>
        </label>
      </div>

      <label className="block">
        <span className="a-label">Pemandu / PIC Sanggar Bertugas</span>
        <input
          type="text"
          value={guideName}
          onChange={(e) => setGuideName(e.target.value)}
          placeholder="Contoh: Ki Demang · Perajin Sanggar"
          className="a-field mt-1.5"
        />
      </label>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`dp-${bookingId}`} className="a-label">
            Nominal Pembayaran / DP Masuk (Rp)
          </label>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setDpAmount(recommendedDp)}
              className="cursor-pointer rounded border border-[var(--line)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
            >
              DP {dpPercent}% ({formatRupiah(recommendedDp)})
            </button>
            <button
              type="button"
              onClick={() => setDpAmount(totalPrice)}
              className="cursor-pointer rounded border border-[var(--line)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--jade)] hover:border-[var(--jade)]"
            >
              Lunas ({formatRupiah(totalPrice)})
            </button>
          </div>
        </div>
        <input
          id={`dp-${bookingId}`}
          type="number"
          min={0}
          step={5000}
          value={dpAmount}
          onChange={(e) => setDpAmount(Number(e.target.value))}
          className="a-field mt-1.5 font-mono"
        />
      </div>

      <label className="block">
        <span className="a-label">Catatan Operasional Internal</span>
        <textarea
          rows={3}
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          placeholder="Kebutuhan konsumsi, perlengkapan topeng/batik, atau instruksi khusus hari-H"
          className="a-field mt-1.5 resize-y"
        />
      </label>

      <button type="submit" disabled={busy} className="a-btn w-full">
        <Check size={14} weight="bold" />
        {busy ? "Menyimpan..." : "Simpan Perubahan Operasional"}
      </button>
    </form>
  );
}
