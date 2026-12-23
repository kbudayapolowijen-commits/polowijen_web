"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bank,
  CalendarBlank,
  CalendarCheck,
  CaretLeft,
  CaretRight,
  Check,
  CheckCircle,
  Clock,
  CloudArrowUp,
  Copy,
  DownloadSimple,
  FileText,
  ImageSquare,
  Info,
  Lock,
  Minus,
  Plus,
  QrCode,
  SpinnerGap,
  Ticket,
  UsersThree,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { gsap, useGSAP } from "@/shared/gsap";
import {
  calculateTotalPrice,
  formatPaymentMethodLabel,
  getAllowedVisitTimes,
} from "@/core/booking/rules";
import { compressImageToWebp } from "@/shared/image-compress";
import { formatDateId, formatRupiah, todayWibYmd } from "@/shared/format";
import type { BlockedDateItem, PaymentMethod, SiteSettings } from "@/core/booking/types";
import type { PackageItem } from "@/core/package/types";
import type { SessionUser } from "@/core/user/types";

const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const DAYS_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const WIZARD_STEPS = [
  { num: 1, title: "Paket & Jadwal" },
  { num: 2, title: "Metode Bayar" },
  { num: 3, title: "Unggah Bukti" },
  { num: 4, title: "Menunggu Validasi" },
] as const;

