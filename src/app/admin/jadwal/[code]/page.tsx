import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarBlank,
  Check,
  Clock,
  FirstAid,
  HardHat,
  Info,
  Lock,
  Phone,
  ShieldCheck,
  UsersThree,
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
import { PrintButton } from "@/components/admin/PrintButton";

export const dynamic = "force-dynamic";

const RUNDOWN = [
  {
    time: "08.30 – 09.15",
    duration: "45 menit",
    place: "Pelataran Sanggar Utama",
    title: "Penyambutan & Filosofi Topeng Malangan",
    desc: "Suguhan wedang rempah, babad Panji, dan pengenalan watak topeng oleh pemandu sanggar.",
  },
  {
    time: "09.15 – 11.30",
    duration: "135 menit",
    place: "Sasana Kriya Ukir Kayu",
    title: "Praktik Pahat & Tatah Kayu Sengon",
    desc: "Pendampingan teknik pahat dasar dan penyilat contour oleh empu serta asisten lapangan.",
  },
  {
    time: "11.30 – 12.15",
    duration: "45 menit",
    place: "Petirtaan Sumur Windu",
    title: "Kidung Tirta & Jamasan Karya",
    desc: "Prosesi hening membasuh hasil karya dengan air suci bertabur bunga tujuh rupa.",
  },
  {
    time: "12.15 – 12.30",
    duration: "15 menit",
    place: "Pendopo Jinem",
    title: "Sertifikat, Dokumentasi & Ramah Tamah",
    desc: "Penyerahan piagam, cinderamata karya peserta, foto kelompok, dan hidangan penutup.",
  },
];

