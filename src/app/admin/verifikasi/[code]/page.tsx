import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Bank,
  CheckCircle,
  Clock,
  Receipt,
  ShieldCheck,
  User,
  UsersThree,
  Wallet,
  WhatsappLogo,
} from "@phosphor-icons/react/dist/ssr";
import { formatDateId, formatRupiah } from "@/shared/format";
import { statusPill } from "@/shared/status";
import { getBookings, getCounts } from "@/infrastructure/db/repositories/booking";
import { getSiteSettings } from "@/infrastructure/db/repositories/settings";
import { requireAdmin } from "@/application/auth/require-admin";
import {
  AdminFrame,
  AdminHeading,
  AdminSection,
  AdminStat,
} from "@/components/admin/AdminFrame";
import { BookingOpsPanel } from "@/components/admin/BookingOpsPanel";
import { VerificationActions } from "@/components/admin/VerificationActions";
import { ProofModal } from "@/components/admin/ProofModal";

export const dynamic = "force-dynamic";

export default async function AdminVerificationDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const [user, bookings, counts, settings, { code }] = await Promise.all([
    requireAdmin(),
    getBookings(),
    getCounts(),
    getSiteSettings(),
    params,
  ]);
  const booking = bookings.find((b) => b.booking_code === decodeURIComponent(code).toUpperCase());
  if (!booking) notFound();

  const pill = statusPill(booking.status);
  const total = Number(booking.total_price);
  const dpEstimate = Math.round((total * settings.dp_percent) / 100);
  const dpPaid = Number(booking.dp_amount || 0);
  const remaining = Math.max(0, total - dpPaid);

  const waMessage = encodeURIComponent(
    `Halo Kak ${booking.coordinator_name} (${booking.institution_name}), terkait reservasi ${booking.booking_code} pada ${formatDateId(booking.visit_date)} di Kampung Budaya Polowijen. Status saat ini: ${pill.label}.`
  );

  const rows = [
    ["Kode reservasi", booking.booking_code],
    ["Sumber", booking.source === "ADMIN" ? "Input Manual Admin" : "Web Publik"],
    ["Tanggal kunjungan", formatDateId(booking.visit_date)],
    ["Jumlah peserta", `${booking.pax_count} pax`],
    ["Koordinator", booking.coordinator_name],
    ["Email", booking.coordinator_email],
    ["WhatsApp", booking.whatsapp_number],
    ["Paket", booking.package_name],
  ];

  return (
    <AdminFrame user={user} active="VERIFIKASI" counts={counts}>
      <AdminHeading
        kicker="Verifikasi &amp; Operasional"
        title={booking.booking_code}
        desc={`${booking.institution_name} · ${booking.package_name} · ${formatDateId(booking.visit_date)}`}
        back={{ href: "/admin/verifikasi", label: "Kembali ke antrean verifikasi" }}
        actions={
          <>
            <span className={`a-pill ${pill.cls}`}>{pill.label}</span>
            {booking.payment_proof_webp && (
              <ProofModal src={booking.payment_proof_webp} label="Perbesar Bukti" />
            )}
          </>
        }
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <AdminStat
          label="Total Tagihan"
          value={formatRupiah(total).replace(",00", "")}
          note={booking.price_type === "PER_PERSON" ? "Per peserta" : "Tarif rombongan"}
          icon={<Wallet size={17} />}
          tone="accent"
        />
        <AdminStat
          label="DP Tercatat / Sisa"
          value={formatRupiah(dpPaid).replace(",00", "")}
          note={`Target DP ${settings.dp_percent}%: ${formatRupiah(dpEstimate)} · Sisa: ${formatRupiah(remaining)}`}
          icon={<Receipt size={17} />}
        />
        <AdminStat
          label="Peserta"
          value={booking.pax_count}
          suffix="pax"
          note={`Kuota paket ${booking.min_pax}–${booking.max_pax} org`}
          icon={<UsersThree size={17} />}
          tone="jade"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <AdminSection
            title="Inspeksi Bukti Transfer"
            note="Cocokkan nominal transfer, pengirim, dan tanggal transaksi"
          >
            <div className="p-4 sm:p-5">
              {booking.payment_proof_webp ? (
                <div className="a-card-soft flex flex-col items-center gap-4 p-4 sm:flex-row sm:items-start">
                  <div className="aspect-[4/3] w-full max-w-xs shrink-0 overflow-hidden rounded bg-[var(--surface-3)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={booking.payment_proof_webp}
                      alt="Bukti pembayaran"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="a-display text-sm text-[var(--ink)]">Bukti diunggah pengunjung</p>
                    <p className="mt-2 text-[0.7rem] leading-relaxed text-[var(--muted)]">
                      Periksa nominal mutasi rekening sebelum mencatat DP masuk dan mengonfirmasi
                      jadwal kunjungan.
                    </p>
                    <div className="mt-3">
                      <ProofModal src={booking.payment_proof_webp} label="Buka Layar Penuh" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="a-card-soft px-5 py-8 text-center text-xs text-[var(--muted)]">
                  Belum ada bukti transfer WebP terunggah. Untuk transaksi tunai/WhatsApp langsung,
                  catat nominal DP masuk pada panel operasional di kanan.
                </div>
              )}
            </div>
          </AdminSection>

          <AdminSection
            title="Edit Jadwal, DP &amp; Penugasan Pemandu"
            note="Ubah tanggal (reschedule), catat pembayaran DP, dan assign pemandu"
          >
            <BookingOpsPanel
              bookingId={booking.id}
              initialVisitDate={booking.visit_date}
              initialStatus={booking.status}
              initialGuideName={booking.guide_name}
              initialAdminNotes={booking.admin_notes}
              initialDpAmount={dpPaid}
              totalPrice={total}
              dpPercent={settings.dp_percent}
            />
          </AdminSection>

          <AdminSection title="Profil Pemohon &amp; Rombongan" note="Data dari formulir reservasi">
            <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
              {rows.map(([label, value]) => (
                <div key={label} className="a-card-soft p-3">
                  <p className="a-label">{label}</p>
                  <p className="mt-1.5 break-words text-xs font-semibold text-[var(--on-surface)]">
                    {value}
                  </p>
                </div>
              ))}
              {booking.notes && (
                <div className="a-card-soft p-3 sm:col-span-2">
                  <p className="a-label">Permintaan / catatan tamu</p>
                  <p className="mt-1.5 text-xs text-[var(--on-surface)]">{booking.notes}</p>
                </div>
              )}
            </div>
          </AdminSection>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <AdminSection title="Tindakan Cepat Status" note="Perubahan langsung memperbarui E-Ticket">
            <div className="p-4 sm:p-5">
              <VerificationActions bookingId={booking.id} status={booking.status} />
              <p className="mt-4 flex items-start gap-2 text-[0.65rem] leading-relaxed text-[var(--muted)]">
                <CheckCircle size={12} className="mt-0.5 shrink-0 text-[var(--jade)]" />
                Konfirmasi mengunci tanggal kunjungan. Membatalkan membuka kembali slot untuk grup
                lain.
              </p>
              <a
                href={`https://wa.me/62${booking.whatsapp_number.replace(/[^0-9]/g, "").replace(/^0/, "")}?text=${waMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="a-btn a-btn-ghost mt-4 w-full"
              >
                <WhatsappLogo size={14} /> Hubungi Koordinator via WA
              </a>
              <div className="mt-3 flex flex-wrap gap-4">
                <Link
                  href={`/booking/${booking.booking_code}`}
                  className="a-label !text-[var(--accent)] hover:underline"
                >
                  Lihat e-ticket &rarr;
                </Link>
                <Link
                  href={`/admin/jadwal/${booking.booking_code}`}
                  className="a-label !text-[var(--ink)] hover:underline"
                >
                  Lembar operasional jadwal &rarr;
                </Link>
              </div>
            </div>
          </AdminSection>

          <AdminSection title="Rincian Finansial" note={`INV-${booking.booking_code}`}>
            <div className="space-y-3 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] pb-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--ink)]">{booking.package_name}</p>
                  <p className="mt-1 text-[0.65rem] text-[var(--muted)]">
                    {booking.pax_count} pax · {booking.price_type}
                  </p>
                </div>
                <p className="font-mono text-xs font-semibold text-[var(--on-surface)]">
                  {formatRupiah(total)}
                </p>
              </div>
              <div className="flex items-center justify-between text-[0.75rem]">
                <span className="text-[var(--muted)]">Acuan DP ({settings.dp_percent}%)</span>
                <span className="font-mono text-[var(--ink)]">{formatRupiah(dpEstimate)}</span>
              </div>
              <div className="flex items-center justify-between text-[0.75rem]">
                <span className="text-[var(--muted)]">DP / Pembayaran tercatat</span>
                <span className="font-mono font-semibold text-[var(--jade)]">
                  {formatRupiah(dpPaid)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--line)] pt-3">
                <span className="a-label">Sisa pelunasan</span>
                <span className="a-display text-lg text-[var(--accent)]">
                  {formatRupiah(remaining)}
                </span>
              </div>
            </div>
          </AdminSection>

          <AdminSection title="Rekening Resmi Sanggar" note="Diambil dari Pengaturan">
            <div className="p-4 sm:p-5">
              <p className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                <Bank size={14} className="text-[var(--jade)]" /> {settings.bank_name}
              </p>
              <p className="mt-2 font-mono text-[0.75rem] break-all text-[var(--on-surface)]">
                {settings.bank_account}
              </p>
              <p className="mt-1 text-[0.65rem] text-[var(--muted)]">
                a.n. {settings.bank_holder}
              </p>
            </div>
          </AdminSection>

          <div className="a-card bg-[var(--surface-2)] p-4 sm:p-5">
            <p className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
              <User size={14} /> Pemeriksa &amp; Pemandu
            </p>
            <p className="mt-1.5 text-xs text-[var(--muted)]">
              Admin sesi: <strong className="text-[var(--ink)]">{user.name}</strong>
              {booking.guide_name ? ` · Pemandu: ${booking.guide_name}` : ""}
            </p>
            <p className="mt-1 font-mono text-[0.65rem] text-[var(--muted)]">
              <Clock size={11} className="mr-1 inline" />
              Dibuat {String(booking.created_at).slice(0, 16).replace("T", " ")} WIB
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[0.65rem] text-[var(--muted)]">
              <ShieldCheck size={12} className="text-[var(--jade)]" /> Terhubung ke kalender kuota
            </p>
          </div>
        </div>
      </div>
    </AdminFrame>
  );
}
