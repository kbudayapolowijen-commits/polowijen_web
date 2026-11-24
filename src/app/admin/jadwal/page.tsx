import Link from "next/link";
import {
  CalendarBlank,
  CaretLeft,
  CaretRight,
  CheckCircle,
  ShieldCheck,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";
import { formatDateId } from "@/shared/format";
import { ACTIVE_STATUSES } from "@/core/booking/types";
import { statusPill } from "@/shared/status";
import { getBookings, getCounts } from "@/infrastructure/db/repositories/booking";
import { listPackages } from "@/infrastructure/db/repositories/package";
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

export default async function AdminJadwalPage({
  searchParams,
}: {
  searchParams: Promise<{ bulan?: string }>;
}) {
  const [user, allBookings, packages, counts, { bulan }] = await Promise.all([
    requireAdmin(),
    getBookings(),
    listPackages(),
    getCounts(),
    searchParams,
  ]);

  const active = allBookings.filter((b) => ACTIVE_STATUSES.includes(b.status));
  const anchorDate = bulan || active[0]?.visit_date || new Date().toISOString().slice(0, 10);
  const [year, month] = anchorDate.slice(0, 7).split("-").map(Number);
  const yy = Number.isFinite(year) ? year : new Date().getUTCFullYear();
  const mm = Number.isFinite(month) ? month : new Date().getUTCMonth() + 1;
  const monthKey = `${yy}-${String(mm).padStart(2, "0")}`;

  const firstWeekday = (new Date(Date.UTC(yy, mm - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const byDate = new Map(active.map((b) => [b.visit_date.slice(0, 10), b]));
  const monthBookings = allBookings.filter((b) => b.visit_date.startsWith(monthKey));
  const today = new Date().toISOString().slice(0, 10);
  const prevMonth = new Date(Date.UTC(yy, mm - 2, 1)).toISOString().slice(0, 7);
  const nextMonth = new Date(Date.UTC(yy, mm, 1)).toISOString().slice(0, 7);

  const packageShare = packages
    .map((p) => ({
      name: p.name,
      count: active.filter((b) => b.package_slug === p.slug).length,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const maxShare = Math.max(1, ...packageShare.map((p) => p.count));

  return (
    <AdminFrame user={user} active="JADWAL" counts={counts}>
      <AdminHeading
        kicker="Jadwal"
        title="Jadwal & Kuota Rombongan"
        desc="Satu grup per hari, 10–30 peserta."
        actions={
          <Link href="/book/paket-sambang-kampung" className="a-btn">
            Reservasi Baru
          </Link>
        }
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <AdminStat
          label="Hari Terisi"
          value={new Set(active.map((b) => b.visit_date)).size}
          suffix="/ 30 hari"
          note="Jadwal aktif terkunci"
          icon={<CalendarBlank size={17} />}
          tone="jade"
        />
        <AdminStat
          label="Hari Tersedia"
          value={30 - new Set(active.map((b) => b.visit_date)).size}
          suffix="slot"
          note="Dapat menerima reservasi"
          icon={<CheckCircle size={17} />}
        />
        <AdminStat
          label="Rombongan Bulan Ini"
          value={monthBookings.filter((b) => ACTIVE_STATUSES.includes(b.status)).length}
          suffix="grup"
          note={`${MONTHS[mm - 1]} ${yy}`}
          icon={<UsersThree size={17} />}
          tone="accent"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-12">
        <AdminSection
          title="Kalender Bulanan"
          note={`Okupansi sanggar — ${MONTHS[mm - 1]} ${yy}`}
          className="xl:col-span-5"
          action={
            <div className="flex items-center gap-1">
              <Link
                href={`/admin/jadwal?bulan=${prevMonth}`}
                aria-label="Bulan sebelumnya"
                className="flex h-7 w-7 items-center justify-center rounded border border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <CaretLeft size={13} />
              </Link>
              <span className="a-label px-2 !text-[var(--on-surface)]">
                {MONTHS[mm - 1].slice(0, 3).toUpperCase()} {yy}
              </span>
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
          <div className="grid grid-cols-7 gap-1 p-4 text-center sm:p-5">
            {DAYS.map((d) => (
              <span key={d} className="a-label mb-2 !text-[9px]">
                {d}
              </span>
            ))}
            {cells.map((day, i) => {
              const date = day
                ? `${monthKey}-${String(day).padStart(2, "0")}`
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
                  title={booking ? `${booking.institution_name} — ${booking.pax_count} pax` : undefined}
                  className={`flex aspect-square items-center justify-center rounded text-[0.7rem] font-mono ${tone} ${
                    date === today ? "outline outline-1 outline-offset-1 outline-[var(--accent)]" : ""
                  }`}
                >
                  {day ?? ""}
                </span>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--line)] px-4 py-3 sm:px-5">
            {[
              ["bg-[var(--accent)]", "Terkunci"],
              ["bg-[#f4e8df]", "Perlu verifikasi"],
              ["bg-[var(--surface-3)]", "Slot luang"],
            ].map(([cls, label]) => (
              <span key={label} className="flex items-center gap-1.5 text-[0.65rem] text-[var(--muted)]">
                <span className={`h-2.5 w-2.5 rounded-sm ${cls}`} /> {label}
              </span>
            ))}
          </div>
        </AdminSection>

        <AdminSection
          title="Daftar Jadwal Rombongan"
          note="Urut tanggal kronologis"
          className="xl:col-span-7"
        >
          {monthBookings.length === 0 ? (
            <EmptyState>Belum ada jadwal pada bulan ini. Slot seluruh tanggal masih luang.</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="a-table min-w-[680px]">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Institusi / Rombongan</th>
                    <th>Pax</th>
                    <th>Paket</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {monthBookings.map((b) => {
                    const pill = statusPill(b.status);
                    return (
                      <tr key={b.id}>
                        <td>
                          <p className="font-mono text-[0.7rem] font-semibold text-[var(--ink)]">
                            {b.visit_date}
                          </p>
                          <p className="mt-0.5 a-label">{formatDateId(b.visit_date).split(",")[0]}</p>
                        </td>
                        <td>
                          <p className="text-xs font-semibold text-[var(--on-surface)]">
                            {b.institution_name}
                          </p>
                          <p className="mt-0.5 font-mono text-[0.6rem] text-[var(--muted)]">
                            {b.booking_code}
                          </p>
                        </td>
                        <td className="font-mono text-xs text-[var(--on-surface)]">{b.pax_count}</td>
                        <td className="max-w-44 truncate text-[0.7rem] text-[var(--muted)]">
                          {b.package_name}
                        </td>
                        <td>
                          <span className={`a-pill ${pill.cls}`}>{pill.label}</span>
                        </td>
                        <td>
                          <Link
                            href={`/admin/jadwal/${b.booking_code}`}
                            className="text-[0.7rem] font-semibold text-[var(--accent)] hover:underline"
                          >
                            Detail &rarr;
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
        <AdminSection title="Proporsi Reservasi" note={`${active.length} grup aktif`}>
          <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {packageShare.map((p) => (
              <div key={p.name}>
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="truncate text-[var(--on-surface)]">{p.name}</span>
                  <span className="font-mono font-semibold text-[var(--muted)]">{p.count} grup</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-3)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]"
                    style={{ width: `${(p.count / maxShare) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </AdminSection>
      </div>

      <div className="mt-6 a-card flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-2)] px-5 py-4">
        <div className="flex items-start gap-2">
          <ShieldCheck size={15} className="mt-0.5 text-[var(--secondary)]" />
          <p className="max-w-2xl text-[0.7rem] leading-relaxed text-[var(--muted)]">
            Aturan adat 1 grup / hari berlaku tanpa pengecualian otomatis. Sistem menolak reservasi
            baru pada tanggal yang sudah memiliki booking aktif.
          </p>
        </div>
        <span className="a-label">SK Kelurahan Polowijen No. 43/2018</span>
      </div>
    </AdminFrame>
  );
}
