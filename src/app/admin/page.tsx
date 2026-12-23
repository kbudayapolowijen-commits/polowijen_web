import Link from "next/link";
import { DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { formatDateId, formatRupiah } from "@/shared/format";
import { ACTIVE_STATUSES } from "@/core/booking/types";
import { statusPill } from "@/shared/status";
import { getBookings, getCounts } from "@/infrastructure/db/repositories/booking";
import { listBlockedDates } from "@/infrastructure/db/repositories/blocked-dates";
import { listActivePackages } from "@/infrastructure/db/repositories/package";
import { requireAdmin } from "@/application/auth/require-admin";
import {
  AdminFrame,
  AdminHeading,
  AdminSection,
  AdminStat,
  EmptyState,
} from "@/components/admin/AdminFrame";
import { ManualBookingModal } from "@/components/admin/ManualBookingModal";

export const dynamic = "force-dynamic";

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export default async function AdminRingkasanPage() {
  const [user, bookings, counts, blockedDates, packages] = await Promise.all([
    requireAdmin(),
    getBookings(),
    getCounts(),
    listBlockedDates(),
    listActivePackages(),
  ]);

  const active = bookings.filter((b) => ACTIVE_STATUSES.includes(b.status));
  const pending = bookings.filter((b) => ["WAITING_VERIFICATION", "PAYMENT_REVIEW", "PARTIAL_PAYMENT", "PARTIAL_HOLD"].includes(b.status));
  const settled = bookings.filter((b) => b.status === "CONFIRMED" || b.status === "COMPLETED");
  const revenue = settled.reduce((sum, b) => sum + Number(b.total_price), 0);
  const pendingValue = pending.reduce((sum, b) => sum + Number(b.total_price), 0);

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = active
    .filter((b) => b.visit_date >= today)
    .slice(0, 4);

  const anchor = upcoming[0]?.visit_date || today;
  const [year, month] = anchor.slice(0, 7).split("-").map(Number);
  const monthKey = `${year}-${String(month).padStart(2, "0")}`;
  const firstWeekday = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const byDate = new Map(active.map((b) => [b.visit_date.slice(0, 10), b]));
  const blockedSet = new Set(blockedDates.map((d) => d.blocked_date.slice(0, 10)));

  return (
    <AdminFrame user={user} active="RINGKASAN" counts={counts}>
      <AdminHeading
        kicker="Ringkasan"
        title={`Rahayu, ${user.name.split(" ")[0]}.`}
        desc="Pantau kas sanggar, antrean bukti bayar, jadwal kunjungan, dan kelola reservasi harian."
        actions={
          <>
            <a href="/api/admin/export" className="a-btn a-btn-ghost">
              <DownloadSimple size={14} weight="bold" /> Ekspor CSV
            </a>
            <Link href="/admin/jadwal" className="a-btn a-btn-ghost">
              Lihat Jadwal
            </Link>
            <ManualBookingModal packages={packages} />
          </>
        }
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <AdminStat
          label="Kas Sanggar (Lunas 100%)"
          value={formatRupiah(revenue).replace(",00", "")}
          note={`Menunggu validasi: ${formatRupiah(pendingValue)}`}
          tone="accent"
        />
        <AdminStat
          label="Rombongan Aktif"
          value={active.length}
          suffix="grup"
          note={`${upcoming.length} kunjungan mendatang`}
        />
        <AdminStat
          label="Menunggu Validasi"
          value={pending.length}
          suffix="slip"
          note={pending.length ? "Menunggu tindakan admin" : "Antrean bersih"}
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
              Kelola Jadwal &rarr;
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
                ? `${monthKey}-${String(day).padStart(2, "0")}`
                : "";
              const booking = day ? byDate.get(date) : undefined;
              const isBlocked = day ? blockedSet.has(date) : false;

              if (booking) {
                const ok = booking.status === "CONFIRMED" || booking.status === "COMPLETED";
                return (
                  <Link
                    key={i}
                    href={`/admin/jadwal/${booking.booking_code}`}
                    title={`${booking.institution_name} — ${booking.status}`}
                    className={`flex aspect-square items-center justify-center rounded text-xs font-mono ${
                      ok ? "bg-[var(--accent)] !text-white" : "bg-[#f4e8df] !text-[#8a4a2c]"
                    } ${date === today ? "outline outline-1 outline-offset-1 outline-[var(--ink)]" : ""}`}
                  >
                    {day}
                  </Link>
                );
              }

              return (
                <span
                  key={i}
                  title={isBlocked ? "Ditutup oleh admin" : undefined}
                  className={`flex aspect-square items-center justify-center rounded text-xs font-mono ${
                    isBlocked ? "bg-[var(--ink)] text-white/85" : "text-[var(--muted)]"
                  } ${date === today ? "outline outline-1 outline-offset-1 outline-[var(--accent)]" : ""}`}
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
              <span className="h-2.5 w-2.5 rounded-sm bg-[#f4e8df]" /> Menunggu validasi
            </span>
            <span className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
              <span className="h-2.5 w-2.5 rounded-sm bg-[var(--ink)]" /> Diblokir
            </span>
          </div>
        </AdminSection>

        <AdminSection
          title="Menunggu Validasi"
          note="Bukti pembayaran penuh 100%"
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
              {pending.slice(0, 4).map((b) => {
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

        <AdminSection title="Kunjungan Terdekat" className="lg:col-span-3">
          {upcoming.length === 0 ? (
            <EmptyState>Belum ada kunjungan mendatang.</EmptyState>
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
