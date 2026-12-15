"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarBlank,
  CheckCircle,
  Clock,
  MagnifyingGlass,
  MapPin,
  PlusCircle,
  Repeat,
  Ticket,
  UserCheck,
  UsersThree,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { formatPaymentMethodLabel } from "@/core/booking/rules";
import type { SiteSettings, UserBooking } from "@/core/booking/types";
import type { SessionUser } from "@/core/user/types";
import { PortalHeading, PortalSection, PortalStat } from "@/components/visitor/PortalFrame";
import { VisitorBookingActions } from "@/components/visitor/VisitorBookingActions";
import { formatDateId, formatRupiah, todayWibYmd } from "@/shared/format";
import { statusPill } from "@/shared/status";

const STATUS_FILTERS = [
  { id: "ALL", label: "Semua" },
  { id: "WAITING_VERIFICATION", label: "Menunggu Validasi" },
  { id: "PENDING_PAYMENT", label: "Menunggu Pembayaran" },
  { id: "CONFIRMED", label: "Terkonfirmasi" },
  { id: "COMPLETED", label: "Selesai" },
  { id: "CANCELLED", label: "Dibatalkan" },
] as const;

export function BookingsClient({
  bookings,
  user,
  settings,
}: {
  bookings: UserBooking[];
  user: SessionUser;
  settings: SiteSettings;
}) {
  const [selectedStatus, setSelectedStatus] =
    useState<(typeof STATUS_FILTERS)[number]["id"]>("ALL");
  const [query, setQuery] = useState("");

  const today = useMemo(() => todayWibYmd(), []);

  const waitingCount = bookings.filter(
    (b) => b.status === "PENDING_PAYMENT" || b.status === "WAITING_VERIFICATION"
  ).length;
  const confirmedCount = bookings.filter(
    (b) => b.status === "CONFIRMED" || b.status === "COMPLETED"
  ).length;
  const totalPax = bookings
    .filter((b) => b.status !== "CANCELLED")
    .reduce((sum, b) => sum + b.pax_count, 0);

  // Earliest upcoming active booking; fallback to most recent non-cancelled booking
  const nextTrip = useMemo(() => {
    const active = bookings.filter((b) => b.status !== "CANCELLED");
    const upcoming = active
      .filter((b) => b.visit_date >= today)
      .sort((a, b) => a.visit_date.localeCompare(b.visit_date));
    return upcoming[0] ?? active[0] ?? null;
  }, [bookings, today]);

  const filteredBookings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (selectedStatus !== "ALL" && b.status !== selectedStatus) return false;
      if (!q) return true;
      return (
        b.booking_code.toLowerCase().includes(q) ||
        b.institution_name.toLowerCase().includes(q) ||
        b.package_name.toLowerCase().includes(q) ||
        b.visit_date.includes(q)
      );
    });
  }, [bookings, selectedStatus, query]);

  const nextTripSteps = useMemo(() => {
    if (!nextTrip) return [];
    const hasProof =
      Boolean(nextTrip.payment_proof_webp) ||
      nextTrip.dp_amount > 0 ||
      nextTrip.status === "WAITING_VERIFICATION" ||
      nextTrip.status === "CONFIRMED" ||
      nextTrip.status === "COMPLETED";
    const verified = nextTrip.status === "CONFIRMED" || nextTrip.status === "COMPLETED";
    const finished = nextTrip.status === "COMPLETED";

    return [
      { label: "Paket & Jadwal", done: true },
      { label: "Bukti Bayar 100%", done: hasProof },
      { label: "Validasi Admin", done: verified },
      { label: finished ? "Kunjungan Selesai" : "Siap Check-in", done: verified },
    ];
  }, [nextTrip]);

  const countByStatus = (id: string) =>
    id === "ALL" ? bookings.length : bookings.filter((b) => b.status === id).length;

  return (
    <div className="space-y-6">
      <PortalHeading
        kicker="Ringkasan &amp; Pesanan"
        title={`Halo, ${user.name.split(" ")[0]}.`}
        desc={`${user.default_institution ? `${user.default_institution} · ` : ""}${user.email}`}
        actions={
          <>
            <Link href="/my-bookings/lacak" className="a-btn a-btn-ghost">
              <MagnifyingGlass size={14} weight="bold" /> Lacak / Klaim Kode
            </Link>
            <Link href="/my-bookings/pesan" className="a-btn">
              <PlusCircle size={14} weight="bold" /> Buat Reservasi Baru
            </Link>
          </>
        }
      />

      {/* 4 KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PortalStat
          label="Total Reservasi"
          value={bookings.length}
          suffix="grup"
          note="Semua riwayat akun"
        />
        <PortalStat
          label="Menunggu Proses"
          value={waitingCount}
          suffix="pesanan"
          note="Butuh bukti bayar / verifikasi"
          tone={waitingCount > 0 ? "accent" : "default"}
        />
        <PortalStat
          label="Terkonfirmasi &amp; Selesai"
          value={confirmedCount}
          suffix="jadwal"
          note="Sudah tervalidasi sanggar"
          tone="jade"
        />
        <PortalStat
          label="Total Peserta"
          value={totalPax}
          suffix="pax"
          note="Peserta di jadwal aktif"
        />
      </div>

      {/* Next Active Trip Highlight + 4-Step Flow Tracker */}
      {nextTrip && (() => {
        const pill = statusPill(nextTrip.status);
        const visitTime = nextTrip.visit_time || "10:00";
        const paymentLabel = formatPaymentMethodLabel(nextTrip.payment_method);
        const waHelp = encodeURIComponent(
          `Halo ${settings.whatsapp_label}, saya ${user.name} ingin mengonfirmasi validasi booking ${nextTrip.booking_code} (${nextTrip.institution_name} · ${formatDateId(nextTrip.visit_date)} pukul ${visitTime} WIB · ${paymentLabel}).`
        );

        return (
          <PortalSection
            title="Kunjungan Aktif Terdekat"
            note={`${nextTrip.booking_code} · ${formatDateId(nextTrip.visit_date)} · ${visitTime} WIB`}
            action={<span className={`a-pill ${pill.cls}`}>{pill.label}</span>}
          >
            <div className="grid gap-6 p-5 lg:grid-cols-12 lg:p-6">
              <div className="space-y-4 lg:col-span-7">
                <div>
                  <h3 className="a-display text-lg text-[var(--ink)]">{nextTrip.package_name}</h3>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {nextTrip.institution_name} · {nextTrip.pax_count} peserta
                    {nextTrip.guide_name ? ` · Pemandu: ${nextTrip.guide_name}` : ""}
                  </p>
                </div>

                {/* 4-Stage Visual Flow Stepper */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {nextTripSteps.map((step, i) => (
                    <div
                      key={step.label}
                      className={`rounded border px-3 py-2.5 text-xs ${
                        step.done
                          ? "border-[var(--jade)]/45 bg-[#e7eee0]/70 text-[#40592f]"
                          : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)]"
                      }`}
                    >
                      <span className="font-mono text-[10px] font-semibold uppercase opacity-75">
                        Tahap 0{i + 1}
                      </span>
                      <p className="mt-0.5 flex items-center gap-1 font-semibold">
                        {step.done ? <CheckCircle size={13} weight="fill" /> : <Clock size={13} />}
                        <span className="truncate">{step.label}</span>
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={14} className="text-[var(--accent)]" />
                    {settings.address}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={14} className="text-[var(--jade)]" />
                    {settings.service_hours}
                  </span>
                </div>
              </div>

              {/* Next Action & Payment Box */}
              <div className="flex flex-col justify-between rounded border border-[var(--line)] bg-[var(--surface-2)] p-4 lg:col-span-5">
                {nextTrip.status === "PENDING_PAYMENT" ? (
                  <div className="space-y-2 text-xs">
                    <p className="font-semibold text-[var(--ink)]">
                      Langkah Berikutnya: Bayar Penuh (100%) &amp; Unggah Bukti
                    </p>
                    <p className="font-mono font-bold text-[var(--accent)]">
                      Total Pembayaran: {formatRupiah(nextTrip.total_price)} ({paymentLabel})
                    </p>
                    <p className="text-[var(--muted)]">
                      {settings.bank_name} ·{" "}
                      <strong className="font-mono text-[var(--ink)]">{settings.bank_account}</strong>{" "}
                      a.n. {settings.bank_holder}
                    </p>
                  </div>
                ) : nextTrip.status === "WAITING_VERIFICATION" ? (
                  <div className="space-y-2 text-xs">
                    <p className="font-semibold text-[var(--ink)]">
                      Bukti Bayar Menunggu Validasi Admin
                    </p>
                    <p className="leading-relaxed text-[var(--muted)]">
                      Pembayaran penuh 100% ({paymentLabel}) telah diunggah. Klik tombol WhatsApp
                      Admin di bawah untuk konfirmasi cepat.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 text-xs">
                    <p className="font-semibold text-[#40592f]">
                      {nextTrip.status === "COMPLETED"
                        ? "Kunjungan Selesai — Terima Kasih!"
                        : "E-Ticket Siap Digunakan Saat Check-in"}
                    </p>
                    <p className="text-[var(--muted)]">
                      {nextTrip.guide_name
                        ? `Pemandu bertugas: ${nextTrip.guide_name}.`
                        : "Tunjukkan Kode Booking / E-Ticket saat tiba di pendopo."}
                    </p>
                    <p className="font-mono text-[var(--ink)]">
                      Lunas (100%): {formatRupiah(nextTrip.total_price)} · {paymentLabel}
                    </p>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Link
                    href={`/booking/${encodeURIComponent(nextTrip.booking_code)}`}
                    className="a-btn !py-2 text-xs"
                  >
                    {nextTrip.status === "PENDING_PAYMENT" ? "Unggah Bukti & E-Ticket" : "Buka E-Ticket"}
                    <ArrowRight size={13} weight="bold" />
                  </Link>
                  <a
                    href={`https://wa.me/${settings.whatsapp_number}?text=${waHelp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="a-btn a-btn-jade !py-2 text-xs"
                  >
                    <WhatsappLogo size={14} weight="fill" /> Konfirmasi Admin WA
                  </a>
                </div>
              </div>
            </div>
          </PortalSection>
        );
      })()}

      {/* Filter & Search Section */}
      <PortalSection
        title="Daftar Seluruh Reservasi"
        note={`${filteredBookings.length} dari ${bookings.length} reservasi ditampilkan`}
        action={
          <div className="relative w-full sm:w-64">
            <MagnifyingGlass
              size={14}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--muted)]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kode / instansi / paket..."
              aria-label="Cari reservasi saya"
              className="a-field !py-1.5 !pl-8 text-xs"
            />
          </div>
        }
      >
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--line)] bg-[var(--surface-2)] px-4 py-3 sm:px-6">
          {STATUS_FILTERS.map((filter) => {
            const active = selectedStatus === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => setSelectedStatus(filter.id)}
                aria-pressed={active}
                className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
                }`}
              >
                {filter.label} ({countByStatus(filter.id)})
              </button>
            );
          })}
        </div>

        {bookings.length === 0 ? (
          <div className="p-10 text-center">
            <Ticket size={40} className="mx-auto mb-3 text-[var(--muted)]" />
            <h2 className="a-display text-base text-[var(--ink)]">
              Belum Ada Reservasi di Akun Anda
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--muted)]">
              Jadwalkan kunjungan baru sekarang, atau tautkan kode booking tamu yang pernah dibuat
              sebelumnya melalui menu Lacak &amp; Klaim.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link href="/my-bookings/pesan" className="a-btn text-xs">
                <PlusCircle size={14} weight="bold" /> Buat Reservasi Baru
              </Link>
              <Link href="/my-bookings/lacak" className="a-btn a-btn-ghost text-xs">
                <MagnifyingGlass size={14} /> Lacak / Klaim Kode Tamu
              </Link>
            </div>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--muted)]">
            Tidak ada reservasi yang cocok dengan filter atau kata pencarian Anda.
          </div>
        ) : (
          <div className="divide-y divide-[var(--line)]">
            {filteredBookings.map((b) => {
              const pill = statusPill(b.status);
              const visitTime = b.visit_time || "10:00";
              const paymentLabel = formatPaymentMethodLabel(b.payment_method);

              return (
                <article key={b.id} className="space-y-4 p-5 transition-colors hover:bg-[var(--surface-2)]/60 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-[var(--ink)]">
                          {b.booking_code}
                        </span>
                        <span className={`a-pill ${pill.cls}`}>{pill.label}</span>
                        {b.payment_proof_webp && b.status === "WAITING_VERIFICATION" && (
                          <span className="font-mono text-[10px] text-[#40592f]">
                            · Bukti diunggah
                          </span>
                        )}
                      </div>

                      <h3 className="a-display text-base text-[var(--ink)]">{b.package_name}</h3>
                      <p className="text-xs font-medium text-[var(--muted)]">{b.institution_name}</p>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs text-[var(--on-surface)]">
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <CalendarBlank size={14} className="text-[var(--accent)]" />
                          {formatDateId(b.visit_date)} · {visitTime} WIB
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <UsersThree size={14} className="text-[var(--jade)]" />
                          {b.pax_count} pax
                        </span>
                        {b.guide_name && (
                          <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
                            <UserCheck size={14} className="text-[var(--jade)]" />
                            Pemandu: <strong className="text-[var(--ink)]">{b.guide_name}</strong>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-start gap-1 border-t border-[var(--line)] pt-3 lg:items-end lg:border-0 lg:pt-0">
                      <span className="a-label">Total Pembayaran (100%)</span>
                      <span className="a-display text-lg text-[var(--ink)]">
                        {formatRupiah(b.total_price)}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--muted)]">
                        Metode: {paymentLabel}
                      </span>
                    </div>
                  </div>

                  {/* Self-service actions row */}
                  <div className="flex flex-col gap-3 border-t border-[var(--line)] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/booking/${encodeURIComponent(b.booking_code)}`}
                        className="a-btn !py-1.5 text-xs"
                      >
                        Detail &amp; E-Ticket <ArrowRight size={13} weight="bold" />
                      </Link>
                      <Link
                        href={`/my-bookings/pesan?paket=${encodeURIComponent(b.package_slug)}`}
                        className="a-btn a-btn-ghost !py-1.5 text-xs"
                      >
                        <Repeat size={13} /> Pesan Ulang
                      </Link>
                    </div>

                    <VisitorBookingActions
                      bookingCode={b.booking_code}
                      visitDate={b.visit_date}
                      visitTime={visitTime}
                      packageSlug={b.package_slug}
                      status={b.status}
                      settings={settings}
                      compact={true}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </PortalSection>
    </div>
  );
}
