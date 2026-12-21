import Link from "next/link";
import {
  ArrowRight,
  DownloadSimple,
  MagnifyingGlass,
  NotePencil,
  Receipt,
  ShieldCheck,
  Wallet,
} from "@phosphor-icons/react/dist/ssr";
import { formatPaymentMethodLabel } from "@/core/booking/rules";
import { formatDateId, formatRupiah } from "@/shared/format";
import { statusPill } from "@/shared/status";
import { getBookings, getCounts } from "@/infrastructure/db/repositories/booking";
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

const STATUS_TABS = [
  { key: "ALL", label: "Semua" },
  { key: "WAITING_VERIFICATION", label: "Menunggu Validasi" },
  { key: "PAYMENT_REVIEW", label: "Perlu Ditinjau" },
  { key: "PARTIAL_PAYMENT", label: "Pembayaran Sebagian" },
  { key: "PARTIAL_HOLD", label: "Ditahan 24 Jam" },
  { key: "PENDING_PAYMENT", label: "Menunggu Pembayaran" },
  { key: "CONFIRMED", label: "Terkonfirmasi" },
  { key: "COMPLETED", label: "Selesai" },
  { key: "CANCELLED", label: "Dibatalkan" },
];

export default async function AdminVerifikasiPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const [user, allBookings, counts, packages, { q, status }] = await Promise.all([
    requireAdmin(),
    getBookings(),
    getCounts(),
    listActivePackages(),
    searchParams,
  ]);

  const statusFilter = STATUS_TABS.some((t) => t.key === status) ? status! : "ALL";
  const query = (q || "").trim().toLowerCase();

  const bookings = allBookings.filter((b) => {
    if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
    if (!query) return true;
    return (
      b.booking_code.toLowerCase().includes(query) ||
      b.institution_name.toLowerCase().includes(query) ||
      b.coordinator_name.toLowerCase().includes(query) ||
      b.whatsapp_number.toLowerCase().includes(query)
    );
  });

  const pending = allBookings.filter((b) => ["WAITING_VERIFICATION", "PAYMENT_REVIEW", "PARTIAL_PAYMENT", "PARTIAL_HOLD"].includes(b.status));
  const waitingDp = allBookings.filter((b) => b.status === "PENDING_PAYMENT");
  const settled = allBookings.filter(
    (b) => b.status === "CONFIRMED" || b.status === "COMPLETED"
  );
  const pendingValue = pending.reduce((s, b) => s + Number(b.total_price), 0);
  const settledValue = settled.reduce((s, b) => s + Number(b.total_price), 0);
  const activity = [...allBookings]
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    .slice(0, 5);

  const exportUrl =
    statusFilter === "ALL"
      ? "/api/admin/export"
      : `/api/admin/export?status=${encodeURIComponent(statusFilter)}`;

  return (
    <AdminFrame user={user} active="VERIFIKASI" counts={counts}>
      <AdminHeading
        kicker="Verifikasi &amp; Reservasi"
        title="Konfirmasi Pembayaran &amp; Data Rombongan"
        desc="Periksa bukti transfer, catat booking manual WhatsApp/Walk-in, atau ekspor laporan."
        actions={
          <>
            <a href={exportUrl} className="a-btn a-btn-ghost">
              <DownloadSimple size={14} weight="bold" /> Ekspor CSV
            </a>
            <ManualBookingModal packages={packages} />
          </>
        }
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <AdminStat
          label="Menunggu Validasi"
          value={pending.length}
          suffix="rombongan"
          note={formatRupiah(pendingValue)}
          tone="accent"
        />
        <AdminStat
          label="Menunggu Pembayaran"
          value={waitingDp.length}
          suffix="slot"
          note="Belum mengunggah bukti"
        />
        <AdminStat
          label="Terkonfirmasi &amp; Selesai"
          value={settled.length}
          suffix="grup"
          note={formatRupiah(settledValue)}
        />
      </div>

      {/* Status Filter Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {STATUS_TABS.map((t) => {
          const count =
            t.key === "ALL"
              ? allBookings.length
              : allBookings.filter((b) => b.status === t.key).length;
          const href =
            t.key === "ALL"
              ? query
                ? `/admin/verifikasi?q=${encodeURIComponent(q || "")}`
                : "/admin/verifikasi"
              : `/admin/verifikasi?status=${t.key}${query ? `&q=${encodeURIComponent(q || "")}` : ""}`;
          return (
            <Link
              key={t.key}
              href={href}
              className={`a-pill ${
                statusFilter === t.key ? "a-pill--wait" : "a-pill--muted"
              } !px-3 !py-1.5`}
            >
              {t.label} ({count})
            </Link>
          );
        })}
      </div>

      <div className="mt-4">
        <AdminSection
          title="Antrean Pembayaran &amp; Kuota Masuk"
          note={`${bookings.length} reservasi ditemukan`}
          action={
            <form method="get" className="relative">
              {statusFilter !== "ALL" && (
                <input type="hidden" name="status" value={statusFilter} />
              )}
              <MagnifyingGlass
                size={13}
                className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--muted)]"
              />
              <input
                name="q"
                defaultValue={q || ""}
                placeholder="Kode / institusi / WA..."
                aria-label="Cari reservasi"
                className="a-field w-52 !py-1.5 !pl-8 text-xs"
              />
            </form>
          }
        >
          {bookings.length === 0 ? (
            <EmptyState>Tidak ada reservasi cocok untuk filter atau pencarian ini.</EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="a-table min-w-[920px]">
                <thead>
                  <tr>
                    <th>Kode &amp; Rombongan</th>
                    <th>Jadwal &amp; Jam</th>
                    <th>Paket &amp; Peserta</th>
                    <th>Pembayaran (100%)</th>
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
                          <div className="flex items-center gap-2">
                            <p className="font-mono text-[0.7rem] font-semibold text-[var(--accent)]">
                              {b.booking_code}
                            </p>
                            {b.source === "ADMIN" && (
                              <span className="a-pill a-pill--muted !px-1.5 !py-0.5 !text-[9px]">
                                MANUAL
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs font-semibold text-[var(--ink)]">
                            {b.institution_name}
                          </p>
                          <p className="mt-0.5 text-[0.65rem] text-[var(--muted)]">
                            {b.coordinator_name} · {b.whatsapp_number}
                          </p>
                        </td>
                        <td>
                          <p className="text-[0.75rem] text-[var(--on-surface)]">
                            {formatDateId(b.visit_date)} · {b.visit_time || "10:00"} WIB
                          </p>
                          <p className="mt-0.5 text-[0.65rem] text-[var(--muted)]">
                            {b.guide_name ? `PIC: ${b.guide_name}` : "1 grup / hari"}
                          </p>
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
                            {formatPaymentMethodLabel(b.payment_method)} ·{" "}
                            {b.has_payment_proof ? "Bukti diunggah" : "Belum ada bukti"}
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
                            Kelola <ArrowRight size={12} />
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
        <AdminSection title="Aktivitas Reservasi Terbaru" note="Catatan kronologis sistem">
          <div className="divide-y divide-[var(--line)]">
            {activity.map((b) => {
              const pill = statusPill(b.status);
              return (
                <div key={b.id} className="flex gap-3 px-5 py-3.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)]">
                    {b.status === "CONFIRMED" || b.status === "COMPLETED" ? (
                      <ShieldCheck size={13} />
                    ) : b.status === "CANCELLED" ? (
                      <NotePencil size={13} />
                    ) : (
                      <Receipt size={13} />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--on-surface)]">{b.institution_name}</p>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      {pill.label} · {b.booking_code} · Sumber {b.source || "WEB"}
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
          Rekap kas mengikuti transaksi Terkonfirmasi dan Selesai Berkunjung.
        </p>
        <Link href="/admin/jadwal" className="a-btn a-btn-ghost">
          Lihat Jadwal &rarr;
        </Link>
      </div>
    </AdminFrame>
  );
}
