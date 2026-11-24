import Link from "next/link";
import {
  ArrowRight,
  MagnifyingGlass,
  NotePencil,
  Receipt,
  ShieldCheck,
  Wallet,
} from "@phosphor-icons/react/dist/ssr";
import { formatDateId, formatRupiah } from "@/shared/format";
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
  const activity = [...allBookings]
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .slice(0, 4);

  return (
    <AdminFrame user={user} active="VERIFIKASI" counts={counts}>
      <AdminHeading
        kicker="Verifikasi"
        title="Konfirmasi Pembayaran"
        desc="Periksa bukti transfer, lalu kunci kuota kunjungan."
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <AdminStat
          label="Menunggu Verifikasi"
          value={pending.length}
          suffix="rombongan"
          note={formatRupiah(pendingValue)}
          tone="accent"
        />
        <AdminStat
          label="Menunggu DP"
          value={waitingDp.length}
          suffix="slot"
          note="Belum mengunggah bukti"
        />
        <AdminStat
          label="Terkonfirmasi"
          value={confirmed.length}
          suffix="grup"
          note={formatRupiah(confirmedValue)}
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

      <div className="mt-6">
        <AdminSection title="Jejak Audit" note="Perubahan status terbaru">
          <div className="divide-y divide-[var(--line)]">
            {activity.map((b) => {
              const pill = statusPill(b.status);
              return (
                <div key={b.id} className="flex gap-3 px-5 py-3.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)]">
                    {b.status === "CONFIRMED" ? <ShieldCheck size={13} /> : b.status === "CANCELLED" ? <NotePencil size={13} /> : <Receipt size={13} />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--on-surface)]">{b.institution_name}</p>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      {pill.label} · {b.booking_code}
                    </p>
                    <p className="mt-0.5 font-mono text-[0.6875rem] text-[var(--muted)]">
                      {String(b.created_at).slice(0, 16).replace("T", " ")} WIB
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </AdminSection>
      </div>

      <div className="mt-6 a-card flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-2)] px-5 py-4">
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
