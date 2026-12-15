"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarPlus, CalendarX, CaretLeft, CaretRight, Trash } from "@phosphor-icons/react";
import type { AdminBooking, BlockedDateItem } from "@/core/booking/types";
import type { PackageItem } from "@/core/package/types";
import { AdminSection } from "@/components/admin/AdminFrame";
import { ManualBookingModal } from "@/components/admin/ManualBookingModal";

const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export function JadwalInteractiveClient({
  monthKey,
  monthLabel,
  prevMonth,
  nextMonth,
  firstWeekday,
  daysInMonth,
  today,
  activeBookings,
  blockedDates,
  packages,
}: {
  monthKey: string;
  monthLabel: string;
  prevMonth: string;
  nextMonth: string;
  firstWeekday: number;
  daysInMonth: number;
  today: string;
  activeBookings: AdminBooking[];
  blockedDates: BlockedDateItem[];
  packages: PackageItem[];
}) {
  const router = useRouter();
  const [selectedEmptyDate, setSelectedEmptyDate] = useState<string | null>(null);
  const [manualOpenForDate, setManualOpenForDate] = useState<string | null>(null);
  const [blockDateInput, setBlockDateInput] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [blockReason, setBlockReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const byDate = new Map(activeBookings.map((b) => [b.visit_date.slice(0, 10), b]));
  const blockedByDate = new Map(blockedDates.map((d) => [d.blocked_date.slice(0, 10), d]));

  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const handleAddBlock = async (dateStr: string, reasonText: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_blocked_date",
          blockedDate: dateStr,
          reason: reasonText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(`Error: ${data.error || "Gagal memblokir tanggal."}`);
        return;
      }
      setFeedback(`Tanggal ${dateStr} berhasil ditutup (${reasonText}).`);
      setBlockReason("");
      setSelectedEmptyDate(null);
      router.refresh();
    } catch {
      setFeedback("Error: Gagal menghubungi server admin.");
    } finally {
      setBusy(false);
    }
  };

  const handleUnblock = async (id: number, dateStr: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "remove_blocked_date", id }),
      });
      if (res.ok) {
        setFeedback(`Blokir tanggal ${dateStr} dibuka kembali.`);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <AdminSection
        title="Kalender Bulanan Interaktif"
        note={`Klik tanggal kosong untuk catat booking / blokir — ${monthLabel}`}
        action={
          <div className="flex items-center gap-1">
            <Link
              href={`/admin/jadwal?bulan=${prevMonth}`}
              aria-label="Bulan sebelumnya"
              className="flex h-7 w-7 items-center justify-center rounded border border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <CaretLeft size={13} />
            </Link>
            <span className="a-label px-2 !text-[var(--on-surface)]">{monthLabel}</span>
            <Link
              href={`/admin/jadwal?bulan=${nextMonth}`}
              aria-label="Bulan berikutnya"
              className="flex h-7 w-7 items-center justify-center rounded border border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <CaretRight size={13} />
            </Link>
          </div>
        }
      >
        <div className="grid grid-cols-7 gap-1.5 p-4 text-center sm:p-5">
          {DAYS.map((d) => (
            <span key={d} className="a-label mb-1 !text-[9px]">
              {d}
            </span>
          ))}
          {cells.map((day, i) => {
            if (!day) return <span key={i} className="aspect-square" />;
            const dateStr = `${monthKey}-${String(day).padStart(2, "0")}`;
            const booking = byDate.get(dateStr);
            const blocked = blockedByDate.get(dateStr);
            const isToday = dateStr === today;

            if (booking) {
              const confirmedTone =
                booking.status === "CONFIRMED" || booking.status === "COMPLETED";
              return (
                <Link
                  key={dateStr}
                  href={`/admin/jadwal/${booking.booking_code}`}
                  title={`${booking.institution_name} · ${booking.pax_count} pax (${booking.status})`}
                  className={`flex aspect-square items-center justify-center rounded text-[0.75rem] font-mono font-semibold transition-transform hover:scale-105 ${
                    confirmedTone
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[#f4e8df] text-[#8a4a2c]"
                  } ${isToday ? "outline outline-1 outline-offset-1 outline-[var(--ink)]" : ""}`}
                >
                  {day}
                </Link>
              );
            }

            if (blocked) {
              return (
                <button
                  key={dateStr}
                  type="button"
                  disabled={busy}
                  onClick={() => handleUnblock(blocked.id, dateStr)}
                  title={`Ditutup: ${blocked.reason} (Klik untuk buka blokir)`}
                  className="flex aspect-square cursor-pointer items-center justify-center rounded bg-[var(--ink)] text-[0.75rem] font-mono font-semibold text-white/90 hover:opacity-80"
                >
                  {day}
                </button>
              );
            }

            const isSelected = selectedEmptyDate === dateStr;
            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => {
                  setSelectedEmptyDate(isSelected ? null : dateStr);
                  setBlockDateInput(dateStr);
                }}
                title={`Slot kosong ${dateStr} — klik untuk aksi`}
                className={`flex aspect-square cursor-pointer items-center justify-center rounded border text-[0.75rem] font-mono transition-colors ${
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--surface-3)] font-bold text-[var(--ink)]"
                    : "border-transparent text-[var(--muted)] hover:border-[var(--line)] hover:bg-[var(--surface-2)]"
                } ${isToday ? "outline outline-1 outline-offset-1 outline-[var(--accent)]" : ""}`}
              >
                {day}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--line)] px-4 py-3 sm:px-5">
          {[
            ["bg-[var(--accent)]", "Terkunci / Selesai"],
            ["bg-[#f4e8df]", "Menunggu Validasi / Pembayaran"],
            ["bg-[var(--ink)]", "Diblokir Admin (Klik untuk buka)"],
          ].map(([cls, label]) => (
            <span key={label} className="flex items-center gap-1.5 text-[0.65rem] text-[var(--muted)]">
              <span className={`h-2.5 w-2.5 rounded-sm ${cls}`} /> {label}
            </span>
          ))}
        </div>

        {selectedEmptyDate && (
          <div className="border-t border-[var(--line)] bg-[var(--surface-2)] px-4 py-3.5 sm:px-5">
            <p className="font-mono text-xs font-semibold text-[var(--ink)]">
              Slot kosong dipilih: {selectedEmptyDate}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setManualOpenForDate(selectedEmptyDate)}
                className="a-btn !py-1.5 text-xs"
              >
                <CalendarPlus size={13} /> Catat Booking di Tanggal Ini
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  handleAddBlock(
                    selectedEmptyDate,
                    blockReason.trim() || "Tutup sementara / acara sanggar"
                  )
                }
                className="a-btn a-btn-ghost !py-1.5 text-xs"
              >
                <CalendarX size={13} /> Blokir Tanggal Ini
              </button>
            </div>
          </div>
        )}
      </AdminSection>

      {/* Blocked Dates Manager */}
      <AdminSection title="Tutup / Blokir Tanggal" note="Hari libur, ritual adat internal, atau perawatan sanggar">
        <div className="p-4 sm:p-5">
          {feedback && (
            <div
              className={`mb-4 rounded border px-3 py-2 text-xs font-medium ${
                feedback.startsWith("Error:")
                  ? "border-[#9f2d20]/35 bg-[#fdf2f0] text-[#7f1d1d]"
                  : "border-[var(--jade)]/35 bg-[#e7eee0] text-[#40592f]"
              }`}
            >
              {feedback}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAddBlock(blockDateInput, blockReason);
            }}
            className="grid gap-3 sm:grid-cols-12"
          >
            <input
              type="date"
              required
              value={blockDateInput}
              onChange={(e) => setBlockDateInput(e.target.value)}
              aria-label="Tanggal yang diblokir"
              className="a-field font-mono sm:col-span-4"
            />
            <input
              type="text"
              required
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Alasan (contoh: Selamatan Desa / Libur Lebaran)"
              aria-label="Alasan pemblokiran tanggal"
              className="a-field sm:col-span-5"
            />
            <button type="submit" disabled={busy} className="a-btn sm:col-span-3">
              <CalendarX size={14} /> Blokir
            </button>
          </form>

          {blockedDates.length > 0 && (
            <ul className="mt-4 divide-y divide-[var(--line)] border-t border-[var(--line)] pt-2">
              {blockedDates.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-[var(--ink)]">
                      {d.blocked_date}
                    </span>
                    <span className="ml-2 text-[var(--muted)]">— {d.reason}</span>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleUnblock(d.id, d.blocked_date)}
                    aria-label={`Buka blokir ${d.blocked_date}`}
                    className="cursor-pointer rounded p-1 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[#9f2d20]"
                  >
                    <Trash size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </AdminSection>

      {manualOpenForDate && (
        <ManualBookingModal
          packages={packages}
          defaultDate={manualOpenForDate}
          externalOpen={true}
          onExternalClose={() => setManualOpenForDate(null)}
        />
      )}
    </div>
  );
}
