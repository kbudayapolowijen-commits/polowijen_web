import Link from "next/link";
import {
  ArrowRight,
  CalendarBlank,
  CalendarCheck,
  ChatCenteredText,
  Clock,
  Drop,
  Newspaper,
  NotePencil,
  PlusCircle,
  Receipt,
  ShieldCheck,
  TrendUp,
  UsersThree,
  Wallet,
} from "@phosphor-icons/react/dist/ssr";
import { formatRupiah } from "@/lib/booking-rules";
import {
  ACTIVE_STATUSES,
  formatDateId,
  getBookings,
  getCounts,
  getPackages,
  requireAdmin,
  statusPill,
} from "@/lib/admin-data";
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
  const [user, bookings, packages, counts] = await Promise.all([
    requireAdmin(),
    getBookings(),
    getPackages(),
    getCounts(),
  ]);

  const active = bookings.filter((b) => ACTIVE_STATUSES.includes(b.status));
  const pending = bookings.filter((b) => b.status === "WAITING_VERIFICATION");
  const revenue = active
    .filter((b) => b.status === "CONFIRMED")
    .reduce((sum, b) => sum + Number(b.total_price), 0);
  const lockedDates = new Set(active.map((b) => b.visit_date)).size;
  const totalPax = active.reduce((sum, b) => sum + b.pax_count, 0);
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

  const packageShare = packages
    .map((p) => ({
      name: p.name,
      count: active.filter((b) => b.package_slug === p.slug).length,
      image: p.image_webp,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const maxShare = Math.max(1, ...packageShare.map((p) => p.count));

  const activity = [...bookings]
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .slice(0, 4);

  return (
    <AdminFrame user={user} active="RINGKASAN" counts={counts}>
      <AdminHeading
        kicker="KBP-OPS // RINGKASAN"
        title={`Rahayu, ${user.name.split(" ")[0]}.`}
        desc="Pusat kendali reservasi, tata kelola kuota sakral, dan pemeliharaan 1 grup per hari untuk pelestarian Topeng Malangan Polowijen."
        actions={
          <>
            <span className="a-kicker hidden sm:inline-flex">
              <Clock size={12} /> Jam Sanggar 08.00–16.30 WIB
            </span>
            <Link href="/admin/jadwal" className="a-btn a-btn-ghost">
              <CalendarBlank size={14} /> Kalender Kuota
            </Link>
            <Link href="/book/paket-edukasi" className="a-btn">
              <PlusCircle size={14} /> Tambah Reservasi
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat
          label="Kas Sanggar Masuk"
          value={formatRupiah(revenue).replace(",00", "")}
          note="Dari reservasi terverifikasi"
          icon={<Wallet size={17} />}
          tone="accent"
        />
        <AdminStat
          label="Okupansi Sakral"
          value={lockedDates}
          suffix="/ 30 hari"
          note={`${Math.round((lockedDates / 30) * 100)}% jadwal terkunci`}
          icon={<CalendarCheck size={17} />}
          tone="jade"
        />
        <AdminStat
          label="Rombongan Budaya"
          value={active.length}
          suffix="grup"
          note={`${totalPax} peserta terdaftar`}
          icon={<UsersThree size={17} />}
        />
        <AdminStat
          label="Tindakan Diperlukan"
          value={pending.length}
          suffix="slip"
          note={pending.length ? "Menunggu verifikasi admin" : "Antrean bersih"}
          icon={<Receipt size={17} />}
          tone="info"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <AdminSection
          title="Penanggalan Sasih KBP"
          note={`Okupansi sanggar — ${MONTHS[month - 1]} ${year}`}
          className="xl:col-span-5"
          action={
            <Link href="/admin/jadwal" className="a-label !text-[var(--accent)]">
              Detail &rarr;
            </Link>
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
                ? `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
                : "";
              const booking = day ? byDate.get(date) : undefined;
              const isToday = date === today;
              const tone = booking
                ? booking.status === "CONFIRMED"
                  ? "bg-[var(--jade-deep)] !text-[var(--secondary)]"
                  : booking.status === "WAITING_VERIFICATION"
                    ? "bg-[var(--accent)] !text-[var(--ink)]"
                    : "border border-[var(--tertiary)] text-[var(--tertiary)]"
                : "text-[var(--muted)]";
              return (
                <span
                  key={i}
                  title={booking ? `${booking.institution_name} — ${booking.status}` : undefined}
                  className={`flex aspect-square items-center justify-center rounded text-[0.7rem] font-mono ${tone} ${
                    isToday ? "outline outline-1 outline-offset-1 outline-[var(--accent)]" : ""
                  }`}
                >
                  {day ?? ""}
                </span>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-3 border-t border-[var(--line)] px-4 py-3 sm:px-5">
            {[
              ["bg-[var(--jade-deep)]", "Terkunci / Lunas"],
              ["bg-[var(--accent)]", "Menunggu DP"],
              ["bg-[var(--surface-3)]", "Luang"],
            ].map(([cls, label]) => (
              <span key={label} className="flex items-center gap-1.5 text-[0.65rem] text-[var(--muted)]">
                <span className={`h-2 w-2 rounded-sm ${cls}`} /> {label}
              </span>
            ))}
          </div>
          <p className="border-t border-[var(--line)] px-4 py-3 text-[0.65rem] leading-relaxed text-[var(--muted)] sm:px-5">
            * Reservasi wajib disahkan minimal H-7 untuk penyiapan material kriya dan sesaji tirta.
          </p>
        </AdminSection>

        <AdminSection
          title="Tindakan Diperlukan"
          note="Slip pembayaran menunggu verifikasi"
          className="xl:col-span-4"
          action={
            <Link href="/admin/verifikasi" className="a-label !text-[var(--accent)]">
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
                    className="block px-4 py-3.5 transition-colors hover:bg-[var(--surface-2)] sm:px-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[0.7rem] font-semibold text-[var(--accent-soft)]">
                          {b.booking_code}
                        </p>
                        <p className="mt-1 truncate text-xs font-semibold text-[var(--ink)]">
                          {b.institution_name}
                        </p>
                        <p className="mt-1 text-[0.65rem] text-[var(--muted)]">
                          {b.pax_count} pax · {formatRupiah(Number(b.total_price))}
                        </p>
                      </div>
                      <span className={`a-pill ${pill.cls}`}>{pill.label}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </AdminSection>

        <AdminSection
          title="Roster Operasional"
          note="Kunjungan terdekat"
          className="xl:col-span-3"
        >
          {upcoming.length === 0 ? (
            <EmptyState>Belum ada kunjungan terjadwal.</EmptyState>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {upcoming.map((b) => (
                <Link
                  key={b.id}
                  href={`/admin/jadwal/${b.booking_code}`}
                  className="block px-4 py-3.5 hover:bg-[var(--surface-2)] sm:px-5"
                >
                  <span className="a-label !text-[var(--accent)]">{formatDateId(b.visit_date)}</span>
                  <p className="mt-1.5 text-xs font-semibold text-[var(--ink)]">{b.institution_name}</p>
                  <p className="mt-1 text-[0.65rem] text-[var(--muted)]">
                    {b.pax_count} pax · {b.package_name}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </AdminSection>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <AdminSection
          title="Proporsi Reservasi"
          note={`${active.length} grup aktif terdaftar`}
          className="xl:col-span-5"
        >
          <div className="space-y-3 p-4 sm:p-5">
            {packageShare.map((p) => (
              <div key={p.name}>
                <div className="flex items-center justify-between gap-3 text-[0.7rem]">
                  <span className="truncate text-[var(--on-surface)]">{p.name}</span>
                  <span className="font-mono font-semibold text-[var(--muted)]">{p.count} grup</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface-3)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]"
                    style={{ width: `${(p.count / maxShare) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </AdminSection>

        <AdminSection
          title="Realtime Audit Trail"
          note="Aktivitas terkini"
          className="xl:col-span-4"
        >
          <div className="divide-y divide-[var(--line)]">
            {activity.map((b) => {
              const pill = statusPill(b.status);
              return (
                <div key={b.id} className="flex gap-3 px-4 py-3 sm:px-5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)]">
                    {b.status === "CONFIRMED" ? <ShieldCheck size={13} /> : b.status === "CANCELLED" ? <NotePencil size={13} /> : <Receipt size={13} />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[0.7rem] font-semibold text-[var(--on-surface)]">
                      {b.institution_name}
                    </p>
                    <p className="mt-0.5 truncate text-[0.65rem] text-[var(--muted)]">
                      {pill.label} · {b.booking_code}
                    </p>
                    <p className="mt-0.5 font-mono text-[0.6rem] text-[var(--muted)]">
                      {String(b.created_at).slice(0, 16).replace("T", " ")} WIB
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </AdminSection>

        <div className="xl:col-span-3">
          <div className="a-card h-full bg-[var(--surface-2)] p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded border border-[var(--line)] bg-[var(--surface-3)] text-[var(--secondary)]">
              <Drop size={17} />
            </span>
            <h3 className="a-display mt-4 text-sm text-[var(--ink)]">
              Prinsip Pelestarian 1 Hari 1 Kelompok
            </h3>
            <p className="mt-2 text-[0.7rem] leading-relaxed text-[var(--muted)]">
              Pembatasan kuota dijaga ketat untuk ketenangan pahat Topeng Malangan dan kemurnian
              mata air ritual Sumur Windu.
            </p>
            <div className="mt-4 flex items-center gap-2 border-t border-[var(--line)] pt-3">
              <ShieldCheck size={13} className="text-[var(--jade)]" />
              <span className="a-label">Dilindungi · 1 grup / hari</span>
            </div>
            <Link
              href="/admin/pengaturan"
              className="mt-4 inline-flex items-center gap-1.5 text-[0.7rem] font-semibold text-[var(--accent)]"
            >
              Lihat aturan adat <ArrowRight size={12} />
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Link href="/admin/jadwal" className="a-card flex flex-col gap-2 p-4 hover:bg-[var(--surface-2)]">
              <CalendarBlank size={16} className="text-[var(--tertiary)]" />
              <span className="text-[0.7rem] font-semibold text-[var(--on-surface)]">Kalender</span>
            </Link>
            <Link href="/admin/verifikasi" className="a-card flex flex-col gap-2 p-4 hover:bg-[var(--surface-2)]">
              <ChatCenteredText size={16} className="text-[var(--accent-soft)]" />
              <span className="text-[0.7rem] font-semibold text-[var(--on-surface)]">Verifikasi</span>
            </Link>
            <Link href="/admin/paket" className="a-card flex flex-col gap-2 p-4 hover:bg-[var(--surface-2)]">
              <TrendUp size={16} className="text-[var(--secondary)]" />
              <span className="text-[0.7rem] font-semibold text-[var(--on-surface)]">Paket</span>
            </Link>
            <Link href="/admin/konten" className="a-card flex flex-col gap-2 p-4 hover:bg-[var(--surface-2)]">
              <Newspaper size={16} className="text-[var(--muted)]" />
              <span className="text-[0.7rem] font-semibold text-[var(--on-surface)]">Konten</span>
            </Link>
          </div>
        </div>
      </div>
    </AdminFrame>
  );
}
