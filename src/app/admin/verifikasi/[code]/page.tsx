import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Bank,
  CalendarBlank,
  CheckCircle,
  Clock,
  Receipt,
  ShieldCheck,
  User,
  UsersThree,
  Wallet,
  WhatsappLogo,
} from "@phosphor-icons/react/dist/ssr";
import { formatRupiah } from "@/lib/booking-rules";
import {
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
} from "@/components/admin/AdminFrame";
import { VerificationActions } from "@/components/admin/VerificationActions";
import { ProofModal } from "@/components/admin/ProofModal";

export const dynamic = "force-dynamic";

export default async function AdminVerificationDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const [user, bookings, counts, { code }] = await Promise.all([
    requireAdmin(),
    getBookings(),
    getCounts(),
    params,
  ]);
  const booking = bookings.find((b) => b.booking_code === decodeURIComponent(code).toUpperCase());
  if (!booking) notFound();
  const pill = statusPill(booking.status);
  const dp = Math.round(Number(booking.total_price) / 2);

  const rows = [
    ["Kode reservasi", booking.booking_code],
    ["Tanggal kunjungan", formatDateId(booking.visit_date)],
    ["Jumlah peserta", `${booking.pax_count} pax`],
    ["Koordinator", booking.coordinator_name],
    ["Email", booking.coordinator_email],
    ["WhatsApp", booking.whatsapp_number],
    ["Paket", booking.package_name],
    ["Tipe tarif", booking.price_type],
  ];

  return (
    <AdminFrame user={user} active="VERIFIKASI" counts={counts}>
      <AdminHeading
        kicker="KBP-OPS // INSPEKSI PEMBAYARAN"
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

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat
          label="Total Tagihan"
          value={formatRupiah(Number(booking.total_price)).replace(",00", "")}
          note={`${booking.price_type === "PER_PERSON" ? "Per peserta" : "Tarif grup"}`}
          icon={<Wallet size={17} />}
          tone="accent"
        />
        <AdminStat
          label="Estimasi DP 50%"
          value={formatRupiah(dp).replace(",00", "")}
          note="Nilai pengikat jadwal"
          icon={<Receipt size={17} />}
        />
        <AdminStat
          label="Peserta"
          value={booking.pax_count}
          suffix="pax"
          note={`Kuota ${booking.min_pax}–${booking.max_pax}`}
          icon={<UsersThree size={17} />}
          tone="jade"
        />
        <AdminStat
          label="Status Slot"
          value={booking.status === "CONFIRMED" ? "Terkunci" : "Ditahan"}
          note="Satu grup per tanggal"
          icon={<CalendarBlank size={17} />}
          tone="info"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <AdminSection
            title="Inspeksi Bukti Transfer"
            note="Periksa kesesuaian nominal, penerima, dan berita transaksi"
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
                      File WebP tersimpan pada sistem reservasi. Cocokkan nominal dan identitas
                      pengirim dengan data rombongan sebelum mengunci kuota.
                    </p>
                    <p className="mt-3 font-mono text-[0.65rem] text-[var(--tertiary)]">
                      OCR otomatis tidak tersedia pada rilis ini — verifikasi manual wajib.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="a-card-soft px-5 py-10 text-center text-xs text-[var(--muted)]">
                  Pengunjung belum mengunggah bukti transfer. Minta bukti melalui WhatsApp
                  koordinator sebelum verifikasi.
                </div>
              )}
            </div>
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
                  <p className="a-label">Catatan kunjungan</p>
                  <p className="mt-1.5 text-xs text-[var(--on-surface)]">{booking.notes}</p>
                </div>
              )}
            </div>
          </AdminSection>

          <AdminSection title="Jejak Audit" note="Riwayat perubahan reservasi">
            <div className="divide-y divide-[var(--line)]">
              <div className="flex gap-3 px-4 py-3 sm:px-5">
                <Clock size={14} className="mt-0.5 text-[var(--muted)]" />
                <div>
                  <p className="text-xs text-[var(--on-surface)]">Reservasi diajukan</p>
                  <p className="mt-0.5 font-mono text-[0.65rem] text-[var(--muted)]">
                    {String(booking.created_at).slice(0, 16).replace("T", " ")} WIB
                  </p>
                </div>
              </div>
              <div className="flex gap-3 px-4 py-3 sm:px-5">
                <ShieldCheck size={14} className="mt-0.5 text-[var(--jade)]" />
                <div>
                  <p className="text-xs text-[var(--on-surface)]">Status terkini: {pill.label}</p>
                  <p className="mt-0.5 text-[0.65rem] text-[var(--muted)]">
                    Perubahan status dicatat otomatis oleh sistem admin.
                  </p>
                </div>
              </div>
            </div>
          </AdminSection>
        </div>

        <div className="space-y-4 lg:col-span-5">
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
                  {formatRupiah(Number(booking.total_price))}
                </p>
              </div>
              <div className="flex items-center justify-between text-[0.75rem]">
                <span className="text-[var(--muted)]">Estimasi DP 50%</span>
                <span className="font-mono text-[var(--secondary)]">{formatRupiah(dp)}</span>
              </div>
              <div className="flex items-center justify-between text-[0.75rem]">
                <span className="text-[var(--muted)]">Pelunasan di hari kunjungan</span>
                <span className="font-mono text-[var(--muted)]">{formatRupiah(dp)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--line)] pt-3">
                <span className="a-label">Total tagihan</span>
                <span className="a-display text-lg text-[var(--accent-soft)]">
                  {formatRupiah(Number(booking.total_price))}
                </span>
              </div>
            </div>
          </AdminSection>

          <AdminSection title="Rekening Resmi KBP" note="Tujuan transfer pengunjung">
            <div className="p-4 sm:p-5">
              <p className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                <Bank size={14} className="text-[var(--jade)]" /> Bank Jatim / BRI
              </p>
              <p className="mt-2 font-mono text-[0.75rem] break-all text-[var(--on-surface)]">
                0041-01-002938-50-7
              </p>
              <p className="mt-1 text-[0.65rem] text-[var(--muted)]">
                a.n. Pokdarwis Kampung Budaya Polowijen
              </p>
            </div>
          </AdminSection>

          <AdminSection title="Keputusan Verifikasi" note="Aksi mengubah status reservasi">
            <div className="p-4 sm:p-5">
              <VerificationActions bookingId={booking.id} status={booking.status} />
              <p className="mt-4 flex items-start gap-2 text-[0.65rem] leading-relaxed text-[var(--muted)]">
                <CheckCircle size={12} className="mt-0.5 shrink-0 text-[var(--jade)]" />
                Mengkonfirmasi akan mengunci tanggal kunjungan dan menerbitkan e-ticket untuk
                pengunjung. Membatalkan membuka kembali slot tersebut.
              </p>
              <a
                href={`https://wa.me/62${booking.whatsapp_number.replace(/^0/, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="a-btn a-btn-ghost mt-4 w-full"
              >
                <WhatsappLogo size={14} /> Hubungi Koordinator
              </a>
              <Link
                href={`/booking/${booking.booking_code}`}
                className="a-label mt-3 inline-block !text-[var(--accent)]"
              >
                Lihat e-ticket pengunjung &rarr;
              </Link>
            </div>
          </AdminSection>

          <div className="a-card bg-[var(--surface-2)] p-4 sm:p-5">
            <p className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
              <User size={14} /> Pemeriksa
            </p>
            <p className="mt-2 text-[0.7rem] text-[var(--muted)]">
              {user.name} · {user.email}
            </p>
          </div>
        </div>
      </div>
    </AdminFrame>
  );
}
