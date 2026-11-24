import Link from "next/link";
import { formatDateId, formatRupiah } from "@/shared/format";
import { ACTIVE_STATUSES } from "@/core/booking/types";
import { statusPill } from "@/shared/status";
import { getBookings, getCounts } from "@/infrastructure/db/repositories/booking";
import { requireAdmin } from "@/application/auth/require-admin";
import {
  AdminFrame,
  AdminHeading,
  AdminSection,
  AdminStat,
  EmptyState,
} from "@/components/admin/AdminFrame";

export const dynamic = "force-dynamic";

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export default async function AdminRingkasanPage() {
  const [user, bookings, counts] = await Promise.all([
    requireAdmin(),
    getBookings(),
    getCounts(),
  ]);

  const active = bookings.filter((b) => ACTIVE_STATUSES.includes(b.status));
  const pending = bookings.filter((b) => b.status === "WAITING_VERIFICATION");
  const revenue = active
    .filter((b) => b.status === "CONFIRMED")
    .reduce((sum, b) => sum + Number(b.total_price), 0);
  const upcoming = active.slice(0, 3);

  const anchor = upcoming[0]?.visit_date || new Date().toISOString().slice(0, 10);
  const [year, month] = anchor.slice(0, 7).split("-").map(Number);
  const firstWeekday = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const byDate = new Map(active.map((b) => [b.visit_date.slice(0, 10), b]));
  const today = new Date().toISOString().slice(0, 10);

  return (
    <AdminFrame user={user} active="RINGKASAN" counts={counts}>
      <AdminHeading
        kicker="Ringkasan"
        title={`Rahayu, ${user.name.split(" ")[0]}.`}
        desc="Status reservasi, kuota kunjungan, dan pembayaran dalam satu layar."
        actions={
          <>
            <Link href="/admin/jadwal" className="a-btn a-btn-ghost">
              Lihat Jadwal
            </Link>
            <Link href="/book/paket-sambang-kampung" className="a-btn">
              Reservasi Baru
            </Link>
          </>
        }
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <AdminStat
          label="Kas Sanggar Masuk"
          value={formatRupiah(revenue).replace(",00", "")}
          note="Dari reservasi terverifikasi"
          tone="accent"
        />
        <AdminStat
          label="Rombongan Aktif"
          value={active.length}
          suffix="grup"
          note="Jadwal yang sedang berjalan"
        />
        <AdminStat
          label="Perlu Verifikasi"
          value={pending.length}
          suffix="slip"
          note={pending.length ? "Menunggu tindakan" : "Antrean bersih"}
          tone="info"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <AdminSection
          title="Kalender Kuota"
          note={`${MONTHS[month - 1]} ${year}`}
          className="lg:col-span-5"
          action={
            <Link href="/admin/jadwal" className="text-xs font-semibold text-[var(--accent)] hover:underline">
              Detail &rarr;
            </Link>
          }
        >
          <div className="grid grid-cols-7 gap-1 p-5 text-center">
            {DAYS.map((d) => (
              <span key={d} className="a-label mb-2">
                {d}
              </span>
            ))}
            {cells.map((day, i) => {
              const date = day
                ? `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
                : "";
              const booking = day ? byDate.get(date) : undefined;
              const tone = booking
                ? booking.status === "CONFIRMED"
                  ? "bg-[var(--accent)] !text-white"
                  : "bg-[#f4e8df] !text-[#8a4a2c]"
                : "text-[var(--muted)]";
              return (
                <span
                  key={i}
                  title={booking ? `${booking.institution_name} — ${booking.status}` : undefined}
                  className={`flex aspect-square items-center justify-center rounded text-xs font-mono ${tone} ${
                    date === today ? "outline outline-1 outline-offset-1 outline-[var(--accent)]" : ""
                  }`}
                >
                  {day ?? ""}
                </span>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-4 border-t border-[var(--line)] px-5 py-3.5">
            <span className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
              <span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent)]" /> Terkunci
            </span>
            <span className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#f4e8df]" /> Perlu verifikasi
            </span>
          </div>
        </AdminSection>

        <AdminSection
          title="Perlu Verifikasi"
          note="Slip pembayaran menunggu"
          className="lg:col-span-4"
          action={
            <Link href="/admin/verifikasi" className="text-xs font-semibold text-[var(--accent)] hover:underline">
              Semua &rarr;
            </Link>
          }
        >
          {pending.length === 0 ? (
            <EmptyState>Tidak ada slip menunggu verifikasi.</EmptyState>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {pending.slice(0, 3).map((b) => {
                const pill = statusPill(b.status);
                return (
                  <Link
                    key={b.id}
                    href={`/admin/verifikasi/${b.booking_code}`}
                    className="block px-5 py-4 transition-colors hover:bg-[var(--surface-2)]"
                  >
                    <p className="font-mono text-xs font-semibold text-[var(--accent)]">
                      {b.booking_code}
                    </p>
                    <p className="mt-1.5 truncate text-sm font-medium text-[var(--ink)]">
                      {b.institution_name}
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {b.pax_count} pax · {formatRupiah(Number(b.total_price))} · {pill.label}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </AdminSection>

        <AdminSection
          title="Kunjungan Terdekat"
          className="lg:col-span-3"
        >
          {upcoming.length === 0 ? (
            <EmptyState>Belum ada kunjungan terjadwal.</EmptyState>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {upcoming.map((b) => (
                <Link
                  key={b.id}
                  href={`/admin/jadwal/${b.booking_code}`}
                  className="block px-5 py-4 hover:bg-[var(--surface-2)]"
                >
                  <span className="a-label !text-[var(--accent)]">{formatDateId(b.visit_date)}</span>
                  <p className="mt-1.5 text-sm font-medium text-[var(--ink)]">{b.institution_name}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {b.pax_count} pax · {b.package_name}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </AdminSection>
      </div>
    </AdminFrame>
  );
}
