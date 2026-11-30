"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarCheck,
  CaretLeft,
  CaretRight,
  CheckCircle,
  Info,
  Lock,
  Minus,
  Plus,
  UsersThree,
} from "@phosphor-icons/react";
import { gsap, useGSAP } from "@/shared/gsap";
import { calculateTotalPrice } from "@/core/booking/rules";
import { formatDateId, formatRupiah, todayWibYmd } from "@/shared/format";
import type { BlockedDateItem, SiteSettings } from "@/core/booking/types";
import type { PackageItem } from "@/core/package/types";
import type { SessionUser } from "@/core/user/types";

const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const DAYS_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function addDaysYmd(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export function BookingFormClient({
  packages,
  initialSlug,
  bookedDates,
  blockedDates = [],
  user,
  settings,
  embedded = false,
}: {
  packages: PackageItem[];
  initialSlug?: string;
  bookedDates: string[];
  blockedDates?: BlockedDateItem[];
  user: SessionUser | null;
  settings?: SiteSettings;
  embedded?: boolean;
}) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-booking-panel]", {
        autoAlpha: 0,
        y: 20,
        duration: 0.6,
        stagger: 0.08,
        clearProps: "transform,visibility",
      });
    },
    { scope: rootRef }
  );

  const initialPkg =
    packages.find((p) => p.slug === initialSlug) || packages[0];

  const [selectedPkgId, setSelectedPkgId] = useState<number>(initialPkg.id);
  const selectedPkg =
    packages.find((p) => p.id === selectedPkgId) || initialPkg;

  const todayYmd = useMemo(() => todayWibYmd(), []);
  const minSelectableDate = useMemo(() => addDaysYmd(todayYmd, 1), [todayYmd]);
  const blockedMap = useMemo(
    () => new Map(blockedDates.map((d) => [d.blocked_date.slice(0, 10), d.reason])),
    [blockedDates]
  );
  const bookedSet = useMemo(() => new Set(bookedDates), [bookedDates]);

  const firstAvailableDate = useMemo(() => {
    for (let i = 1; i <= 90; i++) {
      const candidate = addDaysYmd(todayYmd, i);
      if (!bookedSet.has(candidate) && !blockedMap.has(candidate)) {
        return candidate;
      }
    }
    return minSelectableDate;
  }, [todayYmd, minSelectableDate, bookedSet, blockedMap]);

  const [visitDate, setVisitDate] = useState(firstAvailableDate);
  const [calendarMonth, setCalendarMonth] = useState(() => firstAvailableDate.slice(0, 7));

  const [paxCount, setPaxCount] = useState(() =>
    Math.min(Math.max(15, initialPkg.min_pax), initialPkg.max_pax)
  );
  const [institutionName, setInstitutionName] = useState(user?.default_institution || "");
  const [coordinatorName, setCoordinatorName] = useState(user?.name || "");
  const [coordinatorEmail, setCoordinatorEmail] = useState(user?.email || "");
  const [whatsappNumber, setWhatsappNumber] = useState(user?.phone || "");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [yy, mm] = calendarMonth.split("-").map(Number);
  const firstWeekday = (new Date(Date.UTC(yy, mm - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  const monthLabel = `${MONTHS_ID[mm - 1]} ${yy}`;
  const prevMonthKey = new Date(Date.UTC(yy, mm - 2, 1)).toISOString().slice(0, 7);
  const nextMonthKey = new Date(Date.UTC(yy, mm, 1)).toISOString().slice(0, 7);
  const currentMonthKey = todayYmd.slice(0, 7);

  const calendarCells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const clampPax = useMemo(
    () =>
      gsap.utils.pipe(
        gsap.utils.snap(1),
        gsap.utils.clamp(selectedPkg.min_pax, selectedPkg.max_pax)
      ),
    [selectedPkg.min_pax, selectedPkg.max_pax]
  );

  const handlePaxChange = (nextVal: number) => {
    setPaxCount(clampPax(nextVal));
  };

  const totalPrice = calculateTotalPrice(
    selectedPkg.price_type,
    selectedPkg.price,
    clampPax(paxCount),
    selectedPkg.min_pax,
    selectedPkg.max_pax
  );

  const dpPercent = settings?.dp_percent ?? 50;
  const dpEstimate = Math.round((totalPrice * dpPercent) / 100);
  const isSelectedDateUnavailable =
    visitDate < minSelectableDate || bookedSet.has(visitDate) || blockedMap.has(visitDate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (visitDate < minSelectableDate) {
      setError("Tanggal kunjungan minimal H+1 dari hari ini.");
      return;
    }
    if (blockedMap.has(visitDate)) {
      setError(
        `Tanggal ${visitDate} sedang ditutup (${blockedMap.get(visitDate)}). Silakan pilih tanggal lain.`
      );
      return;
    }
    if (bookedSet.has(visitDate)) {
      setError(
        "Tanggal yang dipilih sudah terisi oleh rombongan lain (Kuota 1 grup/hari). Silakan pilih tanggal yang tersedia."
      );
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: selectedPkg.id,
          visitDate,
          institutionName,
          coordinatorName,
          coordinatorEmail,
          whatsappNumber,
          paxCount: clampPax(paxCount),
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat reservasi.");
        setSubmitting(false);
        return;
      }

      router.push(`/booking/${encodeURIComponent(data.booking.booking_code)}`);
    } catch {
      setError("Gagal menghubungi server pemesanan.");
      setSubmitting(false);
    }
  };

  return (
    <div
      ref={rootRef}
      className={embedded ? "space-y-6" : "phi-container pt-26 pb-20"}
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          href={embedded ? "/my-bookings" : "/"}
          className={
            embedded
              ? "a-label inline-flex items-center gap-1.5 !text-[var(--accent)] hover:underline"
              : "inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
          }
        >
          <ArrowLeft size={14} weight="bold" />
          <span>{embedded ? "Kembali ke Ringkasan Pesanan" : "Kembali ke Katalog Budaya"}</span>
        </Link>

        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-1.5 font-mono-tech text-xs text-[var(--muted)]">
          <UsersThree size={16} className="text-[var(--accent)]" />
          <span>
            KUOTA: 1 GRUP / HARI ({selectedPkg.min_pax}–{selectedPkg.max_pax} PESERTA)
          </span>
        </div>
      </div>

      <div className={embedded ? "grid gap-6 xl:grid-cols-12" : "phi-grid-major-left"}>
        {/* Left column: Package Switcher & Calendar */}
        <div
          data-booking-panel
          className={embedded ? "flex flex-col gap-6 xl:col-span-7" : "flex flex-col gap-8"}
        >
          <div>
            <span className="font-mono-tech mb-2 block text-xs tracking-[0.16em] text-[var(--accent)] uppercase">
              LANGKAH 01 • PILIH PAKET &amp; TANGGAL KUNJUNGAN
            </span>
            <h1
              className={
                embedded
                  ? "a-display text-2xl text-[var(--ink)] sm:text-3xl"
                  : "font-display text-section-fluid font-extrabold text-[var(--ink)]"
              }
            >
              Reservasi Kunjungan Rombongan.
            </h1>
          </div>

          {/* Cultural Packages Selector */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {packages.map((pkg) => {
              const active = pkg.id === selectedPkg.id;
              const isPerPerson = pkg.price_type === "PER_PERSON";
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => {
                    setSelectedPkgId(pkg.id);
                    setPaxCount((prev) =>
                      Math.min(Math.max(prev, pkg.min_pax), pkg.max_pax)
                    );
                  }}
                  className={`flex cursor-pointer flex-col justify-between rounded-[4px] border p-4 text-left transition-all ${
                    active
                      ? "border-[var(--accent)] bg-[var(--surface)] ring-1 ring-[var(--accent)]"
                      : "border-[var(--line)] bg-[var(--surface)]/70 opacity-85 hover:opacity-100"
                  }`}
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-white ${
                          isPerPerson ? "bg-[var(--accent)]" : "bg-[var(--jade)]"
                        }`}
                      >
                        {isPerPerson ? "PER ORANG" : "PAKET GRUP"}
                      </span>
                      {active && (
                        <CheckCircle
                          size={18}
                          weight="fill"
                          className="text-[var(--accent)]"
                        />
                      )}
                    </div>
                    <h2 className="font-display text-base font-bold text-[var(--ink)]">
                      {pkg.name}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--muted)]">
                      {pkg.tagline}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-[var(--line)] pt-2.5 font-mono-tech text-xs font-bold text-[var(--ink)]">
                    {pkg.slug === "paket-hasta-karya" ? "Mulai " : ""}
                    {formatRupiah(pkg.price)}{" "}
                    <span className="font-normal text-[var(--muted)]">
                      {isPerPerson
                        ? `/ org (${pkg.min_pax}–${pkg.max_pax} org)`
                        : `/ grup (${pkg.min_pax}–${pkg.max_pax} org)`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Monthly Calendar Grid (Synced to bookings + blocked_dates in WIB) */}
          <div className="rounded-[4px] border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[var(--ink)]">
                  Kalender Ketersediaan (1 Grup / Hari)
                </h3>
                <p className="text-xs text-[var(--muted)]">
                  Pilih tanggal kosong mulai besok untuk mengunci jadwal kunjungan rombongan.
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={calendarMonth <= currentMonthKey}
                  onClick={() => setCalendarMonth(prevMonthKey)}
                  aria-label="Bulan sebelumnya"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[var(--line)] bg-[var(--ground)] text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <CaretLeft size={14} />
                </button>
                <span className="min-w-[110px] text-center font-mono-tech text-xs font-bold uppercase text-[var(--ink)]">
                  {monthLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setCalendarMonth(nextMonthKey)}
                  aria-label="Bulan berikutnya"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[var(--line)] bg-[var(--ground)] text-[var(--ink)]"
                >
                  <CaretRight size={14} />
                </button>
              </div>
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono-tech text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-[var(--jade)]">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--jade)]" />
                Tersedia
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--accent)]">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
                Dipilih
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
                <Lock size={12} />
                Terisi / Ditutup Sanggar
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center">
              {DAYS_ID.map((d) => (
                <span key={d} className="py-1 font-mono-tech text-[10px] font-semibold uppercase text-[var(--muted)]">
                  {d}
                </span>
              ))}
              {calendarCells.map((day, idx) => {
                if (!day) return <span key={idx} className="aspect-square" />;
                const dateStr = `${calendarMonth}-${String(day).padStart(2, "0")}`;
                const isPast = dateStr < minSelectableDate;
                const isBooked = bookedSet.has(dateStr);
                const blockReason = blockedMap.get(dateStr);
                const disabled = isPast || isBooked || Boolean(blockReason);
                const isSelected = visitDate === dateStr;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    disabled={disabled}
                    onClick={() => setVisitDate(dateStr)}
                    title={
                      blockReason
                        ? `Ditutup sanggar: ${blockReason}`
                        : isBooked
                          ? "Sudah terisi 1 grup"
                          : isPast
                            ? "Tidak tersedia (hari ini / sudah lewat)"
                            : `Pilih ${formatDateId(dateStr)}`
                    }
                    className={`flex aspect-square flex-col items-center justify-center rounded-[4px] border font-mono-tech text-xs transition-all ${
                      disabled
                        ? "cursor-not-allowed border-transparent bg-[var(--ground)]/70 text-[var(--muted)]/45 line-through"
                        : isSelected
                          ? "cursor-pointer border-[var(--accent)] bg-[var(--accent)] font-bold text-white shadow-sm"
                          : "cursor-pointer border-[var(--line)] bg-[var(--ground)] font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
                    }`}
                  >
                    <span>{day}</span>
                  </button>
                );
              })}
            </div>

            {/* Direct Date Input synced with calendar */}
            <div className="mt-5 flex flex-col gap-2 border-t border-[var(--line)] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <label
                htmlFor="custom-visit-date"
                className="text-xs font-semibold text-[var(--ink)]"
              >
                Tanggal terpilih ({formatDateId(visitDate)}):
              </label>
              <input
                id="custom-visit-date"
                type="date"
                value={visitDate}
                min={minSelectableDate}
                onChange={(e) => {
                  const next = e.target.value;
                  setVisitDate(next);
                  if (/^\d{4}-\d{2}/.test(next)) setCalendarMonth(next.slice(0, 7));
                }}
                className="rounded-[4px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2 font-mono-tech text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right column: Group Quota Calculator & Coordinator Form */}
        <div
          data-booking-panel
          className={embedded ? "xl:col-span-5" : undefined}
        >
          <form
            onSubmit={handleSubmit}
            className="phi-card-pad sticky top-20 rounded-[4px] border border-[var(--line)] bg-[var(--surface)]"
          >
            <div className="mb-5 flex items-center justify-between gap-2 border-b border-[var(--line)] pb-4">
              <div>
                <span className="font-mono-tech text-[11px] text-[var(--accent)] uppercase">
                  LANGKAH 02 • DATA ROMBONGAN
                </span>
                <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                  {selectedPkg.name}
                </h2>
              </div>
              <span className="rounded-full border border-[var(--line)] bg-[var(--ground)] px-3 py-1 font-mono-tech text-[11px] font-semibold text-[var(--ink)]">
                {user ? "Akun Terdaftar" : "Guest Booking"}
              </span>
            </div>

            {user && (!user.default_institution || !user.phone) && (
              <div className="mb-5 rounded-[4px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
                Simpan instansi &amp; WhatsApp default di{" "}
                <Link href="/my-bookings/profil" className="font-semibold text-[var(--accent)] underline">
                  Profil Akun
                </Link>{" "}
                agar formulir otomatis terisi.
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-[4px] border border-[#9f2d20]/35 bg-[#fdf2f0] p-3.5 text-xs font-medium text-[#7f1d1d]"
              >
                {error}
              </div>
            )}

            {/* Dynamic Pax Count Stepper */}
            <div className="mb-5 rounded-[4px] border border-[var(--line)] bg-[var(--ground)] p-4">
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="pax-slider"
                  className="text-xs font-semibold text-[var(--ink)]"
                >
                  Jumlah Peserta Rombongan
                </label>
                <span className="font-mono-tech text-sm font-bold text-[var(--accent)]">
                  {paxCount} Orang
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handlePaxChange(paxCount - 1)}
                  aria-label="Kurangi peserta"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]"
                >
                  <Minus size={14} weight="bold" />
                </button>
                <input
                  id="pax-slider"
                  type="range"
                  min={selectedPkg.min_pax}
                  max={selectedPkg.max_pax}
                  value={paxCount}
                  onChange={(e) => handlePaxChange(Number(e.target.value))}
                  className="flex-1 accent-[var(--accent)]"
                />
                <button
                  type="button"
                  onClick={() => handlePaxChange(paxCount + 1)}
                  aria-label="Tambah peserta"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]"
                >
                  <Plus size={14} weight="bold" />
                </button>
              </div>
              <p className="mt-2 font-mono-tech text-[11px] text-[var(--muted)]">
                Min. {selectedPkg.min_pax} orang — Maks. {selectedPkg.max_pax} orang per grup.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="inst-name" className="text-xs font-semibold text-[var(--ink)]">
                  Asal Instansi / Universitas / Sekolah
                </label>
                <input
                  id="inst-name"
                  type="text"
                  required
                  value={institutionName}
                  onChange={(e) => setInstitutionName(e.target.value)}
                  placeholder="Contoh: Jurusan Seni & Desain UM / SMAN 3 Malang"
                  className="rounded-[4px] border border-[var(--line)] bg-[var(--ground)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="coord-name" className="text-xs font-semibold text-[var(--ink)]">
                  Nama Koordinator Rombongan
                </label>
                <input
                  id="coord-name"
                  type="text"
                  required
                  value={coordinatorName}
                  onChange={(e) => setCoordinatorName(e.target.value)}
                  placeholder="Nama penanggung jawab grup"
                  className="rounded-[4px] border border-[var(--line)] bg-[var(--ground)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="coord-email" className="text-xs font-semibold text-[var(--ink)]">
                    Email Koordinator
                  </label>
                  <input
                    id="coord-email"
                    type="email"
                    required
                    value={coordinatorEmail}
                    onChange={(e) => setCoordinatorEmail(e.target.value)}
                    placeholder="koordinator@kampus.ac.id"
                    className="rounded-[4px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="coord-wa" className="text-xs font-semibold text-[var(--ink)]">
                    No. WhatsApp
                  </label>
                  <input
                    id="coord-wa"
                    type="tel"
                    required
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="081234567890"
                    className="rounded-[4px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="visit-notes" className="text-xs font-semibold text-[var(--ink)]">
                  Catatan Riset / Kebutuhan Khusus (Opsional)
                </label>
                <textarea
                  id="visit-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Fokus wawancara sejarah Topeng Malangan & Situs Sumur Windu"
                  className="rounded-[4px] border border-[var(--line)] bg-[var(--ground)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            {/* Live Mixed Pricing & Dynamic DP Summary Box */}
            <div className="mt-5 rounded-[4px] border border-[var(--line)] bg-[var(--ground)] p-4">
              <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                <span>Tanggal Kunjungan:</span>
                <span className="font-mono-tech font-bold text-[var(--ink)]">{visitDate}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-[var(--muted)]">
                <span>Skema Tarif:</span>
                <span className="font-mono-tech">
                  {selectedPkg.price_type === "PER_PERSON"
                    ? `${formatRupiah(selectedPkg.price)} × ${paxCount} orang`
                    : `${formatRupiah(selectedPkg.price)} (Tarif Tetap 1 Grup)`}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-[var(--muted)]">
                <span>Estimasi DP Pengikat ({dpPercent}%):</span>
                <span className="font-mono-tech font-semibold text-[var(--ink)]">
                  {formatRupiah(dpEstimate)}
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between border-t border-[var(--line)] pt-3">
                <span className="text-xs font-bold text-[var(--ink)] uppercase">
                  Total Biaya Kunjungan
                </span>
                <span className="font-display text-2xl font-extrabold text-[var(--accent)]">
                  {formatRupiah(totalPrice)}
                </span>
              </div>
              {settings && (
                <p className="mt-2 font-mono-tech text-[10px] text-[var(--muted)]">
                  Transfer ke {settings.bank_name} · {settings.bank_account} a.n. {settings.bank_holder}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || isSelectedDateUnavailable}
              className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-4 text-sm font-semibold text-white transition-transform active:scale-98 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarCheck size={19} weight="bold" />
              <span>
                {submitting
                  ? "Mengunci Jadwal & Membuat Kode Booking..."
                  : "Kunci Jadwal & Dapatkan Kode Booking"}
              </span>
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-center font-mono-tech text-[11px] text-[var(--muted)]">
              <Info size={14} className="text-[var(--accent)]" />
              <span>
                Tanpa biaya admin. Unggah bukti DP dilakukan pada langkah E-Ticket berikutnya.
              </span>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
