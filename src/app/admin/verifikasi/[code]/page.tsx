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
import { formatPaymentMethodLabel } from "@/core/booking/rules";
import { formatDateId, formatRupiah } from "@/shared/format";
import { statusPill } from "@/shared/status";
import { getBookings, getCounts, listPaymentProofs } from "@/infrastructure/db/repositories/booking";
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
import { PaymentProofDecision, ResolveRefundButton } from "@/components/admin/PaymentProofDecision";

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
  const proofs = await listPaymentProofs(booking.id);

  const pill = statusPill(booking.status);
  const total = Number(booking.total_price);
  const visitTime = booking.visit_time || "10:00";
  const paymentMethodLabel = formatPaymentMethodLabel(booking.payment_method);

  const waMessage = encodeURIComponent(
    `Halo Kak ${booking.coordinator_name} (${booking.institution_name}), terkait reservasi ${booking.booking_code} pada ${formatDateId(booking.visit_date)} pukul ${visitTime} WIB di Kampung Budaya Polowijen. Status saat ini: ${pill.label}.`
  );

  const rows = [
    ["Kode reservasi", booking.booking_code],
    ["Sumber", booking.source === "ADMIN" ? "Input Manual Admin" : "Web Publik"],
    ["Tanggal & jam kunjungan", `${formatDateId(booking.visit_date)} · ${visitTime} WIB`],
    ["Metode pembayaran", paymentMethodLabel],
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
            {proofs.length > 0 && (
              <ProofModal src={`/api/bookings/proofs/${proofs[0].id}?code=${encodeURIComponent(booking.booking_code)}`} label="Perbesar Bukti" />
            )}
          </>
        }
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <AdminStat
          label="Total Tagihan"
          value={formatRupiah(total).replace(",00", "")}
          note={`Dana disahkan ${formatRupiah(Number(booking.dp_amount))}`}
          icon={<Wallet size={17} />}
          tone="accent"
        />
        <AdminStat
          label="Metode &amp; Bukti"
          value={paymentMethodLabel}
          note={`${proofs.length} bukti pembayaran tercatat`}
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
          <AdminSection title="Pemeriksaan Bukti Pembayaran" note="Periksa mutasi rekening sebelum mengesahkan setiap nominal">
            <div className="space-y-4 p-4 sm:p-5">
              {proofs.length === 0 && <p className="text-xs text-[var(--muted)]">Belum ada bukti pembayaran.</p>}
              {proofs.map((proof, index) => <div key={proof.id} className="a-card-soft p-4">
                <p className="a-label">Bukti {index + 1} · {proof.verification_status}</p>
                <p className="mt-2 text-xs text-[var(--ink)]">{proof.verification_reason}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">Nominal OCR: {proof.detected_amount === null ? "Belum terbaca" : formatRupiah(proof.detected_amount)}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">Keyakinan OCR: {proof.ocr_confidence === null ? "Tidak tersedia" : `${proof.ocr_confidence}%`}</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/bookings/proofs/${proof.id}?code=${encodeURIComponent(booking.booking_code)}`} alt={`Bukti pembayaran ${index + 1}`} className="mt-3 max-h-72 w-full rounded object-contain" />
                <div className="mt-2"><ProofModal src={`/api/bookings/proofs/${proof.id}?code=${encodeURIComponent(booking.booking_code)}`} label="Perbesar Bukti" /></div>
                <PaymentProofDecision bookingId={booking.id} proofId={proof.id}
                  detectedAmount={proof.detected_amount} confirmedAmount={proof.confirmed_amount} />
              </div>)}
            </div>
          </AdminSection>

          <AdminSection
            title="Edit Jadwal, Metode Bayar &amp; Pemandu"
            note="Ubah tanggal/jam (reschedule), metode pembayaran, dan assign pemandu"
          >
            <BookingOpsPanel
              bookingId={booking.id}
              initialVisitDate={booking.visit_date}
              initialVisitTime={visitTime}
              initialPaymentMethod={booking.payment_method}
              packageSlug={booking.package_slug}
              initialStatus={booking.status}
              initialGuideName={booking.guide_name}
              initialAdminNotes={booking.admin_notes}
              paymentManaged={booking.source === "WEB" && proofs.length > 0}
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
              <VerificationActions bookingId={booking.id} status={booking.status}
                canConfirm={!booking.refund_requested_at && (booking.source === "ADMIN" || Number(booking.dp_amount) >= total)}
                canCancel={Number(booking.dp_amount) === 0} />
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
                <span className="text-[var(--muted)]">Metode Pembayaran</span>
                <span className="font-mono font-semibold text-[var(--ink)]">{paymentMethodLabel}</span>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--line)] pt-3">
                <span className="a-label">Sisa Tagihan</span>
                <span className="a-display text-lg text-[var(--accent)]">
                  {formatRupiah(Math.max(0, total - Number(booking.dp_amount)))}
                </span>
              </div>
              {booking.payment_hold_expires_at && <p className="text-xs text-[var(--muted)]">Tanggal ditahan sampai {new Date(booking.payment_hold_expires_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB.</p>}
              {booking.refund_requested_at && <div className="rounded border border-[var(--line)] p-3 text-xs">
                <p className="font-semibold">Permintaan pengembalian dana</p>
                <p className="mt-1">Hubungi pelanggan melalui WhatsApp, pastikan dana yang masuk, lalu catat penyelesaiannya.</p>
                {booking.refund_resolved_at ? <p className="mt-2">Selesai: {formatRupiah(Number(booking.refund_amount || 0))}. {booking.refund_note}</p>
                  : <ResolveRefundButton bookingId={booking.id} confirmedAmount={Number(booking.dp_amount)} />}
              </div>}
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
