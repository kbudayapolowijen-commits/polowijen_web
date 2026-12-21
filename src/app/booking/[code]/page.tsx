import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Bank,
  CalendarBlank,
  CheckCircle,
  Clock,
  MapPin,
  Ticket,
  UserCheck,
  UsersThree,
  WhatsappLogo,
  XCircle,
} from "@phosphor-icons/react/dist/ssr";
import { formatPaymentMethodLabel } from "@/core/booking/rules";
import { getSessionUser } from "@/infrastructure/auth/session";
import { getBookingDetail, getCounts, listUserBookings, listPaymentProofs } from "@/infrastructure/db/repositories/booking";
import { getSiteSettings } from "@/infrastructure/db/repositories/settings";
import { formatDateId, formatRupiah } from "@/shared/format";
import { statusPill } from "@/shared/status";
import { DashboardShell } from "@/components/DashboardShell";
import { PaymentProofUploader } from "@/components/PaymentProofUploader";
import { PrintButton } from "@/components/admin/PrintButton";
import { VisitorBookingActions } from "@/components/visitor/VisitorBookingActions";

export const dynamic = "force-dynamic";

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const cleanCode = decodeURIComponent(code).trim().toUpperCase();

  const [user, booking, settings] = await Promise.all([
    getSessionUser(),
    getBookingDetail(cleanCode),
    getSiteSettings(),
  ]);

  if (!booking) {
    notFound();
  }
  const proofs = await listPaymentProofs(booking.id);

  let counts: { pending?: number } | undefined = undefined;
  if (user?.role === "ADMIN") {
    counts = await getCounts();
  } else if (user) {
    const myBookings = await listUserBookings(user.id, user.email);
    counts = {
      pending: myBookings.filter(
        (b) => ["PENDING_PAYMENT", "WAITING_VERIFICATION", "PAYMENT_REVIEW", "PARTIAL_PAYMENT", "PARTIAL_HOLD"].includes(b.status)
      ).length,
    };
  }

  const isOwner = Boolean(
    user &&
      (user.role === "ADMIN" ||
        booking.user_id === user.id ||
        booking.coordinator_email.toLowerCase() === user.email.toLowerCase())
  );

  const pill = statusPill(booking.status);
  const statusDesc =
    booking.status === "COMPLETED"
      ? "Rombongan telah menyelesaikan kunjungan di Kampung Budaya Polowijen. Terima kasih telah melestarikan warisan budaya bersama kami."
      : booking.status === "CONFIRMED"
        ? "Pembayaran telah divalidasi Admin. Tunjukkan Kode Booking E-Ticket ini saat rombongan tiba di Kampung Budaya Polowijen."
        : booking.status === "WAITING_VERIFICATION"
          ? "Bukti pembayaran telah diterima. Admin sedang memastikan dana masuk."
          : ["PAYMENT_REVIEW", "PARTIAL_PAYMENT", "PARTIAL_HOLD"].includes(booking.status)
            ? "Bukti sedang ditinjau. Jika dana yang masuk kurang, unggah bukti pelunasan atau minta pengembalian dana. Tanggal ditahan 24 jam hanya setelah admin memastikan pembayaran sebagian."
          : booking.status === "CANCELLED"
            ? "Pesanan ini telah dibatalkan dan tanggal kunjungan dibuka kembali untuk grup lain."
            : "Tanggal kunjungan telah dicatat untuk grup Anda. Silakan lakukan pembayaran penuh (100%) dan unggah bukti pembayaran di samping.";

  const total = Number(booking.total_price);
  const visitTime = booking.visit_time || "10:00";
  const paymentMethodLabel = formatPaymentMethodLabel(booking.payment_method);

  const waText = encodeURIComponent(
    `Halo Admin Kampung Budaya Polowijen, saya ${booking.coordinator_name} dari ${booking.institution_name}. Ingin mengonfirmasi booking kunjungan:\n- Kode Booking: ${booking.booking_code}\n- Paket: ${booking.package_name}\n- Jadwal: ${formatDateId(booking.visit_date)}, pukul ${visitTime} WIB\n- Peserta: ${booking.pax_count} orang\n- Metode Bayar: ${paymentMethodLabel}\n- Total Pembayaran (100%): ${formatRupiah(total)}`
  );

  return (
    <DashboardShell
      user={user}
      variant={user?.role === "ADMIN" ? "admin" : user ? "user" : "guest"}
      active={user?.role === "ADMIN" ? "VERIFIKASI" : user ? "HISTORY" : "TRACK"}
      counts={counts}
    >
      <main id="main-content" className="admin-scope min-h-dvh bg-[var(--ground)]">
        <div className="phi-container-narrow pt-8 pb-28 lg:pt-10 lg:pb-20">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="a-kicker">E-Ticket Kunjungan Resmi</span>
              {user && (
                <div className="mt-1">
                  <Link
                    href={user.role === "ADMIN" ? `/admin/verifikasi/${booking.booking_code}` : "/my-bookings"}
                    className="a-label inline-block !text-[var(--accent)] hover:underline"
                  >
                    &larr;{" "}
                    {user.role === "ADMIN"
                      ? "Kembali ke Verifikasi Admin"
                      : "Kembali ke Daftar Pesanan Saya"}
                  </Link>
                </div>
              )}
            </div>

            <PrintButton label="Cetak E-Ticket" />
          </div>

          {/* Status Header Banner */}
          <div className="a-card mb-6 p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <span className="a-label block">Kode Booking Kunjungan (Check-in)</span>
                <h1 className="mt-1 font-mono text-2xl font-extrabold text-[var(--ink)] sm:text-4xl">
                  {booking.booking_code}
                </h1>
              </div>

              <span className={`a-pill self-start !px-3.5 !py-1.5 text-xs sm:self-center ${pill.cls}`}>
                {booking.status === "CONFIRMED" || booking.status === "COMPLETED" ? (
                  <CheckCircle size={15} weight="fill" />
                ) : booking.status === "CANCELLED" ? (
                  <XCircle size={15} weight="fill" />
                ) : (
                  <Clock size={15} weight="fill" />
                )}
                <span>{pill.label}</span>
              </span>
            </div>

            <p className="mt-4 border-t border-[var(--line)] pt-4 text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
              {statusDesc}
            </p>
          </div>

          <div className="phi-grid-major-left">
            {/* Major Column: Invoice, Pemandu & Group Details */}
            <div className="flex flex-col gap-6">
              <div className="a-card p-6">
                <div className="mb-4 flex items-center gap-2 border-b border-[var(--line)] pb-3">
                  <Ticket size={20} className="text-[var(--accent)]" />
                  <h2 className="a-display text-base text-[var(--ink)]">
                    Rincian E-Ticket &amp; Rombongan
                  </h2>
                </div>

                <dl className="grid grid-cols-1 gap-3.5 text-sm sm:grid-cols-2">
                  <div className="rounded border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
                    <dt className="a-label">Paket Layanan Budaya</dt>
                    <dd className="a-display mt-1.5 text-sm text-[var(--ink)]">
                      {booking.package_name}
                    </dd>
                  </div>

                  <div className="rounded border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
                    <dt className="a-label">Tanggal &amp; Jam Kunjungan</dt>
                    <dd className="mt-1.5 flex items-center gap-1.5 font-mono text-xs font-bold text-[var(--accent)]">
                      <CalendarBlank size={15} />
                      <span>
                        {formatDateId(booking.visit_date)} · {visitTime} WIB
                      </span>
                    </dd>
                  </div>

                  <div className="rounded border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
                    <dt className="a-label">Instansi / Sekolah / Kampus</dt>
                    <dd className="mt-1.5 text-xs font-semibold text-[var(--ink)]">
                      {booking.institution_name}
                    </dd>
                  </div>

                  <div className="rounded border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
                    <dt className="a-label">Jumlah Peserta</dt>
                    <dd className="mt-1.5 flex items-center gap-1.5 font-mono text-xs font-bold text-[var(--ink)]">
                      <UsersThree size={15} className="text-[var(--jade)]" />
                      <span>{booking.pax_count} Orang</span>
                    </dd>
                  </div>

                  <div className="rounded border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
                    <dt className="a-label">Koordinator &amp; Email</dt>
                    <dd className="mt-1.5 text-xs font-semibold text-[var(--ink)]">
                      {booking.coordinator_name}
                      <span className="mt-0.5 block font-mono font-normal text-[var(--muted)]">
                        {booking.coordinator_email}
                      </span>
                    </dd>
                  </div>

                  <div className="rounded border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
                    <dt className="a-label">Kontak WhatsApp</dt>
                    <dd className="mt-1.5 font-mono text-xs font-bold text-[var(--ink)]">
                      {booking.whatsapp_number}
                    </dd>
                  </div>

                  <div className="rounded border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
                    <dt className="a-label">Pemandu Lapangan</dt>
                    <dd className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                      <UserCheck size={15} className="text-[var(--jade)]" />
                      <span>
                        {booking.guide_name || "Akan dikonfirmasi pengelola saat H-1"}
                      </span>
                    </dd>
                  </div>

                  <div className="rounded border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
                    <dt className="a-label">Lokasi &amp; Jam Layanan</dt>
                    <dd className="mt-1.5 text-xs text-[var(--on-surface)]">
                      <span className="flex items-start gap-1">
                        <MapPin size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                        <span>{settings.address}</span>
                      </span>
                      <span className="mt-0.5 block font-mono text-[11px] text-[var(--muted)]">
                        {settings.service_hours}
                      </span>
                    </dd>
                  </div>
                </dl>

                {booking.notes && (
                  <div className="mt-4 rounded border border-[var(--line)] bg-[var(--surface-2)] p-3.5 text-xs">
                    <span className="a-label block">Catatan Rombongan</span>
                    <p className="mt-1.5 text-[var(--ink)]">{booking.notes}</p>
                  </div>
                )}

                {/* Full 100% Payment Breakdown */}
                <div className="mt-5 rounded border border-[var(--line)] bg-[var(--surface-2)] p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--line)] pb-3">
                    <div>
                      <span className="a-label block">
                        Total Tagihan ({booking.price_type === "PER_PERSON" ? "Per Orang" : "Paket Grup"})
                      </span>
                      <span className="mt-1 inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
                        <Bank size={13} className="text-[var(--jade)]" />
                        Metode: <strong className="text-[var(--ink)]">{paymentMethodLabel}</strong>
                      </span>
                    </div>
                    <span className="a-display text-xl text-[var(--accent)]">
                      {formatRupiah(total)}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-[var(--muted)]">
                    <p className="font-semibold text-[var(--ink)]">
                      {booking.payment_method === "QRIS"
                        ? "QRIS Resmi Kampung Budaya Polowijen:"
                        : "Rekening Resmi Kampung Budaya Polowijen:"}
                    </p>
                    {booking.payment_method === "QRIS" ? (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--line)] bg-[var(--surface)] p-3">
                        <div>
                          <p className="font-semibold text-[var(--ink)]">
                            {settings.qris_merchant_name}
                          </p>
                          <p className="font-mono text-[11px] text-[var(--muted)]">
                            NMID: {settings.qris_nmid}
                          </p>
                        </div>
                        <a
                          href={settings.qris_image_webp || "/images/qris-polowijen.webp"}
                          download="qris-kampung-budaya-polowijen.webp"
                          className="a-btn a-btn-ghost !py-1.5 text-xs"
                        >
                          Unduh QRIS
                        </a>
                      </div>
                    ) : (
                      <p className="font-mono">
                        {settings.bank_name} · {settings.bank_account} a.n. {settings.bank_holder}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {isOwner && !booking.refund_requested_at && (
                <VisitorBookingActions
                  bookingCode={booking.booking_code}
                  visitDate={booking.visit_date}
                  visitTime={visitTime}
                  packageSlug={booking.package_slug}
                  status={booking.status}
                  settings={settings}
                />
              )}
            </div>

            {/* Minor Column: Proof upload & WhatsApp confirmation */}
            <div className="flex flex-col gap-6">
              <div className="a-card p-6">
                <h3 className="a-display mb-2 text-sm text-[var(--ink)]">
                  Konfirmasi Admin via WhatsApp
                </h3>
                <p className="mb-4 text-xs leading-relaxed text-[var(--muted)]">
                  Kirim notifikasi konfirmasi berisi Kode Booking, jadwal kunjungan, dan bukti bayar
                  langsung ke WhatsApp Admin agar reservasi segera divalidasi.
                </p>
                <a
                  href={`https://wa.me/${settings.whatsapp_number}?text=${waText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="a-btn a-btn-jade w-full"
                >
                  <WhatsappLogo size={17} weight="fill" />
                  <span>Konfirmasi Admin via WhatsApp</span>
                </a>
              </div>

              <PaymentProofUploader
                bookingCode={String(booking.booking_code)}
                existingProof={
                  proofs.length === 0 && booking.payment_proof_webp ? String(booking.payment_proof_webp) : null
                }
                status={String(booking.status)}
                proofs={proofs}
                totalPrice={Number(booking.total_price)}
                confirmedAmount={Number(booking.dp_amount)}
                holdExpiresAt={booking.payment_hold_expires_at ?? null}
                refundRequestedAt={booking.refund_requested_at ?? null}
                canRequestRefund={isOwner}
              />
            </div>
          </div>
        </div>
      </main>
    </DashboardShell>
  );
}