function addDaysYmd(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

interface CreatedBookingSummary {
  booking_code: string;
  visit_date: string;
  visit_time: string;
  total_price: number;
  payment_method: string;
  status: string;
  detected_amount?: number | null;
  verification_status?: string;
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
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-booking-panel]", {
        autoAlpha: 0,
        y: 16,
        duration: 0.5,
        stagger: 0.07,
        clearProps: "transform,visibility",
      });
    },
    { scope: rootRef }
  );

  const initialPkg = packages.find((p) => p.slug === initialSlug) || packages[0];

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedPkgId, setSelectedPkgId] = useState<number>(initialPkg.id);
  const selectedPkg = packages.find((p) => p.id === selectedPkgId) || initialPkg;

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

  const allowedTimes = useMemo(
    () => getAllowedVisitTimes(selectedPkg.slug),
    [selectedPkg.slug]
  );

  const [visitDate, setVisitDate] = useState(firstAvailableDate);
  const [visitTime, setVisitTime] = useState<string>(allowedTimes[0] ?? "10:00");
  const [calendarMonth, setCalendarMonth] = useState(() => firstAvailableDate.slice(0, 7));

  const [paxCount, setPaxCount] = useState(() =>
    Math.min(Math.max(15, initialPkg.min_pax), initialPkg.max_pax)
  );
  const [institutionName, setInstitutionName] = useState(user?.default_institution || "");
  const [coordinatorName, setCoordinatorName] = useState(user?.name || "");
  const [coordinatorEmail, setCoordinatorEmail] = useState(user?.email || "");
  const [whatsappNumber, setWhatsappNumber] = useState(user?.phone || "");
  const [notes, setNotes] = useState("");

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("BANK_TRANSFER");
  const [copiedAccount, setCopiedAccount] = useState(false);

  const [proofWebp, setProofWebp] = useState<string | null>(null);
  const [proofSizeKb, setProofSizeKb] = useState<number | null>(null);
  const [compressingProof, setCompressingProof] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<CreatedBookingSummary | null>(null);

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

  const handleSelectPackage = (pkg: PackageItem) => {
    setSelectedPkgId(pkg.id);
    setPaxCount((prev) => Math.min(Math.max(prev, pkg.min_pax), pkg.max_pax));
    const nextTimes = getAllowedVisitTimes(pkg.slug);
    if (!nextTimes.includes(visitTime)) {
      setVisitTime(nextTimes[0] ?? "10:00");
    }
  };

  const totalPrice = calculateTotalPrice(
    selectedPkg.price_type,
    selectedPkg.price,
    clampPax(paxCount),
    selectedPkg.min_pax,
    selectedPkg.max_pax
  );

  const isSelectedDateUnavailable =
    visitDate < minSelectableDate || bookedSet.has(visitDate) || blockedMap.has(visitDate);

  const qrisSrc = settings?.qris_image_webp || "/images/qris-polowijen.webp";
  const hasQris = Boolean(qrisSrc);

  const scrollToTop = () => {
    rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleNextFromStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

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
    if (!allowedTimes.includes(visitTime)) {
      setError("Pilih jam kunjungan sesuai jam operasional yang tersedia.");
      return;
    }
    if (
      !institutionName.trim() ||
      !coordinatorName.trim() ||
      !coordinatorEmail.trim() ||
      !whatsappNumber.trim()
    ) {
      setError("Mohon lengkapi seluruh data instansi, koordinator, email, dan nomor WhatsApp.");
      return;
    }

    setStep(2);
    scrollToTop();
  };

  const handleNextFromStep2 = () => {
    setError(null);
    if (paymentMethod === "QRIS" && !hasQris) {
      setError("Metode QRIS belum tersedia. Silakan pilih Transfer Bank.");
      return;
    }
    setStep(3);
    scrollToTop();
  };

  const handleCopyAccount = async () => {
    if (!settings?.bank_account) return;
    try {
      await navigator.clipboard.writeText(settings.bank_account);
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const handleProofFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCompressingProof(true);
    setError(null);

    try {
      const compressedWebp = await compressImageToWebp(file);
      const approxBytes = Math.round((compressedWebp.length * 3) / 4);
      setProofSizeKb(Math.round(approxBytes / 1024));
      setProofWebp(compressedWebp);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses gambar bukti pembayaran.");
    } finally {
      setCompressingProof(false);
    }
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofWebp) {
      setError("Silakan unggah foto bukti pembayaran terlebih dahulu.");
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
          visitTime,
          institutionName: institutionName.trim(),
          coordinatorName: coordinatorName.trim(),
          coordinatorEmail: coordinatorEmail.trim(),
          whatsappNumber: whatsappNumber.trim(),
          paxCount: clampPax(paxCount),
          paymentMethod,
          paymentProofWebp: proofWebp,
          notes: notes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat reservasi.");
        setSubmitting(false);
        return;
      }

      setCreatedBooking(data.booking as CreatedBookingSummary);
      setStep(4);
      setSubmitting(false);
      scrollToTop();
    } catch {
      setError("Gagal menghubungi server pemesanan.");
      setSubmitting(false);
    }
  };

  const waConfirmText = createdBooking
    ? encodeURIComponent(
        `Halo Admin Kampung Budaya Polowijen, saya ${coordinatorName} dari ${institutionName}. Saya telah mengunggah bukti pembayaran untuk reservasi:\n- Kode Booking: ${createdBooking.booking_code}\n- Paket: ${selectedPkg.name}\n- Jadwal: ${formatDateId(createdBooking.visit_date)}, pukul ${createdBooking.visit_time} WIB\n- Peserta: ${clampPax(paxCount)} orang\n- Metode Bayar: ${formatPaymentMethodLabel(createdBooking.payment_method)}\n- Total Tagihan: ${formatRupiah(Number(createdBooking.total_price))}\n\nMohon pemeriksaan bukti dan dana masuk. Terima kasih.`
      )
    : "";

  return (
    <div
      ref={rootRef}
      className={embedded ? "space-y-6" : "phi-container pt-26 pb-20"}
    >
      {/* Top Bar */}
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
          <Clock size={15} className="text-[var(--accent)]" />
          <span>
            OPERASIONAL: {settings?.service_hours || "10.00 – 17.00 WIB"} · 1 GRUP/HARI
          </span>
        </div>
      </div>

      {/* 4-Step Progress Bar */}
      <div
        data-booking-panel
        className="mb-8 rounded-[4px] border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {WIZARD_STEPS.map((item) => {
            const isCurrent = step === item.num;
            const isDone = step > item.num || (step === 4 && item.num === 4);
            const canJumpBack = step < 4 && item.num < step;

            return (
              <button
                key={item.num}
                type="button"
                disabled={!canJumpBack}
                onClick={() => {
                  if (canJumpBack) {
                    setError(null);
                    setStep(item.num as 1 | 2 | 3);
                  }
                }}
                className={`flex items-center gap-3 rounded-[4px] border px-3 py-2.5 text-left transition-all ${
                  isCurrent
                    ? "border-[var(--accent)] bg-[var(--accent)]/8 ring-1 ring-[var(--accent)]"
                    : isDone
                      ? "border-[var(--jade)]/45 bg-[#e7eee0]/60 text-[#40592f]"
                      : "border-[var(--line)] bg-[var(--ground)] opacity-65"
                } ${canJumpBack ? "cursor-pointer hover:opacity-100" : "cursor-default"}`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono-tech text-xs font-bold ${
                    isCurrent
                      ? "bg-[var(--accent)] text-white"
                      : isDone
                        ? "bg-[var(--jade)] text-white"
                        : "border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]"
                  }`}
                >
                  {isDone && !isCurrent ? <Check size={14} weight="bold" /> : `0${item.num}`}
                </span>
                <div className="min-w-0">
                  <span className="block font-mono-tech text-[10px] tracking-wider text-[var(--muted)] uppercase">
                    Tahap 0{item.num}
                  </span>
                  <span className="block truncate text-xs font-bold text-[var(--ink)]">
                    {item.title}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#9f2d20]/35 bg-[#fdf2f0] p-4 text-xs font-medium text-[#7f1d1d]"
        >
          <span>{error}</span>
          {step === 3 && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep(1);
              }}
              className="cursor-pointer rounded border border-[#9f2d20]/40 bg-white px-3 py-1 font-semibold text-[#7f1d1d] hover:bg-[#fdf2f0]"
            >
              Ubah Tanggal di Tahap 01
            </button>
          )}
        </div>
      )}

      {/* STEP 1: PACKAGE, DATE, TIME & GROUP DATA */}
      {step === 1 && (
        <div className={embedded ? "grid gap-6 xl:grid-cols-12" : "phi-grid-major-left"}>
          <div
            data-booking-panel
            className={embedded ? "flex flex-col gap-6 xl:col-span-7" : "flex flex-col gap-8"}
          >
            <div>
              <span className="font-mono-tech mb-2 block text-xs tracking-[0.16em] text-[var(--accent)] uppercase">
                TAHAP 01 • PILIH PAKET, TANGGAL &amp; JAM KUNJUNGAN
              </span>
              <h1
                className={
                  embedded
                    ? "a-display text-2xl text-[var(--ink)] sm:text-3xl"
                    : "font-display text-section-fluid font-extrabold text-[var(--ink)]"
                }
              >
                Rencanakan Kunjungan Rombongan.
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
                    onClick={() => handleSelectPackage(pkg)}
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
                          <CheckCircle size={18} weight="fill" className="text-[var(--accent)]" />
                        )}
                      </div>
                      <h2 className="font-display text-base font-bold text-[var(--ink)]">
                        {pkg.name}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--muted)]">{pkg.tagline}</p>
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

            {/* Calendar & Operational Time Slot Picker */}
            <div className="rounded-[4px] border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[var(--ink)]">
                    Kalender Ketersediaan (1 Grup / Hari)
                  </h3>
                  <p className="text-xs text-[var(--muted)]">
                    Pilih tanggal kosong mulai besok untuk kunjungan rombongan.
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
                  <span
                    key={d}
                    className="py-1 font-mono-tech text-[10px] font-semibold uppercase text-[var(--muted)]"
                  >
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

              {/* Direct Date Input */}
              <div className="mt-5 flex flex-col gap-2 border-t border-[var(--line)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <label htmlFor="custom-visit-date" className="text-xs font-semibold text-[var(--ink)]">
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

              {/* Visit Time Slot Picker */}
              <div className="mt-5 border-t border-[var(--line)] pt-4">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-semibold text-[var(--ink)]">
                      Jam Kedatangan Kunjungan
                    </h4>
                    <p className="text-[11px] text-[var(--muted)]">
                      {selectedPkg.slug === "paket-medoyoh"
                        ? "Khusus Paket Medayoh (Sabtu), jam operasional pukul 13.00–17.00 WIB."
                        : `Sesuai jam operasional sanggar (${settings?.service_hours || "10.00 – 17.00 WIB"}).`}
                    </p>
                  </div>
                  <span className="rounded-full border border-[var(--line)] bg-[var(--ground)] px-2.5 py-1 font-mono-tech text-[11px] font-bold text-[var(--accent)]">
                    {visitTime} WIB
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {allowedTimes.map((slot) => {
                    const active = visitTime === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setVisitTime(slot)}
                        className={`cursor-pointer rounded-[4px] border py-2.5 text-center font-mono-tech text-xs font-semibold transition-all ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent)] text-white shadow-sm"
                            : "border-[var(--line)] bg-[var(--ground)] text-[var(--ink)] hover:border-[var(--accent)]"
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Group Quota & Coordinator Form */}
          <div data-booking-panel className={embedded ? "xl:col-span-5" : undefined}>
            <form
              onSubmit={handleNextFromStep1}
              className="phi-card-pad sticky top-20 rounded-[4px] border border-[var(--line)] bg-[var(--surface)]"
            >
              <div className="mb-5 flex items-center justify-between gap-2 border-b border-[var(--line)] pb-4">
                <div>
                  <span className="font-mono-tech text-[11px] text-[var(--accent)] uppercase">
                    DATA ROMBONGAN &amp; KOORDINATOR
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

              {/* Dynamic Pax Count Stepper */}
              <div className="mb-5 rounded-[4px] border border-[var(--line)] bg-[var(--ground)] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="pax-slider" className="text-xs font-semibold text-[var(--ink)]">
                    Jumlah Peserta Rombongan
                  </label>
                  <span className="font-mono-tech text-sm font-bold text-[var(--accent)]">
                    {paxCount} Orang
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPaxCount(clampPax(paxCount - 1))}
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
                    onChange={(e) => setPaxCount(clampPax(Number(e.target.value)))}
                    className="flex-1 accent-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => setPaxCount(clampPax(paxCount + 1))}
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

              {/* Full 100% Pricing Box */}
              <div className="mt-5 rounded-[4px] border border-[var(--line)] bg-[var(--ground)] p-4">
                <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                  <span>Jadwal Kunjungan:</span>
                  <span className="font-mono-tech font-bold text-[var(--ink)]">
                    {visitDate} · {visitTime} WIB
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
                  <div>
                    <span className="block text-xs font-bold text-[var(--ink)] uppercase">
                      Total Biaya Kunjungan
                    </span>
                    <span className="font-mono-tech text-[10px] text-[var(--muted)]">
                      Pembayaran penuh tanpa DP
                    </span>
                  </div>
                  <span className="font-display text-2xl font-extrabold text-[var(--accent)]">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-2.5 rounded-[4px] border border-[var(--line)] bg-[var(--ground)] px-3.5 py-3 text-xs text-[var(--muted)]">
                <FileText size={16} className="mt-0.5 shrink-0 text-[var(--jade)]" />
                <p className="leading-relaxed">
                  Untuk rombongan tugas belajar, dokumentasi, atau penelitian/skripsi, tinjau syarat
                  izin dan unggahan karya pada{" "}
                  <Link
                    href="/sop"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[var(--accent)] underline"
                  >
                    halaman SOP Kunjungan
                  </Link>
                  .
                </p>
              </div>

              <button
                type="submit"
                disabled={isSelectedDateUnavailable}
                className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-4 text-sm font-semibold text-white transition-transform active:scale-98 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Lanjut ke Metode Pembayaran</span>
                <ArrowRight size={17} weight="bold" />
              </button>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-center font-mono-tech text-[11px] text-[var(--muted)]">
                <Info size={14} className="text-[var(--accent)]" />
                <span>Jadwal akan dikunci setelah bukti pembayaran dikirim di Tahap 03.</span>
              </p>
            </form>
          </div>
        </div>
      )}

      {/* STEP 2: PAYMENT METHOD SELECTION (FULL 100%) */}
      {step === 2 && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-[4px] border border-[var(--line)] bg-[var(--surface)] p-6">
              <span className="font-mono-tech mb-2 block text-xs tracking-[0.16em] text-[var(--accent)] uppercase">
                TAHAP 02 • PILIH METODE PEMBAYARAN
              </span>
              <h1 className="font-display text-2xl font-extrabold text-[var(--ink)]">
                Rincian Pembayaran
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
                Pilih metode pembayaran yang paling nyaman. Total tagihan kunjungan adalah{" "}
                <strong className="text-[var(--ink)]">{formatRupiah(totalPrice)}</strong>.
                Jika pembayaran masih kurang, bukti tambahan dapat diunggah setelah admin memeriksa dana yang masuk.
              </p>

              <div className="mt-6 grid gap-4">
                {/* Transfer Bank Card */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod("BANK_TRANSFER")}
                  className={`flex cursor-pointer items-start gap-4 rounded-[4px] border p-5 text-left transition-all ${
                    paymentMethod === "BANK_TRANSFER"
                      ? "border-[var(--accent)] bg-[var(--ground)] ring-1 ring-[var(--accent)]"
                      : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--accent)]"
                  }`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-[var(--line)] bg-[var(--surface)] text-[var(--accent)]">
                    <Bank size={22} weight="duotone" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-[var(--ink)]">
                        Transfer Bank Resmi Sanggar
                      </span>
                      {paymentMethod === "BANK_TRANSFER" && (
                        <CheckCircle size={20} weight="fill" className="text-[var(--accent)]" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Transfer langsung ke rekening Pokdarwis Kampung Budaya Polowijen.
                    </p>
                    {settings && (
                      <div className="mt-3 rounded border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 font-mono-tech text-xs">
                        <p className="font-bold text-[var(--ink)]">{settings.bank_name}</p>
                        <p className="mt-0.5 text-[var(--accent)]">{settings.bank_account}</p>
                        <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                          a.n. {settings.bank_holder}
                        </p>
                      </div>
                    )}
                  </div>
                </button>

                {/* QRIS Card */}
                <button
                  type="button"
                  disabled={!hasQris}
                  onClick={() => {
                    if (hasQris) setPaymentMethod("QRIS");
                  }}
                  className={`flex items-start gap-4 rounded-[4px] border p-5 text-left transition-all ${
                    !hasQris
                      ? "cursor-not-allowed border-[var(--line)] bg-[var(--ground)]/60 opacity-60"
                      : paymentMethod === "QRIS"
                        ? "cursor-pointer border-[var(--accent)] bg-[var(--ground)] ring-1 ring-[var(--accent)]"
                        : "cursor-pointer border-[var(--line)] bg-[var(--surface)] hover:border-[var(--accent)]"
                  }`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-[var(--line)] bg-[var(--surface)] text-[var(--jade)]">
                    <QrCode size={22} weight="duotone" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-[var(--ink)]">
                        QRIS (E-Wallet &amp; Mobile Banking)
                      </span>
                      {paymentMethod === "QRIS" && (
                        <CheckCircle size={20} weight="fill" className="text-[var(--accent)]" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Pindai kode QRIS resmi Kampung Budaya Polowijen dari aplikasi e-wallet atau
                      mobile banking Anda.
                    </p>
                    <div className="mt-3 rounded border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 font-mono-tech text-xs">
                      <p className="font-bold text-[var(--ink)]">{settings?.qris_merchant_name}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                        NMID: {settings?.qris_nmid}
                      </p>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="sticky top-20 rounded-[4px] border border-[var(--line)] bg-[var(--surface)] p-6">
              <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                Ringkasan Pesanan
              </h2>
              <dl className="mt-4 space-y-2.5 border-y border-[var(--line)] py-4 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--muted)]">Paket</dt>
                  <dd className="text-right font-semibold text-[var(--ink)]">{selectedPkg.name}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--muted)]">Tanggal &amp; Jam</dt>
                  <dd className="text-right font-mono-tech font-semibold text-[var(--ink)]">
                    {formatDateId(visitDate)} · {visitTime} WIB
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--muted)]">Instansi / Peserta</dt>
                  <dd className="text-right font-semibold text-[var(--ink)]">
                    {institutionName} ({clampPax(paxCount)} org)
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--muted)]">Koordinator</dt>
                  <dd className="text-right text-[var(--ink)]">
                    {coordinatorName} · {whatsappNumber}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--muted)]">Metode Dipilih</dt>
                  <dd className="font-mono-tech font-bold text-[var(--jade)]">
                    {formatPaymentMethodLabel(paymentMethod)}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-xs font-bold text-[var(--ink)] uppercase">
                  Total Tagihan
                </span>
                <span className="font-display text-2xl font-extrabold text-[var(--accent)]">
                  {formatRupiah(totalPrice)}
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleNextFromStep2}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-sm font-semibold text-white transition-transform active:scale-98"
                >
                  <span>Lanjut Unggah Bukti Pembayaran</span>
                  <ArrowRight size={16} weight="bold" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep(1);
                  }}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--ground)] px-6 py-3 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
                >
                  <ArrowLeft size={14} /> Kembali Ubah Jadwal &amp; Data
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: PAYMENT INSTRUCTIONS & PROOF UPLOAD */}
      {step === 3 && (
        <form onSubmit={handleFinalSubmit} className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <div className="rounded-[4px] border border-[var(--line)] bg-[var(--surface)] p-6">
              <span className="font-mono-tech mb-2 block text-xs tracking-[0.16em] text-[var(--accent)] uppercase">
                TAHAP 03 • INSTRUKSI &amp; UNGGAH BUKTI PEMBAYARAN
              </span>
              <h1 className="font-display text-2xl font-extrabold text-[var(--ink)]">
                Selesaikan Pembayaran
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
                Lakukan pembayaran, lalu unggah bukti transaksi untuk diperiksa Admin.
                Pembayaran sebagian dapat dilunasi dengan bukti tambahan.
              </p>

              <div className="mt-5 rounded-[4px] border border-[var(--line)] bg-[var(--ground)] p-5">
                <div className="flex items-baseline justify-between border-b border-[var(--line)] pb-3">
                  <span className="font-mono-tech text-xs font-semibold text-[var(--muted)] uppercase">
                    Total Tagihan
                  </span>
                  <span className="font-display text-2xl font-extrabold text-[var(--accent)]">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>

                {paymentMethod === "BANK_TRANSFER" && settings ? (
                  <div className="mt-4 space-y-2 text-xs">
                    <p className="font-semibold text-[var(--ink)]">
                      Tujuan Transfer Bank ({settings.bank_name})
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5">
                      <div>
                        <p className="font-mono-tech text-base font-bold text-[var(--ink)]">
                          {settings.bank_account}
                        </p>
                        <p className="text-[11px] text-[var(--muted)]">a.n. {settings.bank_holder}</p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyAccount}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[var(--line)] bg-[var(--ground)] px-3 py-1.5 font-mono-tech text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
                      >
                        <Copy size={13} />
                        {copiedAccount ? "Tersalin" : "Salin"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 text-center">
                    <p className="mb-1 text-xs font-semibold text-[var(--ink)]">
                      Pindai QRIS Resmi Kampung Budaya Polowijen
                    </p>
                    <p className="mb-3 font-mono-tech text-[11px] text-[var(--muted)]">
                      NMID: {settings?.qris_nmid}
                    </p>
                    <div className="mx-auto max-w-xs overflow-hidden rounded-[4px] border border-[var(--line)] bg-white p-3 shadow-xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrisSrc}
                        alt={`QRIS Resmi ${settings?.qris_merchant_name || "Kampung Budaya Polowijen"}`}
                        className="mx-auto max-h-80 w-full object-contain"
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                      <a
                        href={qrisSrc}
                        download="qris-kampung-budaya-polowijen.webp"
                        className="inline-flex items-center gap-1.5 rounded border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 font-mono-tech text-[11px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        <DownloadSimple size={14} weight="bold" />
                        <span>Unduh Gambar QRIS</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[4px] border border-[var(--line)] bg-[var(--surface)] p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                    Unggah Bukti Pembayaran
                  </h2>
                  <p className="text-xs text-[var(--muted)]">
                    Terima WebP, PNG, JPG, atau JPEG. Gambar dikompresi otomatis agar tulisan tetap terbaca.
                  </p>
                </div>
                {proofSizeKb && (
                  <span className="rounded-full border border-[var(--line)] bg-[var(--ground)] px-3 py-1 font-mono-tech text-[11px] text-[var(--jade)]">
                    WebP · {proofSizeKb} KB
                  </span>
                )}
              </div>

              {proofWebp ? (
                <div className="mb-4 overflow-hidden rounded-[4px] border border-[var(--line)] bg-[var(--ground)]">
                  <img
                    src={proofWebp}
                    alt="Preview bukti pembayaran"
                    className="max-h-80 w-full object-contain"
                  />
                </div>
              ) : (
                <div className="mb-4 flex flex-col items-center justify-center rounded-[4px] border border-dashed border-[var(--line)] bg-[var(--ground)] py-12 text-center">
                  <ImageSquare size={38} className="mb-2 text-[var(--muted)]" />
                  <p className="text-xs text-[var(--muted)]">
                    Belum ada foto bukti transfer / pembayaran QRIS yang dipilih.
                  </p>
                </div>
              )}

              <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--accent)] bg-[var(--ground)] px-6 py-3 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-white">
                {compressingProof ? (
                  <>
                    <SpinnerGap size={17} className="animate-spin" />
                    <span>Mengompresi gambar ke WebP...</span>
                  </>
                ) : (
                  <>
                    <CloudArrowUp size={17} weight="bold" />
                    <span>
                      {proofWebp ? "Ganti Foto Bukti Pembayaran" : "Pilih Foto Bukti Pembayaran"}
                    </span>
                  </>
                )}
                <input
                  type="file"
                    accept="image/webp,image/png,image/jpeg,.jpg,.jpeg"
                  onChange={handleProofFileChange}
                  disabled={compressingProof || submitting}
                  className="hidden"
                />
              </label>

              <div className="mt-6 flex flex-col gap-2.5 border-t border-[var(--line)] pt-5">
                <button
                  type="submit"
                  disabled={!proofWebp || compressingProof || submitting}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-4 text-sm font-semibold text-white transition-transform active:scale-98 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CalendarCheck size={18} weight="bold" />
                  <span>
                    {submitting
                      ? "Mengirim Bukti & Mengunci Jadwal..."
                      : "Kirim Reservasi & Bukti Pembayaran"}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setError(null);
                    setStep(2);
                  }}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--ground)] px-6 py-3 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
                >
                  <ArrowLeft size={14} /> Kembali ke Metode Pembayaran
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* STEP 4: WAITING VALIDATION & WHATSAPP ADMIN CONFIRMATION */}
      {step === 4 && createdBooking && (
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="rounded-[4px] border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--line)] pb-5">
              <div>
                <span className="font-mono-tech text-xs tracking-[0.16em] text-[var(--accent)] uppercase">
                  TAHAP 04 • MENUNGGU VALIDASI ADMIN
                </span>
                <h1 className="mt-1 font-mono-tech text-2xl font-extrabold text-[var(--ink)] sm:text-3xl">
                  {createdBooking.booking_code}
                </h1>
                <p className="mt-1.5 text-xs text-[var(--muted)]">
                  Bukti pembayaran telah dicatat. Admin akan memastikan dana yang benar-benar masuk.
                  {createdBooking.status !== "WAITING_VERIFICATION" && " Tanggal belum ditahan sampai admin memeriksa pembayaran."}
                </p>
              </div>
              <span className="a-pill a-pill--wait !px-3.5 !py-1.5 text-xs">
                <Clock size={15} weight="fill" />
                <span>Menunggu Validasi</span>
              </span>
            </div>

            <dl className="mt-5 grid gap-3.5 text-xs sm:grid-cols-2">
              <div className="rounded border border-[var(--line)] bg-[var(--ground)] p-3.5">
                <dt className="font-mono-tech text-[10px] text-[var(--muted)] uppercase">
                  Paket Budaya
                </dt>
                <dd className="mt-1 font-display text-sm font-bold text-[var(--ink)]">
                  {selectedPkg.name}
                </dd>
              </div>

              <div className="rounded border border-[var(--line)] bg-[var(--ground)] p-3.5">
                <dt className="font-mono-tech text-[10px] text-[var(--muted)] uppercase">
                  Tanggal &amp; Jam Kunjungan
                </dt>
                <dd className="mt-1 flex items-center gap-1.5 font-mono-tech font-bold text-[var(--accent)]">
                  <CalendarBlank size={15} />
                  <span>
                    {formatDateId(createdBooking.visit_date)} · {createdBooking.visit_time} WIB
                  </span>
                </dd>
              </div>

              <div className="rounded border border-[var(--line)] bg-[var(--ground)] p-3.5">
                <dt className="font-mono-tech text-[10px] text-[var(--muted)] uppercase">
                  Rombongan &amp; Peserta
                </dt>
                <dd className="mt-1 flex items-center gap-1.5 font-semibold text-[var(--ink)]">
                  <UsersThree size={15} className="text-[var(--jade)]" />
                  <span>
                    {institutionName} ({clampPax(paxCount)} orang)
                  </span>
                </dd>
              </div>

              <div className="rounded border border-[var(--line)] bg-[var(--ground)] p-3.5">
                <dt className="font-mono-tech text-[10px] text-[var(--muted)] uppercase">
                  Total Tagihan
                </dt>
                <dd className="mt-1 font-mono-tech font-bold text-[var(--ink)]">
                  {formatRupiah(Number(createdBooking.total_price))} ·{" "}
                  {formatPaymentMethodLabel(createdBooking.payment_method)}
                </dd>
              </div>
              {createdBooking.detected_amount != null && <div className="rounded border border-[var(--line)] bg-[var(--ground)] p-3.5">
                <dt className="font-mono-tech text-[10px] text-[var(--muted)] uppercase">Nominal yang terbaca dari foto</dt>
                <dd className="mt-1 font-mono-tech font-bold text-[var(--ink)]">{formatRupiah(createdBooking.detected_amount)} · Belum dikonfirmasi admin</dd>
              </div>}
            </dl>

            {createdBooking.detected_amount != null && createdBooking.detected_amount < Number(createdBooking.total_price) &&
              <div className="mt-5 rounded border border-[var(--line)] bg-[var(--ground)] p-4 text-xs text-[var(--ink)]">
                <p className="font-semibold">Nominal pada foto lebih kecil dari tagihan.</p>
                <p className="mt-1">Perkiraan selisih: {formatRupiah(Number(createdBooking.total_price) - createdBooking.detected_amount)}.
                  Admin akan memastikan dana masuk. Setelah itu Anda dapat mengunggah bukti pelunasan atau meminta pengembalian dana dari detail reservasi.</p>
              </div>}

            {/* Primary WhatsApp Confirmation CTA */}
            <div className="mt-6 rounded-[4px] border border-[var(--jade)]/35 bg-[#e7eee0]/55 p-5">
              <h2 className="font-display text-base font-bold text-[var(--ink)]">
                Konfirmasi ke Admin via WhatsApp
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                Klik tombol di bawah untuk mengirim pesan konfirmasi otomatis berisi kode booking,
                jadwal kunjungan, dan detail pembayaran langsung ke WhatsApp pengelola sanggar agar
                validasi segera diproses.
              </p>

              <div className="mt-4 flex flex-wrap gap-3">
                {settings && (
                  <a
                    href={`https://wa.me/${settings.whatsapp_number}?text=${waConfirmText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="a-btn a-btn-jade !px-6 !py-3 text-xs sm:text-sm"
                  >
                    <WhatsappLogo size={18} weight="fill" />
                    <span>Konfirmasi Admin via WhatsApp ({settings.whatsapp_label})</span>
                  </a>
                )}

                <Link
                  href={`/booking/${encodeURIComponent(createdBooking.booking_code)}`}
                  className="a-btn a-btn-ghost !px-5 !py-3 text-xs"
                >
                  <Ticket size={16} />
                  <span>Lihat E-Ticket Reservasi</span>
                </Link>

                {user && (
                  <Link
                    href="/my-bookings"
                    className="a-btn a-btn-ghost !px-5 !py-3 text-xs"
                  >
                    <span>Ke Daftar Pesanan Saya</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
