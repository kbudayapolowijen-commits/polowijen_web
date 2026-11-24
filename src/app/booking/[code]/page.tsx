import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import QRCode from "qrcode";
import {
  CalendarBlank,
  CheckCircle,
  Clock,
  MaskHappy,
  QrCode,
  Ticket,
  UsersThree,
  WhatsappLogo,
  XCircle,
} from "@phosphor-icons/react/dist/ssr";
import { sql } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { formatRupiah } from "@/lib/booking-rules";
import { DashboardShell } from "@/components/DashboardShell";
import { PaymentProofUploader } from "@/components/PaymentProofUploader";

export const dynamic = "force-dynamic";

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const cleanCode = decodeURIComponent(code).trim().toUpperCase();

  const [user, rows] = await Promise.all([
    getSessionUser(),
    sql`
      SELECT
        b.id,
        b.booking_code,
        b.visit_date::text AS visit_date,
        b.institution_name,
        b.coordinator_name,
        b.coordinator_email,
        b.whatsapp_number,
        b.pax_count,
        b.total_price,
        b.notes,
        b.payment_proof_webp,
        b.status,
        b.created_at::text AS created_at,
        p.name AS package_name,
        p.slug AS package_slug,
        p.price_type,
        p.price AS unit_price
      FROM bookings b
      JOIN packages p ON p.id = b.package_id
      WHERE UPPER(b.booking_code) = ${cleanCode}
      LIMIT 1
    `,
  ]);

  const booking = rows[0];
  if (!booking) {
    notFound();
  }

  const statusMeta =
    booking.status === "CONFIRMED"
      ? {
          label: "TERKONFIRMASI (JADWAL RESMI TERKUNCI)",
          color: "bg-[var(--jade)] text-white",
          desc: "Pembayaran telah diverifikasi Admin. Tunjukkan E-Ticket dan Kode Booking ini saat rombongan tiba di Kampung Budaya Polowijen.",
        }
      : booking.status === "WAITING_VERIFICATION"
      ? {
          label: "MENUNGGU VERIFIKASI ADMIN",
          color: "bg-amber-600 text-white",
          desc: "Bukti pembayaran sudah diterima. Admin sedang memverifikasi transaksi Anda.",
        }
      : booking.status === "CANCELLED"
      ? {
          label: "DIBATALKAN",
          color: "bg-red-600 text-white",
          desc: "Pesanan ini telah dibatalkan dan tanggal kunjungan dibuka kembali untuk grup lain.",
        }
      : {
          label: "MENUNGGU PEMBAYARAN & UPLOAD BUKTI",
          color: "bg-[var(--accent)] text-white",
          desc: "Tanggal kunjungan telah ditahan untuk grup Anda. Silakan lakukan transfer dan unggah bukti pembayaran di bawah.",
        };

  const waText = encodeURIComponent(
    `Halo Admin Kampung Budaya Polowijen, saya ${booking.coordinator_name} dari ${booking.institution_name}. Ingin mengonfirmasi booking kunjungan:\n- Kode Booking: ${booking.booking_code}\n- Paket: ${booking.package_name}\n- Tanggal: ${booking.visit_date}\n- Peserta: ${booking.pax_count} orang\n- Total: ${formatRupiah(Number(booking.total_price))}`
  );

  const host = (await headers()).get("host") ?? "localhost:3000";
  const scheme = host.startsWith("localhost") ? "http" : "https";
  const verificationUrl = `${scheme}://${host}/booking/${encodeURIComponent(String(booking.booking_code))}`;
  const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
    width: 360,
    margin: 1,
    errorCorrectionLevel: "H",
    color: { dark: "#242d23", light: "#fbf8f6" },
  });

  return (
    <DashboardShell user={user} variant={user ? "user" : "guest"} active={user ? "HISTORY" : "TRACK"}>
      <main id="main-content" className="min-h-dvh bg-[var(--ground)]">
        <div className="phi-container-narrow pt-10 pb-28 lg:pt-12 lg:pb-20">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <span className="suptitle text-[var(--accent)]">E-Ticket Kunjungan</span>

            {user && (
              <Link
                href="/my-bookings"
                className="font-mono-tech text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                Lihat Semua Riwayat Pesanan Saya &rarr;
              </Link>
            )}
          </div>

        {/* Status Header Banner */}
        <div className="mb-8 rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="font-mono-tech text-xs tracking-[0.15em] text-[var(--muted)] uppercase">
                KODE BOOKING KUNJUNGAN
              </span>
              <div className="mt-1 flex items-center gap-3">
                <h1 className="font-mono-tech text-2xl font-extrabold text-[var(--ink)] sm:text-4xl">
                  {booking.booking_code}
                </h1>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-2 self-start rounded-full px-4 py-2 font-mono-tech text-xs font-bold sm:self-center ${statusMeta.color}`}
            >
              {booking.status === "CONFIRMED" ? (
                <CheckCircle size={16} weight="fill" />
              ) : booking.status === "CANCELLED" ? (
                <XCircle size={16} weight="fill" />
              ) : (
                <Clock size={16} weight="fill" />
              )}
              <span>{statusMeta.label}</span>
            </span>
          </div>

          <p className="mt-4 border-t border-[var(--line)] pt-4 text-sm text-[var(--muted)]">
            {statusMeta.desc}
          </p>
        </div>

        <div className="phi-grid-major-left">
          {/* Major Golden Column (61.8%): Invoice & Group Details */}
          <div className="flex flex-col gap-6">
            <div className="rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-6">
              <div className="mb-4 flex items-center gap-2 border-b border-[var(--line)] pb-3">
                <Ticket size={20} className="text-[var(--accent)]" />
                <h2 className="font-display text-base font-bold text-[var(--ink)]">
                  Rincian E-Ticket &amp; Rombongan
                </h2>
              </div>

              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] p-3.5">
                  <dt className="font-mono-tech text-[11px] text-[var(--muted)] uppercase">
                    Paket Layanan Budaya
                  </dt>
                  <dd className="mt-1 font-display font-bold text-[var(--ink)]">
                    {booking.package_name}
                  </dd>
                </div>

                <div className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] p-3.5">
                  <dt className="font-mono-tech text-[11px] text-[var(--muted)] uppercase">
                    Tanggal Kunjungan (1 Grup/Hari)
                  </dt>
                  <dd className="mt-1 flex items-center gap-1.5 font-mono-tech font-bold text-[var(--accent)]">
                    <CalendarBlank size={16} />
                    <span>{booking.visit_date}</span>
                  </dd>
                </div>

                <div className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] p-3.5">
                  <dt className="font-mono-tech text-[11px] text-[var(--muted)] uppercase">
                    Instansi / Sekolah / Kampus
                  </dt>
                  <dd className="mt-1 font-semibold text-[var(--ink)]">
                    {booking.institution_name}
                  </dd>
                </div>

                <div className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] p-3.5">
                  <dt className="font-mono-tech text-[11px] text-[var(--muted)] uppercase">
                    Jumlah Peserta Rombongan
                  </dt>
                  <dd className="mt-1 flex items-center gap-1.5 font-mono-tech font-bold text-[var(--ink)]">
                    <UsersThree size={16} className="text-[var(--jade)]" />
                    <span>{booking.pax_count} Orang</span>
                  </dd>
                </div>

                <div className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] p-3.5">
                  <dt className="font-mono-tech text-[11px] text-[var(--muted)] uppercase">
                    Koordinator &amp; Email
                  </dt>
                  <dd className="mt-1 text-xs font-semibold text-[var(--ink)]">
                    {booking.coordinator_name}
                    <span className="block font-normal text-[var(--muted)]">
                      {booking.coordinator_email}
                    </span>
                  </dd>
                </div>

                <div className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] p-3.5">
                  <dt className="font-mono-tech text-[11px] text-[var(--muted)] uppercase">
                    Kontak WhatsApp
                  </dt>
                  <dd className="mt-1 font-mono-tech text-xs font-bold text-[var(--ink)]">
                    {booking.whatsapp_number}
                  </dd>
                </div>
              </dl>

              {booking.notes && (
                <div className="mt-4 rounded-[2px] border border-[var(--line)] bg-[var(--ground)] p-3.5 text-xs">
                  <span className="font-mono-tech block text-[10px] text-[var(--muted)] uppercase">
                    Catatan Kunjungan:
                  </span>
                  <p className="mt-1 text-[var(--ink)]">{booking.notes}</p>
                </div>
              )}

              {/* Payment instructions */}
              <div className="mt-6 rounded-[2px] border border-[var(--line)] bg-[var(--ground)] p-5">
                <div className="flex items-baseline justify-between border-b border-[var(--line)] pb-3">
                  <span className="font-mono-tech text-xs text-[var(--muted)] uppercase">
                    Total Tagihan ({booking.price_type === "PER_PERSON" ? "Per Orang" : "Paket Grup"})
                  </span>
                  <span className="font-display text-2xl font-extrabold text-[var(--accent)]">
                    {formatRupiah(Number(booking.total_price))}
                  </span>
                </div>

                <div className="mt-3 space-y-1 text-xs text-[var(--muted)]">
                  <p className="font-semibold text-[var(--ink)]">
                    Rekening Resmi Kampung Budaya Polowijen:
                  </p>
                  <p className="font-mono-tech">
                    Bank Jatim / BRI • 0041-01-002938-50-7 a.n. Pokdarwis Kampung Budaya Polowijen
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Minor Golden Column (38.2%): QR verification, proof upload & WhatsApp */}
          <div className="flex flex-col gap-6">
            <section className="eticket-qr" aria-label="QR verifikasi e-ticket">
              <div className="flex items-center justify-between gap-2">
                <span className="suptitle text-[var(--muted)]">Verifikasi Lapangan</span>
                <span className="chip chip--jade">E-Ticket</span>
              </div>

              <div className="eticket-qr__frame">
                {/* ponytail: host-derived URL; swap for a fixed public domain when one exists. */}
                <img
                  src={qrDataUrl}
                  alt={`QR verifikasi untuk kode booking ${booking.booking_code}`}
                />
                <div className="eticket-qr__brand" aria-hidden="true">
                  <MaskHappy size={18} weight="duotone" />
                  <span>KBP</span>
                </div>
              </div>

              <p className="eticket-qr__callout">
                <QrCode size={15} weight="bold" className="text-[var(--accent)]" />
                Scan for Verification — tunjukkan di gerbang
              </p>
              <p className="font-mono-tech mt-2 break-all text-center text-[10px] text-[var(--muted)]">
                {booking.booking_code} · {booking.visit_date}
              </p>
            </section>

            <PaymentProofUploader
              bookingCode={String(booking.booking_code)}
              existingProof={
                booking.payment_proof_webp
                  ? String(booking.payment_proof_webp)
                  : null
              }
              status={String(booking.status)}
            />

            <div className="rounded-[2px] border border-[var(--line)] bg-[var(--surface)] p-6">
              <h3 className="font-display mb-2 text-sm font-bold text-[var(--ink)]">
                Konfirmasi Cepat ke WhatsApp Pengelola
              </h3>
              <p className="mb-4 text-xs leading-relaxed text-[var(--muted)]">
                Setelah mengunggah bukti bayar di atas, Anda juga dapat mengirim
                notifikasi cepat berisi Kode Booking langsung ke WhatsApp Admin.
              </p>
              <a
                href={`https://wa.me/6281234567890?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--jade)] bg-[var(--jade)]/15 px-5 py-3 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--jade)] hover:text-white"
              >
                <WhatsappLogo size={18} weight="fill" />
                <span>Kirim Kode Booking ke WhatsApp Admin</span>
              </a>
            </div>
          </div>
          </div>
        </div>
      </main>
    </DashboardShell>
  );
}
