"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  ArrowUpRight,
  CalendarBlank,
  CheckCircle,
  Clock,
  CurrencyDollar,
  PlusCircle,
  Ticket,
  UsersThree,
  XCircle,
} from "@phosphor-icons/react";
import { formatRupiah } from "@/lib/booking-rules";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

interface Booking {
  id: number;
  booking_code: string;
  visit_date: string;
  institution_name: string;
  pax_count: number;
  total_price: number;
  status: string;
  package_name: string;
}

interface BookingsClientProps {
  bookings: Booking[];
  user: {
    name: string | null;
    email: string | null;
  };
}

const STATUS_META = {
  CONFIRMED: { label: "Terkonfirmasi", icon: CheckCircle, pill: "kbp-pill--ok" },
  WAITING_VERIFICATION: { label: "Menunggu Verifikasi", icon: Clock, pill: "kbp-pill--wait" },
  PENDING_PAYMENT: { label: "Menunggu Pembayaran", icon: CurrencyDollar, pill: "kbp-pill--info" },
  CANCELLED: { label: "Dibatalkan", icon: XCircle, pill: "kbp-pill--muted" },
};

export function BookingsClient({ bookings, user }: BookingsClientProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const statusFilters = [
    { id: "ALL", label: "Semua" },
    { id: "CONFIRMED", label: "Terkonfirmasi" },
    { id: "WAITING_VERIFICATION", label: "Menunggu Verifikasi" },
    { id: "PENDING_PAYMENT", label: "Menunggu Pembayaran" },
    { id: "CANCELLED", label: "Dibatalkan" },
  ] as const;

  const [selectedStatus, setSelectedStatus] = useState<"ALL" | typeof statusFilters[number]["id"]>("ALL");

  const confirmed = bookings.filter((b) => b.status === "CONFIRMED").length;
  const waiting = bookings.filter(
    (b) => b.status === "WAITING_VERIFICATION" || b.status === "PENDING_PAYMENT"
  ).length;

  const stats = [
    { label: "Total Kunjungan", value: bookings.length, icon: Ticket },
    { label: "Menunggu Proses", value: waiting, icon: Clock },
    { label: "Terkonfirmasi", value: confirmed, icon: CheckCircle },
  ];

  const filteredBookings = selectedStatus === "ALL"
    ? bookings
    : bookings.filter((b) => b.status === selectedStatus);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-stat-card]", {
        opacity: 0,
        y: 20,
        duration: 0.7,
        stagger: 0.08,
        ease: "malangan",
      });
      gsap.from("[data-timeline-item]", {
        opacity: 0,
        x: -28,
        duration: 0.8,
        stagger: 0.1,
        ease: "malangan",
        scrollTrigger: { trigger: "[data-timeline]", start: "top 88%", once: true },
      });
      ScrollTrigger.refresh();
    },
    { scope: rootRef, dependencies: [selectedStatus], revertOnUpdate: true }
  );

  return (
    <div ref={rootRef} className="kbp-container pt-10 pb-28 lg:pt-12 lg:pb-20">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="suptitle text-[var(--accent)]">Area Pengunjung</span>
          <h1 className="font-display text-section-fluid mt-2 font-extrabold text-[var(--ink)]">
            Riwayat Kunjungan Rombongan Saya.
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Terdaftar sebagai <strong className="text-[var(--ink)]">{user.name}</strong> ({user.email})
          </p>
        </div>

        <Link href="/book/paket-edukasi" className="btn-pill btn-pill--solid">
          <span>Buat Reservasi Baru</span>
          <PlusCircle size={16} weight="bold" />
        </Link>
      </div>

      {/* Status Filter Pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {statusFilters.map((filter) => (
          <button
            key={filter.id}
            type="button"
            onClick={() => setSelectedStatus(filter.id)}
            aria-pressed={selectedStatus === filter.id}
            className={`chip cursor-pointer px-4 py-1.5 text-xs font-bold transition-colors ${
              selectedStatus === filter.id
                ? "chip--accent"
                : "bg-[var(--surface)] hover:border-[var(--accent)]"
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="mb-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <div
            key={s.label}
            data-stat-card
            className="flex items-center justify-between rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-5"
          >
            <div>
              <p className="suptitle text-[var(--muted)]">{s.label}</p>
              <p className="font-mono-tech mt-1 text-3xl font-bold text-[var(--ink)]">{s.value}</p>
            </div>
            <s.icon size={22} className="text-[var(--accent)]" weight="duotone" />
          </div>
        ))}
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-12 text-center">
          <Ticket size={42} className="mx-auto mb-3 text-[var(--muted)]" />
          <h2 className="font-display mb-2 text-lg font-bold text-[var(--ink)]">
            Belum Ada Riwayat Reservasi Kunjungan
          </h2>
          <p className="mx-auto mb-6 max-w-md text-xs leading-relaxed text-[var(--muted)]">
            Pilih salah satu dari 6 Paket Layanan Budaya Polowijen untuk
            menjadwalkan kunjungan edukasi grup (10–30 peserta).
          </p>
          <Link href="/book/paket-edukasi" className="btn-pill btn-pill--solid">
            <span>Jelajahi & Pesan Paket</span>
            <PlusCircle size={16} weight="bold" />
          </Link>
        </div>
      ) : (
        <div data-timeline className="kbp-timeline">
          {filteredBookings.map((b, index) => {
            const meta = STATUS_META[b.status as keyof typeof STATUS_META] ?? {
              label: b.status,
              icon: Ticket,
              pill: "kbp-pill--muted",
            };
            const StatusIcon = meta.icon;

            return (
              <div key={b.id} data-timeline-item className="kbp-timeline__item">
                <span className="kbp-timeline__dot" aria-hidden="true" />
                <article className="rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-6 transition-[box-shadow,border-color] duration-500 hover:border-[var(--gold)] hover:shadow-[0_24px_50px_-30px_rgba(36,45,35,0.55)]">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tech text-[0.625rem] font-semibold tracking-[0.12em] text-[var(--muted)] uppercase">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="font-mono-tech text-sm font-extrabold text-[var(--ink)]">
                        {b.booking_code}
                      </span>
                    </div>
                    <span className={`kbp-pill ${meta.pill}`}>
                      <StatusIcon size={12} weight="fill" /> {meta.label}
                    </span>
                  </div>

                  <h2 className="font-display text-xl font-bold text-[var(--ink)]">
                    {b.package_name}
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-[var(--muted)]">
                    {b.institution_name}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--line)] pt-3 font-mono-tech text-xs text-[var(--ink)]">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarBlank size={15} className="text-[var(--accent)]" />
                      {b.visit_date}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <UsersThree size={15} className="text-[var(--jade)]" />
                      {b.pax_count} Orang
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-4">
                    <div>
                      <span className="font-mono-tech block text-[10px] text-[var(--muted)] uppercase">
                        Total Biaya
                      </span>
                      <span className="font-display text-lg font-extrabold text-[var(--accent)]">
                        {formatRupiah(Number(b.total_price))}
                      </span>
                    </div>

                    <Link
                      href={`/booking/${encodeURIComponent(String(b.booking_code))}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--ground)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
                    >
                      <span>Detail & Bukti Bayar</span>
                      <ArrowUpRight size={14} weight="bold" />
                    </Link>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
