import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import QRCode from "qrcode";
import {
  CalendarBlank,
  CheckCircle,
  Clock,
  MapPin,
  QrCode,
  Ticket,
  UserCheck,
  UsersThree,
  WhatsappLogo,
  XCircle,
} from "@phosphor-icons/react/dist/ssr";
import { getSessionUser } from "@/infrastructure/auth/session";
import { getBookingDetail, getCounts, listUserBookings } from "@/infrastructure/db/repositories/booking";
import { getSiteSettings } from "@/infrastructure/db/repositories/settings";
import { formatDateId, formatRupiah } from "@/shared/format";
import { statusPill } from "@/shared/status";
import { DashboardShell } from "@/components/DashboardShell";
import { KbpLogoMark } from "@/components/KbpLogoMark";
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

  let counts: { pending?: number } | undefined = undefined;
  if (user?.role === "ADMIN") {
    counts = await getCounts();
  } else if (user) {
    const myBookings = await listUserBookings(user.id, user.email);
    counts = {
      pending: myBookings.filter(
        (b) => b.status === "PENDING_PAYMENT" || b.status === "WAITING_VERIFICATION"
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
        ? "Pembayaran telah diverifikasi Admin. Tunjukkan E-Ticket dan QR Code ini saat rombongan tiba di Kampung Budaya Polowijen."
        : booking.status === "WAITING_VERIFICATION"
          ? "Bukti pembayaran sudah diterima. Pengelola sedang memeriksa transaksi Anda."
          : booking.status === "CANCELLED"
            ? "Pesanan ini telah dibatalkan dan tanggal kunjungan dibuka kembali untuk grup lain."
            : "Tanggal kunjungan telah ditahan untuk grup Anda. Silakan lakukan transfer DP dan unggah bukti pembayaran di bawah.";

  const total = Number(booking.total_price);
  const dpPaid = Number(booking.dp_amount || 0);
  const dpEstimate = Math.round((total * settings.dp_percent) / 100);
  const remaining = Math.max(0, total - dpPaid);

  const waText = encodeURIComponent(
    `Halo Admin Kampung Budaya Polowijen, saya ${booking.coordinator_name} dari ${booking.institution_name}. Ingin mengonfirmasi booking kunjungan:\n- Kode Booking: ${booking.booking_code}\n- Paket: ${booking.package_name}\n- Tanggal: ${booking.visit_date}\n- Peserta: ${booking.pax_count} orang\n- Total: ${formatRupiah(total)}`
  );

  const host = (await headers()).get("host") ?? "localhost:3000";
  const scheme = host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
  const verificationUrl = `${scheme}://${host}/booking/${encodeURIComponent(String(booking.booking_code))}`;
  const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
    width: 360,
    margin: 1,
    errorCorrectionLevel: "H",
    color: { dark: "#242d23", light: "#fbf8f6" },
  });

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
                <span className="a-label block">Kode Booking Kunjungan</span>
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
                    <dt className="a-label">Tanggal Kunjungan</dt>
                    <dd className="mt-1.5 flex items-center gap-1.5 font-mono text-xs font-bold text-[var(--accent)]">
                      <CalendarBlank size={15} />
                      <span>{formatDateId(booking.visit_date)}</span>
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

                {/* Payment breakdown */}
                <div className="mt-5 rounded border border-[var(--line)] bg-[var(--surface-2)] p-5">
                  <div className="flex items-baseline justify-between border-b border-[var(--line)] pb-3">
                    <span className="a-label">
                      Total Tagihan ({booking.price_type === "PER_PERSON" ? "Per Orang" : "Paket Grup"})
                    </span>
                    <span className="a-display text-xl text-[var(--accent)]">
                      {formatRupiah(total)}
                    </span>
                  </div>

                  <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                    <div>
                      <span className="text-[var(--muted)]">
                        Estimasi DP ({settings.dp_percent}%):{" "}
                      </span>
                      <strong className="font-mono text-[var(--ink)]">
                        {formatRupiah(dpEstimate)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[var(--muted)]">DP Tercatat Admin: </span>
                      <strong className="font-mono text-[#40592f]">
                        {formatRupiah(dpPaid)}
                      </strong>
                    </div>
                  </div>

                  <div className="mt-2 border-t border-[var(--line)] pt-2 text-xs">
                    <span className="text-[var(--muted)]">Sisa Pelunasan di Lokasi: </span>
                    <strong className="font-mono text-[var(--ink)]">
                      {formatRupiah(remaining)}
                    </strong>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-[var(--muted)]">
                    <p className="font-semibold text-[var(--ink)]">
                      Rekening Resmi Kampung Budaya Polowijen:
                    </p>
                    <p className="font-mono">
                      {settings.bank_name} · {settings.bank_account} a.n. {settings.bank_holder}
                    </p>
                  </div>
                </div>
              </div>

              {isOwner && (
                <VisitorBookingActions
                  bookingCode={booking.booking_code}
                  visitDate={booking.visit_date}
                  status={booking.status}
                  settings={settings}
                />
              )}
            </div>

            {/* Minor Column: QR verification, proof upload & WhatsApp */}
            <div className="flex flex-col gap-6">
              <section className="eticket-qr a-card" aria-label="QR verifikasi e-ticket">
                <div className="flex items-center justify-between gap-2">
                  <span className="a-label">Verifikasi Lapangan</span>
                  <span className="a-pill a-pill--ok">E-Ticket</span>
                </div>

                <div className="eticket-qr__frame">
                  <img
                    src={qrDataUrl}
                    alt={`QR verifikasi untuk kode booking ${booking.booking_code}`}
                  />
                  <div className="eticket-qr__brand" aria-hidden="true">
                    <KbpLogoMark className="h-5 w-5" />
                    <span>KBP</span>
                  </div>
                </div>

                <p className="eticket-qr__callout">
                  <QrCode size={15} weight="bold" className="text-[var(--accent)]" />
                  Tunjukkan QR Code di gerbang sanggar
                </p>
                <p className="mt-2 break-all text-center font-mono text-[10px] text-[var(--muted)]">
                  {booking.booking_code} · {booking.visit_date}
                </p>
              </section>

              <PaymentProofUploader
                bookingCode={String(booking.booking_code)}
                existingProof={
                  booking.payment_proof_webp ? String(booking.payment_proof_webp) : null
                }
                status={String(booking.status)}
              />

              <div className="a-card p-6">
                <h3 className="a-display mb-2 text-sm text-[var(--ink)]">
                  Konfirmasi Cepat ke WhatsApp Pengelola
                </h3>
                <p className="mb-4 text-xs leading-relaxed text-[var(--muted)]">
                  Setelah mengunggah bukti bayar di atas, kirim notifikasi berisi Kode Booking
                  langsung ke WhatsApp Admin.
                </p>
                <a
                  href={`https://wa.me/${settings.whatsapp_number}?text=${waText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="a-btn a-btn-jade w-full"
                >
                  <WhatsappLogo size={17} weight="fill" />
                  <span>Hubungi {settings.whatsapp_label}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>
    </DashboardShell>
  );
}
