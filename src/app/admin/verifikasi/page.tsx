import Link from "next/link";
import {
  ArrowRight,
  Bank,
  CheckCircle,
  Clock,
  MagnifyingGlass,
  Receipt,
  Timer,
  Wallet,
} from "@phosphor-icons/react/dist/ssr";
import { formatRupiah } from "@/lib/booking-rules";
import {
  ACTIVE_STATUSES,
  formatDateId,
  getBookings,
  getCounts,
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

export default async function AdminVerifikasiPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [user, allBookings, counts, { q }] = await Promise.all([
    requireAdmin(),
    getBookings(),
    getCounts(),
    searchParams,
  ]);

  const query = (q || "").trim().toLowerCase();
  const bookings = query
    ? allBookings.filter(
        (b) =>
          b.booking_code.toLowerCase().includes(query) ||
          b.institution_name.toLowerCase().includes(query) ||
          b.coordinator_name.toLowerCase().includes(query)
      )
    : allBookings;

  const pending = bookings.filter((b) => b.status === "WAITING_VERIFICATION");
  const waitingDp = bookings.filter((b) => b.status === "PENDING_PAYMENT");
  const confirmed = bookings.filter((b) => b.status === "CONFIRMED");
  const pendingValue = pending.reduce((s, b) => s + Number(b.total_price), 0);
  const confirmedValue = confirmed.reduce((s, b) => s + Number(b.total_price), 0);

  return (
    <AdminFrame user={user} active="VERIFIKASI" counts={counts}>
      <AdminHeading
        kicker="KBP-OPS // OPR-04"
        title="Konfirmasi Pembayaran"
        desc="Validasi bukti transfer dan kunci kuota. Setiap tanggal kunjungan dibatasi ketat satu grup demi preservasi Sumur Windu."
        actions={
          <span className="a-kicker hidden sm:inline-flex">
            <Bank size={12} /> Sinkron Mutasi Rekening
          </span>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat
          label="Menunggu Verifikasi"
          value={pending.length}
          suffix="rombongan"
          note={formatRupiah(pendingValue)}
          icon={<Receipt size={17} />}
          tone="accent"
        />
        <AdminStat
          label="Menunggu DP"
          value={waitingDp.length}
          suffix="slot"
          note="Belum mengunggah bukti"
          icon={<Timer size={17} />}
        />
        <AdminStat
          label="Terkonfirmasi"
          value={confirmed.length}
          suffix="grup"
          note={formatRupiah(confirmedValue)}
          icon={<CheckCircle size={17} />}
          tone="jade"
        />
        <AdminStat
          label="Kapasitas Slot"
          value={new Set(ACTIVE_STATUSES.flatMap((s) => bookings.filter((b) => b.status === s).map((b) => b.visit_date))).size}
          suffix="/ 30 hari"
          note="Jadwal aktif terpakai"
          icon={<Clock size={17} />}
          tone="info"
        />
      </div>

      <div className="mt-6">
        <AdminSection
          title="Antrean Pembayaran &amp; Kuota Masuk"
          note={`${bookings.length} reservasi ditemukan`}
          action={
            <form method="get" className="relative">
              <MagnifyingGlass
                size={13}
                className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--muted)]"
              />
              <input
                name="q"
                defaultValue={q || ""}
                placeholder="Kode / institusi..."
                aria-label="Cari reservasi"
                className="a-field w-48 !py-1.5 !pl-8 text-xs"
              />
            </form>
          }
        >
          {bookings.length === 0 ? (
            <EmptyState>Tidak ada reservasi cocok untuk pencarian ini.</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="a-table min-w-[900px]">
                <thead>
                  <tr>
                    <th>Kode &amp; Rombongan</th>
                    <th>Jadwal Sakral</th>
                    <th>Paket &amp; Peserta</th>
                    <th>Nominal</th>
                    <th>Status</th>
                    <th>Tindakan</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => {
                    const pill = statusPill(b.status);
                    return (
                      <tr key={b.id}>
                        <td>
                          <p className="font-mono text-[0.7rem] font-semibold text-[var(--accent-soft)]">
                            {b.booking_code}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-[var(--ink)]">
                            {b.institution_name}
                          </p>
                          <p className="mt-0.5 text-[0.65rem] text-[var(--muted)]">
                            {b.coordinator_name}
                          </p>
                        </td>
                        <td>
                          <p className="text-[0.75rem] text-[var(--on-surface)]">
                            {formatDateId(b.visit_date)}
                          </p>
                          <p className="mt-0.5 a-label">1 grup / hari</p>
                        </td>
                        <td>
                          <p className="text-[0.75rem] text-[var(--on-surface)]">{b.package_name}</p>
                          <p className="mt-0.5 text-[0.65rem] text-[var(--muted)]">{b.pax_count} pax</p>
                        </td>
                        <td>
                          <p className="font-mono text-xs font-semibold text-[var(--ink)]">
                            {formatRupiah(Number(b.total_price))}
                          </p>
                          <p className="mt-0.5 text-[0.65rem] text-[var(--muted)]">
                            {b.payment_proof_webp ? "Bukti diunggah" : "Bukti belum ada"}
                          </p>
                        </td>
                        <td>
                          <span className={`a-pill ${pill.cls}`}>{pill.label}</span>
                        </td>
                        <td>
                          <Link
                            href={`/admin/verifikasi/${b.booking_code}`}
                            className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-[var(--accent)] hover:underline"
                          >
                            Periksa Detail <ArrowRight size={12} />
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

      <div className="mt-4 a-card flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-2)] px-5 py-4">
        <p className="flex items-center gap-2 text-[0.7rem] text-[var(--muted)]">
          <Wallet size={14} className="text-[var(--jade)]" />
          Buku kas digital mengikuti status reservasi. Perubahan status tercatat pada jejak audit.
        </p>
        <Link href="/admin/jadwal" className="a-btn a-btn-ghost">
          Lihat Jadwal &rarr;
        </Link>
      </div>
    </AdminFrame>
  );
}
