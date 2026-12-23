"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "@phosphor-icons/react";
import { getAllowedVisitTimes } from "@/core/booking/rules";

export function BookingOpsPanel({
  bookingId,
  initialVisitDate,
  initialVisitTime = "10:00",
  initialPaymentMethod = "BANK_TRANSFER",
  packageSlug,
  initialStatus,
  initialGuideName,
  initialAdminNotes,
  paymentManaged = false,
}: {
  bookingId: number;
  initialVisitDate: string;
  initialVisitTime?: string;
  initialPaymentMethod?: string;
  packageSlug?: string;
  initialStatus: string;
  initialGuideName: string | null;
  initialAdminNotes: string | null;
  paymentManaged?: boolean;
}) {
  const router = useRouter();
  const allowedTimes = getAllowedVisitTimes(packageSlug);
  const [visitDate, setVisitDate] = useState(initialVisitDate.slice(0, 10));
  const [visitTime, setVisitTime] = useState(
    allowedTimes.includes(initialVisitTime) ? initialVisitTime : allowedTimes[0] ?? "10:00"
  );
  const [paymentMethod, setPaymentMethod] = useState(
    initialPaymentMethod === "QRIS" ? "QRIS" : "BANK_TRANSFER"
  );
  const [status, setStatus] = useState(initialStatus);
  const [guideName, setGuideName] = useState(initialGuideName || "");
  const [adminNotes, setAdminNotes] = useState(initialAdminNotes || "");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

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
          status: paymentManaged ? undefined : status,
          visitDate: visitDate !== initialVisitDate.slice(0, 10) ? visitDate : undefined,
          visitTime,
          paymentMethod,
          guideName,
          adminNotes,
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
          <span className="a-label">Jam Kunjungan</span>
          <select
            value={visitTime}
            onChange={(e) => setVisitTime(e.target.value)}
            className="a-field mt-1.5 font-mono"
          >
            {allowedTimes.map((slot) => (
              <option key={slot} value={slot}>
                {slot} WIB
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="a-label">Metode Pembayaran (100%)</span>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="a-field mt-1.5"
          >
            <option value="BANK_TRANSFER">Transfer Bank</option>
            <option value="QRIS">QRIS</option>
          </select>
        </label>

        {!paymentManaged && <label className="block">
          <span className="a-label">Status Kunjungan</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="a-field mt-1.5"
          >
            <option value="WAITING_VERIFICATION">Menunggu Validasi</option>
            <option value="PENDING_PAYMENT">Menunggu Pembayaran</option>
            <option value="CONFIRMED">Terkonfirmasi (Terkunci)</option>
            <option value="COMPLETED">Selesai Berkunjung</option>
            <option value="CANCELLED">Dibatalkan</option>
          </select>
        </label>}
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
