import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Check,
  Info,
  Lock,
  Phone,
  ShieldCheck,
  UsersThree,
  WhatsappLogo,
} from "@phosphor-icons/react/dist/ssr";
import { formatPaymentMethodLabel } from "@/core/booking/rules";
import { formatDateId, formatRupiah } from "@/shared/format";
import { statusPill } from "@/shared/status";
import { getBookings, getCounts } from "@/infrastructure/db/repositories/booking";
import { getPackageBySlug } from "@/infrastructure/db/repositories/package";
import { getSiteSettings } from "@/infrastructure/db/repositories/settings";
import { requireAdmin } from "@/application/auth/require-admin";
import {
  AdminFrame,
  AdminHeading,
  AdminSection,
  AdminStat,
} from "@/components/admin/AdminFrame";
import { BookingOpsPanel } from "@/components/admin/BookingOpsPanel";
import { PrintButton } from "@/components/admin/PrintButton";

export const dynamic = "force-dynamic";

export default async function AdminJadwalDetailPage({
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

  const pkg = await getPackageBySlug(booking.package_slug);
  const pill = statusPill(booking.status);
  const visitTime = booking.visit_time || "10:00";
  const paymentMethodLabel = formatPaymentMethodLabel(booking.payment_method);
  const waText = encodeURIComponent(
    `Halo Kak ${booking.coordinator_name} (${booking.institution_name}), briefing kunjungan ${booking.booking_code} — ${booking.package_name} pada ${formatDateId(booking.visit_date)} pukul ${visitTime} WIB di ${settings.address}.`
  );

  return (
    <AdminFrame user={user} active="JADWAL" counts={counts}>
      <AdminHeading
        kicker="Jadwal Operasional"
        title={booking.institution_name}
        desc={`${formatDateId(booking.visit_date)} · ${visitTime} WIB · ${booking.package_name}`}
        back={{ href: "/admin/jadwal", label: "Kembali ke kalender jadwal" }}
        actions={
          <>
            <span className={`a-pill ${pill.cls}`}>{pill.label}</span>
            <a
              href={`https://wa.me/62${booking.whatsapp_number.replace(/[^0-9]/g, "").replace(/^0/, "")}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="a-btn a-btn-ghost"
            >
              <WhatsappLogo size={14} /> Briefing WhatsApp
            </a>
            <PrintButton />
          </>
        }
      />

      <div className="grid gap-5 sm:grid-cols-3">
        <AdminStat
          label="Kode Reservasi"
          value={booking.booking_code}
          note={booking.guide_name ? `Pemandu: ${booking.guide_name}` : "Belum ada pemandu ditugaskan"}
          icon={<Lock size={17} />}
          tone="accent"
        />
        <AdminStat
          label="Peserta"
          value={booking.pax_count}
          suffix="pax"
          note={`Kuota paket ${booking.min_pax}–${booking.max_pax} org`}
          icon={<UsersThree size={17} />}
          tone="jade"
        />
        <AdminStat
          label="Pembayaran Full (100%)"
          value={formatRupiah(Number(booking.total_price)).replace(",00", "")}
          note={`Metode: ${paymentMethodLabel}`}
          icon={<ShieldCheck size={17} />}
          tone="info"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <AdminSection
            title="Cakupan Paket &amp; Fasilitas Nyata"
            note={`${booking.package_name} — ${pkg?.tagline || ""}`}
          >
            <div className="p-4 sm:p-5">
              {pkg?.description && (
                <p className="mb-4 text-xs leading-relaxed text-[var(--muted)]">
                  {pkg.description}
                </p>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                {booking.facilities.map((item) => (
                  <div key={item} className="a-card-soft flex items-start gap-2.5 p-3">
                    <Check size={13} className="mt-0.5 shrink-0 text-[var(--jade)]" />
                    <span className="text-[0.7rem] text-[var(--on-surface)]">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </AdminSection>

          <AdminSection
            title="Kontrol Hari-H, Pemandu &amp; Reschedule"
            note="Perbarui tanggal/jam kunjungan, pemandu lapangan, metode bayar, & status"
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
            />
          </AdminSection>

          {booking.notes && (
            <AdminSection title="Permintaan / Catatan Tamu">
              <div className="flex gap-3 p-4 sm:p-5">
                <Info size={15} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                <p className="text-[0.75rem] leading-relaxed text-[var(--on-surface)]">
                  {booking.notes}
                </p>
              </div>
            </AdminSection>
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          <AdminSection title="Koordinator Rombongan" note="Kontak utama di hari kunjungan">
            <div className="space-y-3 p-4 sm:p-5">
              <div>
                <p className="a-label">Nama koordinator</p>
                <p className="mt-1.5 text-xs font-semibold text-[var(--ink)]">
                  {booking.coordinator_name}
                </p>
              </div>
              <div>
                <p className="a-label">Institusi</p>
                <p className="mt-1.5 text-xs text-[var(--on-surface)]">{booking.institution_name}</p>
              </div>
              <div>
                <p className="a-label">Email</p>
                <p className="mt-1.5 break-all font-mono text-[0.7rem] text-[var(--on-surface)]">
                  {booking.coordinator_email}
                </p>
              </div>
              <div>
                <p className="a-label">WhatsApp</p>
                <p className="mt-1.5 flex items-center gap-1.5 font-mono text-xs text-[var(--on-surface)]">
                  <Phone size={12} /> {booking.whatsapp_number}
                </p>
              </div>
            </div>
          </AdminSection>

          <AdminSection title="Tautan Cepat">
            <div className="space-y-2.5 p-4 sm:p-5">
              <Link
                href={`/admin/verifikasi/${booking.booking_code}`}
                className="a-btn a-btn-ghost w-full justify-between"
              >
                <span>Inspeksi Bukti Pembayaran</span>
                <span>&rarr;</span>
              </Link>
              <Link
                href={`/booking/${booking.booking_code}`}
                className="a-btn a-btn-ghost w-full justify-between"
              >
                <span>Buka E-Ticket Pengunjung</span>
                <span>&rarr;</span>
              </Link>
              <Link
                href={`/admin/paket/${booking.package_slug}`}
                className="a-btn a-btn-ghost w-full justify-between"
              >
                <span>Edit Detail Paket Terkait</span>
                <span>&rarr;</span>
              </Link>
            </div>
          </AdminSection>
        </div>
      </div>
    </AdminFrame>
  );
}
