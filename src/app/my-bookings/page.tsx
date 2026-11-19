import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  CalendarBlank,
  CheckCircle,
  Clock,
  PlusCircle,
  Ticket,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";
import { sql } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { formatRupiah } from "@/lib/booking-rules";
import { DashboardShell } from "@/components/DashboardShell";

export const dynamic = "force-dynamic";

export default async function MyBookingsPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/auth");
  }

  const bookings = await sql`
    SELECT
      b.id,
      b.booking_code,
      b.visit_date::text AS visit_date,
      b.institution_name,
      b.pax_count,
      b.total_price,
      b.status,
      b.created_at::text AS created_at,
      p.name AS package_name,
      p.price_type
    FROM bookings b
    JOIN packages p ON p.id = b.package_id
    WHERE b.user_id = ${user.id} OR LOWER(b.coordinator_email) = ${user.email.toLowerCase()}
    ORDER BY b.visit_date DESC, b.id DESC
    LIMIT 50
  `;

  const confirmed = bookings.filter((b) => b.status === "CONFIRMED").length;
  const waiting = bookings.filter(
    (b) => b.status === "WAITING_VERIFICATION" || b.status === "PENDING_PAYMENT"
  ).length;

  const stats = [
    { label: "Total Kunjungan", value: bookings.length, icon: Ticket },
    { label: "Menunggu Proses", value: waiting, icon: Clock },
    { label: "Terkonfirmasi", value: confirmed, icon: CheckCircle },
  ];

  return (
    <DashboardShell user={user} variant="user" active="HISTORY">
      <main id="main-content" className="min-h-dvh bg-[var(--ground)]">
        <div className="kbp-container pt-10 pb-28 lg:pt-12 lg:pb-20">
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

          <div className="mb-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {stats.map((s) => (
              <div
                key={s.label}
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
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {bookings.map((b) => {
                const badge =
                  b.status === "CONFIRMED"
                    ? "bg-[var(--jade)] text-white"
                    : b.status === "WAITING_VERIFICATION"
                      ? "bg-amber-600 text-white"
                      : b.status === "CANCELLED"
                        ? "bg-red-600 text-white"
                        : "bg-[var(--accent)] text-white";

                return (
                  <article
                    key={b.id}
                    className="flex flex-col justify-between rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--accent)]"
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-sm font-extrabold text-[var(--ink)]">
                          {b.booking_code}
                        </span>
                        <span
                          className={`rounded-full px-3 py-1 font-mono-tech text-[10px] font-bold ${badge}`}
                        >
                          {b.status}
                        </span>
                      </div>

                      <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                        {b.package_name}
                      </h2>
                      <p className="mt-1 text-xs font-semibold text-[var(--muted)]">
                        {b.institution_name}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--line)] pt-3 font-mono-tech text-xs text-[var(--ink)]">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarBlank size={15} className="text-[var(--accent)]" />
                          {b.visit_date}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <UsersThree size={15} className="text-[var(--jade)]" />
                          {b.pax_count} Orang
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[var(--line)] pt-4">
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
                );
              })}
            </div>
          )}
        </div>
      </main>
    </DashboardShell>
  );
}
