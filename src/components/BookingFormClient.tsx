"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle,
  Info,
  Lock,
  Minus,
  Plus,
  UsersThree,
} from "@phosphor-icons/react";
import { gsap, useGSAP } from "@/shared/gsap";
import { calculateTotalPrice } from "@/core/booking/rules";
import { formatRupiah } from "@/shared/format";
import type { PackageItem } from "@/core/package/types";
import type { SessionUser } from "@/core/user/types";

export function BookingFormClient({
  packages,
  initialSlug,
  bookedDates,
  user,
}: {
  packages: PackageItem[];
  initialSlug: string;
  bookedDates: string[];
  user: SessionUser | null;
}) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-booking-panel]", {
        autoAlpha: 0,
        y: 24,
        duration: 0.7,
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

  // Generate next 28 days for visual 1-group/day slot selection
  const upcomingDays = useMemo(() => {
    const days: { dateStr: string; label: string; dayName: string; isBooked: boolean }[] = [];
    const base = new Date();
    for (let i = 1; i <= 28; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const dateStr = d.toISOString().slice(0, 10);
      const dayName = d.toLocaleDateString("id-ID", { weekday: "short" });
      const label = d.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
      });
      days.push({
        dateStr,
        label,
        dayName,
        isBooked: bookedDates.includes(dateStr),
      });
    }
    return days;
  }, [bookedDates]);

  const firstAvailableDate =
    upcomingDays.find((d) => !d.isBooked)?.dateStr || upcomingDays[0]?.dateStr || "";

  const [visitDate, setVisitDate] = useState(firstAvailableDate);
  const [paxCount, setPaxCount] = useState(15);
  const [institutionName, setInstitutionName] = useState("");
  const [coordinatorName, setCoordinatorName] = useState(user?.name || "");
  const [coordinatorEmail, setCoordinatorEmail] = useState(user?.email || "");
  const [whatsappNumber, setWhatsappNumber] = useState(user?.phone || "");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Curried clamp & snap utilities (@gsap-utils)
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

  const isSelectedDateBooked = bookedDates.includes(visitDate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSelectedDateBooked) {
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
    <div ref={rootRef} className="phi-container pt-26 pb-20">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
        >
          <ArrowLeft size={15} weight="bold" />
          <span>Kembali ke Katalog Budaya</span>
        </Link>

        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-1.5 font-mono-tech text-xs text-[var(--muted)]">
          <UsersThree size={16} className="text-[var(--accent)]" />
          <span>ATURAN KUOTA: 1 GRUP / HARI (10–30 PESERTA)</span>
        </div>
      </div>

      <div className="phi-grid-major-left">
        {/* Major Golden Column (61.8%): Package Switcher & Real-Time Availability Calendar */}
        <div data-booking-panel className="flex flex-col gap-8">
          <div>
            <span className="font-mono-tech mb-2 block text-xs tracking-[0.16em] text-[var(--accent)] uppercase">
              LANGKAH 01 • PILIH PAKET &amp; TANGGAL KUNJUNGAN
            </span>
            <h1 className="font-display text-section-fluid font-extrabold text-[var(--ink)]">
              <span className="kbp-mask">
                <span data-mask-line className="block">
                  Reservasi Kunjungan Rombongan.
                </span>
              </span>
            </h1>
          </div>

          {/* 6 Cultural Packages Selector */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {packages.map((pkg) => {
              const active = pkg.id === selectedPkg.id;
              const isPerPerson = pkg.price_type === "PER_PERSON";
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPkgId(pkg.id)}
                  className={`flex cursor-pointer flex-col justify-between rounded-[2px] border p-4 text-left transition-all ${
                    active
                      ? "border-[var(--accent)] bg-[var(--surface)] ring-1 ring-[var(--accent)]"
                      : "border-[var(--line)] bg-[var(--surface)]/60 opacity-80 hover:opacity-100"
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
                    {formatRupiah(pkg.price)}{" "}
                    <span className="font-normal text-[var(--muted)]">
                      {isPerPerson ? "/ orang" : "/ grup (10-30 pax)"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Real-Time 1 Group / Day Calendar Grid */}
          <div className="rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[var(--ink)]">
                  Kalender Ketersediaan Kunjungan (1 Grup / Hari)
                </h3>
                <p className="text-xs text-[var(--muted)]">
                  Tanggal yang sudah dipesan grup lain otomatis terkunci untuk
                  menjaga fokus edukasi.
                </p>
              </div>
              <div className="flex items-center gap-4 font-mono-tech text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-[var(--jade)]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--jade)]" />
                  Tersedia
                </span>
                <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
                  <Lock size={12} />
                  Terisi 1 Grup
                </span>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7">
              {upcomingDays.map((day) => {
                const isSelected = visitDate === day.dateStr;
                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    disabled={day.isBooked}
                    onClick={() => setVisitDate(day.dateStr)}
                    className={`flex flex-col items-center justify-center rounded-[2px] border p-2.5 font-mono-tech transition-all ${
                      day.isBooked
                        ? "cursor-not-allowed border-[var(--line)] bg-[var(--ground)]/40 opacity-40 line-through"
                        : isSelected
                        ? "cursor-pointer border-[var(--accent)] bg-[var(--accent)] text-white shadow-sm"
                        : "cursor-pointer border-[var(--line)] bg-[var(--ground)] text-[var(--ink)] hover:border-[var(--accent)]"
                    }`}
                  >
                    <span className="text-[10px] uppercase opacity-75">
                      {day.dayName}
                    </span>
                    <span className="text-xs font-bold">{day.label}</span>
                    <span className="mt-1 text-[9px]">
                      {day.isBooked ? "PENUH" : "KOSONG"}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom Date Picker Input for dates beyond 28 days */}
            <div className="mt-5 flex flex-col gap-2 border-t border-[var(--line)] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <label
                htmlFor="custom-visit-date"
                className="text-xs font-semibold text-[var(--ink)]"
              >
                Atau pilih tanggal spesifik lainnya:
              </label>
              <input
                id="custom-visit-date"
                type="date"
                value={visitDate}
                min={upcomingDays[0]?.dateStr}
                onChange={(e) => setVisitDate(e.target.value)}
                className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2 font-mono-tech text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Minor Golden Column (38.2%): Group Quota Calculator & Coordinator Form */}
        <div data-booking-panel>
          <form
            onSubmit={handleSubmit}
            className="phi-card-pad sticky top-24 rounded-[2px] border border-[var(--line)] bg-[var(--surface)]"
          >
            <div className="mb-6 flex items-center justify-between border-b border-[var(--line)] pb-4">
              <div>
                <span className="font-mono-tech text-[11px] text-[var(--accent)] uppercase">
                  LANGKAH 02 • DATA ROMBONGAN
                </span>
                <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                  {selectedPkg.name}
                </h2>
              </div>
              <span className="rounded-full border border-[var(--line)] bg-[var(--ground)] px-3 py-1 font-mono-tech text-xs font-semibold text-[var(--ink)]">
                {user ? "Mode Member" : "Guest Booking"}
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-[2px] border border-red-500/40 bg-red-500/10 p-3.5 text-xs font-medium text-red-400"
              >
                {error}
              </div>
            )}

            {/* Pax Count Stepper (10 - 30 Pax Hard Constraint) */}
            <div className="mb-6 rounded-[2px] border border-[var(--line)] bg-[var(--ground)] p-4">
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
                Min. {selectedPkg.min_pax} orang — Maks. {selectedPkg.max_pax}{" "}
                orang per grup kunjungan.
              </p>
            </div>

            {/* Form Inputs (Label above input per @docs/style.md) */}
            <div className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="inst-name"
                  className="text-xs font-semibold text-[var(--ink)]"
                >
                  Asal Instansi / Universitas / Sekolah
                </label>
                <input
                  id="inst-name"
                  type="text"
                  required
                  value={institutionName}
                  onChange={(e) => setInstitutionName(e.target.value)}
                  placeholder="Contoh: Jurusan Seni & Desain UM / SMAN 3 Malang"
                  className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="coord-name"
                  className="text-xs font-semibold text-[var(--ink)]"
                >
                  Nama Koordinator Rombongan
                </label>
                <input
                  id="coord-name"
                  type="text"
                  required
                  value={coordinatorName}
                  onChange={(e) => setCoordinatorName(e.target.value)}
                  placeholder="Nama penanggung jawab grup"
                  className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="coord-email"
                    className="text-xs font-semibold text-[var(--ink)]"
                  >
                    Email Koordinator
                  </label>
                  <input
                    id="coord-email"
                    type="email"
                    required
                    value={coordinatorEmail}
                    onChange={(e) => setCoordinatorEmail(e.target.value)}
                    placeholder="koordinator@kampus.ac.id"
                    className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="coord-wa"
                    className="text-xs font-semibold text-[var(--ink)]"
                  >
                    No. WhatsApp
                  </label>
                  <input
                    id="coord-wa"
                    type="tel"
                    required
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="081234567890"
                    className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="visit-notes"
                  className="text-xs font-semibold text-[var(--ink)]"
                >
                  Catatan Riset / Kebutuhan Khusus (Opsional)
                </label>
                <textarea
                  id="visit-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Fokus wawancara sejarah Topeng Malangan & Situs Sumur Windu"
                  className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            {/* Live Mixed Pricing Summary Box */}
            <div className="mt-6 rounded-[2px] border border-[var(--line)] bg-[var(--ground)] p-4">
              <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                <span>Tanggal Kunjungan:</span>
                <span className="font-mono-tech font-bold text-[var(--ink)]">
                  {visitDate}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-[var(--muted)]">
                <span>Skema Tarif:</span>
                <span className="font-mono-tech">
                  {selectedPkg.price_type === "PER_PERSON"
                    ? `${formatRupiah(selectedPkg.price)} × ${paxCount} orang`
                    : `${formatRupiah(selectedPkg.price)} (Tarif Tetap 1 Grup)`}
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
            </div>

            <button
              type="submit"
              disabled={submitting || isSelectedDateBooked}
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
                Tanpa biaya admin. Upload bukti pembayaran dilakukan di tahap
                berikutnya.
              </span>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