export default async function AdminJadwalDetailPage({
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
  const waText = encodeURIComponent(
    `Halo, briefing kunjungan ${booking.booking_code} — ${booking.institution_name} pada ${formatDateId(booking.visit_date)}.`
  );

  return (
    <AdminFrame user={user} active="JADWAL" counts={counts}>
      <AdminHeading
        kicker="KBP-OPS // DETAIL SESI KUNJUNGAN"
        title={booking.institution_name}
        desc={`${formatDateId(booking.visit_date)} · ${booking.package_name}`}
        back={{ href: "/admin/jadwal", label: "Kembali ke kalender jadwal" }}
        actions={
          <>
            <span className={`a-pill ${pill.cls}`}>{pill.label}</span>
            <a
              href={`https://wa.me/62${booking.whatsapp_number.replace(/^0/, "")}?text=${waText}`}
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

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat
          label="Kode Reservasi"
          value={booking.booking_code}
          note={booking.status === "CONFIRMED" ? "Slot sakral terkunci" : "Slot ditahan"}
          icon={<Lock size={17} />}
          tone="accent"
        />
        <AdminStat
          label="Peserta"
          value={booking.pax_count}
          suffix="pax"
          note={`Batas kuota ${booking.min_pax}–${booking.max_pax}`}
          icon={<UsersThree size={17} />}
          tone="jade"
        />
        <AdminStat
          label="Tanggal Kunjungan"
          value={booking.visit_date}
          note={formatDateId(booking.visit_date)}
          icon={<CalendarBlank size={17} />}
        />
        <AdminStat
          label="Nilai Reservasi"
          value={formatRupiah(Number(booking.total_price)).replace(",00", "")}
          note={booking.price_type === "PER_PERSON" ? "Tarif per peserta" : "Tarif rombongan"}
          icon={<ShieldCheck size={17} />}
          tone="info"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <AdminSection
            title="Rundown Sesi Kunjungan"
            note="Tata alur ritual, kriya, dan tirta"
            action={<span className="a-label">RITUAL RUNNING</span>}
          >
            <div className="divide-y divide-[var(--line)]">
              {RUNDOWN.map((item) => (
                <div key={item.time} className="flex gap-4 px-4 py-4 sm:px-5">
                  <div className="w-24 shrink-0">
                    <p className="font-mono text-[0.7rem] font-semibold text-[var(--accent-soft)]">
                      {item.time}
                    </p>
                    <p className="mt-1 text-[0.6rem] text-[var(--muted)]">{item.duration}</p>
                  </div>
                  <div className="min-w-0 border-l border-[var(--line)] pl-4">
                    <p className="a-label">{item.place}</p>
                    <p className="mt-1.5 text-xs font-semibold text-[var(--ink)]">{item.title}</p>
                    <p className="mt-1 text-[0.7rem] leading-relaxed text-[var(--muted)]">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </AdminSection>

          <AdminSection title="Logistik & Inventaris Kriya" note="Disiapkan untuk peserta aktif">
            <div className="grid gap-2 p-4 sm:grid-cols-2 sm:p-5">
              {booking.facilities.map((item) => (
                <div key={item} className="a-card-soft flex items-start gap-2.5 p-3">
                  <Check size={13} className="mt-0.5 shrink-0 text-[var(--jade)]" />
                  <span className="text-[0.7rem] text-[var(--on-surface)]">{item}</span>
                </div>
              ))}
            </div>
          </AdminSection>

          {booking.notes && (
            <AdminSection title="Catatan Khusus Peserta">
              <div className="flex gap-3 p-4 sm:p-5">
                <Info size={15} className="mt-0.5 shrink-0 text-[var(--tertiary)]" />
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

          <AdminSection title="Personel &amp; Pemandu" note="Tim operasional sanggar">
            <div className="divide-y divide-[var(--line)]">
              {[
                ["Koordinator Lapangan", user.name, "Manajemen waktu & fasilitasi rombongan"],
                ["Empu / Pemandu Kriya", "Perajin sanggar Polowijen", "Praktik pahat & sungging topeng"],
                ["Pemangku Adat", "Tetua Sumur Windu", "Kidung tirta & jamasan karya"],
              ].map(([role, name, desc]) => (
                <div key={role} className="flex gap-3 px-4 py-3 sm:px-5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)]">
                    <HardHat size={13} />
                  </span>
                  <div>
                    <p className="text-[0.7rem] text-[var(--muted)]">{role}</p>
                    <p className="mt-0.5 text-xs font-semibold text-[var(--ink)]">{name}</p>
                    <p className="mt-0.5 text-[0.65rem] text-[var(--muted)]">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </AdminSection>

          <AdminSection title="Keselamatan &amp; Ekologi">
            <div className="space-y-3 p-4 sm:p-5">
              <p className="flex items-start gap-2 text-[0.7rem] leading-relaxed text-[var(--muted)]">
                <FirstAid size={14} className="mt-0.5 shrink-0 text-[var(--accent-soft)]" />
                Kotak P3K tersedia di sasana kriya. Alat pahat tajam hanya digunakan dengan
                pendampingan empu.
              </p>
              <p className="flex items-start gap-2 border-t border-[var(--line)] pt-3 text-[0.7rem] leading-relaxed text-[var(--muted)]">
                <ShieldCheck size={14} className="mt-0.5 shrink-0 text-[var(--secondary)]" />
                Jeda bebas pengunjung dijaga pada hari ritual untuk menjaga ketenangan Sumur Windu.
              </p>
            </div>
          </AdminSection>

          <AdminSection title="Status Verifikasi">
            <div className="space-y-3 p-4 sm:p-5">
              <p className="text-[0.7rem] text-[var(--muted)]">
                Perubahan status di sini juga memperbarui e-ticket pengunjung.
              </p>
              <VerificationActions bookingId={booking.id} status={booking.status} compact />
              <Link
                href={`/booking/${booking.booking_code}`}
                className="a-label mt-2 inline-block !text-[var(--accent)]"
              >
                Lihat e-ticket &rarr;
              </Link>
            </div>
          </AdminSection>
        </div>
      </div>
    </AdminFrame>
  );
}
