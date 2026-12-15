import Link from "next/link";
import {
  CalendarBlank,
  CheckCircle,
  DownloadSimple,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";
import { formatDateId } from "@/shared/format";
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
import { JadwalInteractiveClient } from "@/components/admin/JadwalInteractiveClient";
import { ManualBookingModal } from "@/components/admin/ManualBookingModal";

export const dynamic = "force-dynamic";

const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export default async function AdminJadwalPage({
  searchParams,
}: {
  searchParams: Promise<{ bulan?: string }>;
}) {
  const [user, allBookings, packages, blockedDates, counts, { bulan }] = await Promise.all([
    requireAdmin(),
    getBookings(),
    listActivePackages(),
    listBlockedDates(),
    getCounts(),
    searchParams,
  ]);

  const active = allBookings.filter((b) => ACTIVE_STATUSES.includes(b.status));
  const today = new Date().toISOString().slice(0, 10);
  const anchorDate = bulan && /^\d{4}-\d{2}$/.test(bulan)
    ? `${bulan}-01`
    : active[0]?.visit_date || today;
  const [year, month] = anchorDate.slice(0, 7).split("-").map(Number);
  const yy = Number.isFinite(year) ? year : new Date().getUTCFullYear();
  const mm = Number.isFinite(month) ? month : new Date().getUTCMonth() + 1;
  const monthKey = `${yy}-${String(mm).padStart(2, "0")}`;

  const firstWeekday = (new Date(Date.UTC(yy, mm - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(yy, mm, 0)).getUTCDate();

  const monthBookings = allBookings.filter((b) => b.visit_date.startsWith(monthKey));
  const activeInMonth = active.filter((b) => b.visit_date.startsWith(monthKey));
  const blockedInMonth = blockedDates.filter((d) => d.blocked_date.startsWith(monthKey));

  const occupiedDateSet = new Set([
    ...activeInMonth.map((b) => b.visit_date.slice(0, 10)),
    ...blockedInMonth.map((d) => d.blocked_date.slice(0, 10)),
  ]);
  const occupiedCount = occupiedDateSet.size;
  const availableCount = Math.max(0, daysInMonth - occupiedCount);

  const prevMonth = new Date(Date.UTC(yy, mm - 2, 1)).toISOString().slice(0, 7);
  const nextMonth = new Date(Date.UTC(yy, mm, 1)).toISOString().slice(0, 7);
  const monthLabel = `${MONTHS[mm - 1]} ${yy}`;

  const packageShare = packages
    .map((p) => ({
      name: p.name,
      count: active.filter((b) => b.package_slug === p.slug).length,
    }))
    .sort((a, b) => b.count - a.count);
  const maxShare = Math.max(1, ...packageShare.map((p) => p.count));

  return (
    <AdminFrame user={user} active="JADWAL" counts={counts}>
      <AdminHeading
        kicker="Jadwal &amp; Kuota"
        title="Kalender Operasional &amp; Blokir Tanggal"
        desc="Klik tanggal untuk melihat detail kunjungan, menutup slot libur/acara adat, atau mencatat booking baru."
        actions={
          <>
            <a
              href={`/api/admin/export?bulan=${encodeURIComponent(monthKey)}`}
              className="a-btn a-btn-ghost"
            >
              <DownloadSimple size={14} weight="bold" /> Ekspor Bulan Ini
            </a>
            <ManualBookingModal packages={packages} />
          </>
        }
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <AdminStat
          label={`Hari Terisi (${MONTHS[mm - 1]})`}
          value={occupiedCount}
          suffix={`/ ${daysInMonth} hari`}
          note={`${activeInMonth.length} booking · ${blockedInMonth.length} tanggal diblokir`}
          icon={<CalendarBlank size={17} />}
          tone="jade"
        />
        <AdminStat
          label="Slot Tersedia Bulan Ini"
          value={availableCount}
          suffix="hari"
          note="Masih terbuka di kalender publik"
          icon={<CheckCircle size={17} />}
        />
        <AdminStat
          label="Total Peserta Bulan Ini"
          value={activeInMonth.reduce((s, b) => s + b.pax_count, 0)}
          suffix="pax"
          note={`Dari ${activeInMonth.length} rombongan aktif`}
          icon={<UsersThree size={17} />}
          tone="accent"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <JadwalInteractiveClient
            monthKey={monthKey}
            monthLabel={monthLabel}
            prevMonth={prevMonth}
            nextMonth={nextMonth}
            firstWeekday={firstWeekday}
            daysInMonth={daysInMonth}
            today={today}
            activeBookings={active}
            blockedDates={blockedDates}
            packages={packages}
          />
        </div>

        <AdminSection
          title={`Daftar Jadwal — ${monthLabel}`}
          note="Klik Kelola untuk edit jadwal, pemandu, dan catatan lapangan"
          className="xl:col-span-7"
        >
          {monthBookings.length === 0 ? (
            <EmptyState>
              Belum ada reservasi pada {monthLabel}. Klik angka tanggal kosong di sebelah kiri untuk
              menambahkan booking atau memblokir tanggal.
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="a-table min-w-[500px] xl:min-w-0 [&_td]:!px-2.5 [&_td:first-child]:!pl-4 [&_td:last-child]:!pr-4 [&_th]:!px-2.5 [&_th:first-child]:!pl-4 [&_th:last-child]:!pr-4">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Institusi / Pemandu</th>
                    <th>Paket &amp; Peserta</th>
                    <th>Status</th>
                    <th className="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {monthBookings.map((b) => {
                    const pill = statusPill(b.status);
                    return (
                      <tr key={b.id}>
                        <td className="whitespace-nowrap">
                          <p className="font-mono text-[0.7rem] font-semibold text-[var(--ink)]">
                            {b.visit_date} · {b.visit_time || "10:00"}
                          </p>
                          <p className="mt-0.5 a-label">{formatDateId(b.visit_date).split(",")[0]}</p>
                        </td>
                        <td className="max-w-[140px]">
                          <p className="truncate text-xs font-semibold text-[var(--on-surface)]">
                            {b.institution_name}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[0.6rem] text-[var(--muted)]">
                            {b.booking_code}
                            {b.guide_name ? ` · ${b.guide_name}` : ""}
                          </p>
                        </td>
                        <td className="max-w-[130px]">
                          <p className="truncate text-[0.7rem] font-medium text-[var(--on-surface)]">
                            {b.package_name}
                          </p>
                          <p className="mt-0.5 font-mono text-[0.65rem] text-[var(--muted)]">
                            {b.pax_count} pax
                          </p>
                        </td>
                        <td className="whitespace-nowrap">
                          <span className={`a-pill ${pill.cls}`}>{pill.label}</span>
                        </td>
                        <td className="whitespace-nowrap text-right">
                          <Link
                            href={`/admin/jadwal/${b.booking_code}`}
                            className="text-[0.7rem] font-semibold text-[var(--accent)] hover:underline"
                          >
                            Kelola &rarr;
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </AdminSection>
      </div>

      <div className="mt-6">
        <AdminSection title="Proporsi Reservasi per Paket" note={`${active.length} grup aktif keseluruhan`}>
          <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {packageShare.map((p) => (
              <div key={p.name}>
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="truncate font-medium text-[var(--on-surface)]">{p.name}</span>
                  <span className="font-mono font-semibold text-[var(--ink)]">{p.count} grup</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-3)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]"
                    style={{ width: `${Math.round((p.count / maxShare) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </AdminSection>
      </div>
    </AdminFrame>
  );
}
