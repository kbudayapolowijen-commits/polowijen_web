"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarBlank, Check, WhatsappLogo, XCircle } from "@phosphor-icons/react";
import { getAllowedVisitTimes } from "@/core/booking/rules";
import type { SiteSettings } from "@/core/booking/types";
import { formatDateId, todayWibYmd } from "@/shared/format";

function nextDayWib(): string {
  const [y, m, d] = todayWibYmd().split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

export function VisitorBookingActions({
  bookingCode,
  visitDate,
  visitTime = "10:00",
  packageSlug,
  status,
  settings,
  compact = false,
}: {
  bookingCode: string;
  visitDate: string;
  visitTime?: string;
  packageSlug?: string;
  status: string;
  settings: SiteSettings;
  compact?: boolean;
}) {
  const router = useRouter();
  const isMutable = ["PENDING_PAYMENT", "WAITING_VERIFICATION", "PAYMENT_REVIEW", "PARTIAL_PAYMENT", "PARTIAL_HOLD"].includes(status);
  const allowedTimes = getAllowedVisitTimes(packageSlug);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const [nextDate, setNextDate] = useState(visitDate);
  const [nextTime, setNextTime] = useState(
    allowedTimes.includes(visitTime) ? visitTime : allowedTimes[0] ?? "10:00"
  );
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const minDate = nextDayWib();

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reschedule",
          bookingCode,
          visitDate: nextDate,
          visitTime: nextTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(`Error: ${data.error || "Gagal mengubah jadwal kunjungan."}`);
        return;
      }
      setFeedback(
        `Jadwal berhasil dipindahkan ke ${formatDateId(data.booking.visit_date)} pukul ${data.booking.visit_time || nextTime} WIB.`
      );
      setRescheduleOpen(false);
      router.refresh();
    } catch {
      setFeedback("Error: Gagal menghubungi server reservasi.");
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cancel",
          bookingCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(`Error: ${data.error || "Gagal membatalkan reservasi."}`);
        return;
      }
      setFeedback("Reservasi berhasil dibatalkan. Slot tanggal kini terbuka untuk grup lain.");
      setCancelConfirm(false);
      router.refresh();
    } catch {
      setFeedback("Error: Gagal menghubungi server reservasi.");
    } finally {
      setBusy(false);
    }
  };

  if (!isMutable) {
    if (compact) return null;
    if (status === "CANCELLED") {
      return (
        <div className="a-card p-5 text-xs text-[var(--muted)]">
          Reservasi ini berstatus <strong className="text-[var(--ink)]">Dibatalkan</strong>. Anda dapat
          membuat jadwal baru kapan saja melalui menu Buat Reservasi.
        </div>
      );
    }

    const waChange = encodeURIComponent(
      `Halo Admin KBP, saya ingin berkonsultasi mengenai perubahan jadwal untuk booking ${bookingCode} (${formatDateId(visitDate)} · ${visitTime} WIB).`
    );
    return (
      <div className="a-card p-5">
        <p className="text-xs font-semibold text-[var(--ink)]">
          Butuh penyesuaian setelah terkonfirmasi?
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
          Karena jadwal telah dikunci resmi oleh pengelola, pengajuan pindah tanggal atau perubahan peserta
          dilayani langsung melalui WhatsApp Admin.
        </p>
        <a
          href={`https://wa.me/${settings.whatsapp_number}?text=${waChange}`}
          target="_blank"
          rel="noopener noreferrer"
          className="a-btn a-btn-ghost mt-3 !py-2 text-xs"
        >
          <WhatsappLogo size={15} weight="fill" className="text-[var(--jade)]" />
          Hubungi {settings.whatsapp_label}
        </a>
      </div>
    );
  }

  return (
    <div className={compact ? "w-full" : "a-card p-5"}>
      {!compact && (
        <div className="mb-3">
          <h3 className="a-display text-sm text-[var(--ink)]">Kelola Jadwal Mandiri</h3>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Selama belum divalidasi admin, Anda dapat memindahkan tanggal/jam atau membatalkan pesanan.
          </p>
        </div>
      )}

      {feedback && (
        <div
          className={`mb-3 rounded border px-3 py-2 text-xs font-medium ${
            feedback.startsWith("Error:")
              ? "border-[#9f2d20]/35 bg-[#fdf2f0] text-[#7f1d1d]"
              : "border-[var(--jade)]/35 bg-[#e7eee0] text-[#40592f]"
          }`}
        >
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setRescheduleOpen((v) => !v);
            setCancelConfirm(false);
          }}
          className="a-btn a-btn-ghost !py-1.5 text-xs"
        >
          <CalendarBlank size={14} /> Ubah Jadwal
        </button>

        {!["PARTIAL_PAYMENT", "PARTIAL_HOLD"].includes(status) && (!cancelConfirm ? (
          <button
            type="button"
            onClick={() => {
              setCancelConfirm(true);
              setRescheduleOpen(false);
            }}
            className="a-btn a-btn-ghost !border-[#9f2d20]/30 !py-1.5 text-xs !text-[#9f2d20] hover:!bg-[#fdf2f0]"
          >
            <XCircle size={14} /> Batalkan Pesanan
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2 rounded border border-[#9f2d20]/35 bg-[#fdf2f0] px-3 py-1.5">
            <span className="text-xs font-medium text-[#7f1d1d]">Yakin batalkan?</span>
            <button
              type="button"
              disabled={busy}
              onClick={handleCancel}
              className="a-btn !border-[#9f2d20] !bg-[#9f2d20] !px-2.5 !py-1 text-[11px]"
            >
              {busy ? "Memproses..." : "Ya, Batalkan"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setCancelConfirm(false)}
              className="text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
            >
              Batal
            </button>
          </div>
        ))}
      </div>

      {rescheduleOpen && (
        <form
          onSubmit={handleReschedule}
          className="mt-3 flex flex-wrap items-center gap-2 rounded border border-[var(--line)] bg-[var(--surface-2)] p-3"
        >
          <input
            type="date"
            required
            min={minDate}
            value={nextDate}
            onChange={(e) => setNextDate(e.target.value)}
            aria-label="Tanggal kunjungan baru"
            className="a-field !w-auto font-mono text-xs"
          />
          <select
            value={nextTime}
            onChange={(e) => setNextTime(e.target.value)}
            aria-label="Jam kunjungan baru"
            className="a-field !w-auto font-mono text-xs"
          >
            {allowedTimes.map((slot) => (
              <option key={slot} value={slot}>
                {slot} WIB
              </option>
            ))}
          </select>
          <button type="submit" disabled={busy} className="a-btn !py-1.5 text-xs">
            <Check size={13} weight="bold" /> {busy ? "Menyimpan..." : "Simpan Jadwal Baru"}
          </button>
          <button
            type="button"
            onClick={() => setRescheduleOpen(false)}
            className="text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
          >
            Tutup
          </button>
        </form>
      )}
    </div>
  );
}
