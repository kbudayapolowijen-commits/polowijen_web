import Link from "next/link";
import {
  Bank,
  CalendarBlank,
  ChatCircleDots,
  CheckCircle,
  Clock,
  Info,
  Lock,
  ShieldCheck,
  UserGear,
  UsersThree,
  WhatsappLogo,
} from "@phosphor-icons/react/dist/ssr";
import { sql } from "@/db";
import { requireAdmin, getCounts } from "@/lib/admin-data";
import {
  AdminFrame,
  AdminHeading,
  AdminSection,
} from "@/components/admin/AdminFrame";

export const dynamic = "force-dynamic";

function Row({ label, value, note }: { label: string; value: React.ReactNode; note?: string }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] px-4 py-3.5 last:border-0 sm:px-5">
      <div>
        <p className="text-xs font-semibold text-[var(--on-surface)]">{label}</p>
        {note && <p className="mt-0.5 text-[0.65rem] text-[var(--muted)]">{note}</p>}
      </div>
      <div className="text-right font-mono text-[0.75rem] text-[var(--ink)]">{value}</div>
    </div>
  );
}

export default async function AdminPengaturanPage() {
  const [user, counts, staffRows] = await Promise.all([
    requireAdmin(),
    getCounts(),
    sql`SELECT name, email, role FROM users ORDER BY role DESC, id ASC`,
  ]);
  const staff = staffRows as unknown as { name: string; email: string; role: string }[];

  return (
    <AdminFrame user={user} active="PENGATURAN" counts={counts}>
      <AdminHeading
        kicker="KBP-OPS // KONFIGURASI"
        title="Pengaturan Sistem &amp; Preservasi"
        desc="Harmonisasi tata kelola digital sanggar dengan ketetapan adat: daya dukung Sumur Windu, kuota satu grup per hari, dan keberlanjutan Topeng Malangan."
        actions={
          <span className="a-kicker hidden sm:inline-flex">
            <ShieldCheck size={12} /> Aturan inti dilindungi
          </span>
        }
      />

      <div className="mb-4 a-card flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-2)] px-5 py-4">
        <p className="flex items-center gap-2 text-[0.7rem] text-[var(--muted)]">
          <Lock size={14} className="text-[var(--jade)]" />
          Halaman ini menampilkan aturan aktif dari sistem reservasi. Perubahan aturan inti
          memerlukan perubahan kode dan tinjauan pengelola.
        </p>
        <Link href="/admin/jadwal" className="a-btn a-btn-ghost">
          <CalendarBlank size={14} /> Buka Kalender
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <AdminSection
            title="Aturan Kuota &amp; Sakralitas"
            note="BAB 01 / DAYA DUKUNG"
            action={
              <span className="a-pill a-pill--ok">
                <Lock size={10} /> Dilindungi
              </span>
            }
          >
            <div className="px-4 py-4 sm:px-5">
              <p className="flex items-start gap-2 text-[0.7rem] leading-relaxed text-[var(--muted)]">
                <Info size={14} className="mt-0.5 shrink-0 text-[var(--tertiary)]" />
                Ketetapan tidak dapat diubah sepihak demi kesucian ritus Topeng Polowijen dan
                kedamaian tirta Sumur Windu.
              </p>
            </div>
            <Row
              label="Maksimum grup per hari"
              value="1 grup"
              note="Prinsip sakral: hanya satu rombongan dalam sehari."
            />
            <Row
              label="Ambang batas peserta"
              value="10 – 30 pax"
              note="Divalidasi pada server saat reservasi dibuat."
            />
            <Row
              label="Jam layanan sanggar"
              value="08.00 – 16.30 WIB"
              note="Kunjungan menyesuaikan alur ritual dan kriya."
            />
            <Row
              label="Pengecualian adat"
              value="Rembuk adat"
              note="Di luar sistem otomatis; keputusan pengelola."
            />
          </AdminSection>

          <AdminSection
            title="Pembayaran &amp; Rekening"
            note="BAB 02 / KEUANGAN SANGGAR"
          >
            <div className="px-4 py-4 sm:px-5">
              <p className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                <Bank size={14} className="text-[var(--jade)]" /> Bank Jatim / BRI
              </p>
              <p className="mt-2 font-mono text-sm break-all text-[var(--on-surface)]">
                0041-01-002938-50-7
              </p>
              <p className="mt-1 text-[0.65rem] text-[var(--muted)]">
                a.n. Pokdarwis Kampung Budaya Polowijen
              </p>
            </div>
            <Row
              label="Metode verifikasi"
              value="Manual oleh admin"
              note="Bukti WebP diunggah pengunjung pada halaman e-ticket."
            />
            <Row
              label="Batas unggah bukti"
              value="Tanpa batas otomatis"
              note="Slot tetap ditahan sampai admin membatalkan atau mengonfirmasi."
            />
            <Row
              label="Gateway pembayaran"
              value="Transfer langsung"
              note="Tanpa agregator; biaya gateway Rp 0."
            />
          </AdminSection>

          <AdminSection
            title="Notifikasi &amp; Komunikasi"
            note="BAB 03 / GERBANG KOMUNIKASI"
          >
            <Row
              label="WhatsApp pengelola"
              value={
                <a
                  href="https://wa.me/6281234567890"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[var(--accent)] hover:underline"
                >
                  <WhatsappLogo size={13} /> 0812-3456-7890
                </a>
              }
              note="Kontak cepat untuk koordinasi kunjungan."
            />
            <Row
              label="Notifikasi otomatis"
              value="Belum aktif"
              note="Tidak ada gateway pesan terjadwal pada rilis ini."
            />
            <Row
              label="Briefing H-2"
              value="Manual"
              note="Dikirim admin melalui tautan WhatsApp pada detail jadwal."
            />
          </AdminSection>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <AdminSection
            title="Manajemen Akses &amp; Staf"
            note={`${staff.length} akun terdaftar`}
          >
            <div className="divide-y divide-[var(--line)]">
              {staff.map((s) => (
                <div key={s.email} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--muted)]">
                    <UserGear size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[var(--on-surface)]">{s.name}</p>
                    <p className="truncate font-mono text-[0.6rem] text-[var(--muted)]">{s.email}</p>
                  </div>
                  <span className={`a-pill ${s.role === "ADMIN" ? "a-pill--ok" : "a-pill--muted"}`}>
                    {s.role}
                  </span>
                </div>
              ))}
            </div>
            <p className="border-t border-[var(--line)] px-4 py-3 text-[0.65rem] text-[var(--muted)] sm:px-5">
              Penambahan staf dilakukan melalui basis data pengguna. Tidak ada formulir akses baru
              pada rilis ini.
            </p>
          </AdminSection>

          <AdminSection title="Ringkasan Sistem">
            <div className="space-y-3 p-4 sm:p-5">
              {[
                { label: "Reservasi aktif", value: counts.bookings, icon: <CalendarBlank size={13} /> },
                { label: "Menunggu verifikasi", value: counts.pending, icon: <Clock size={13} /> },
                { label: "Paket budaya", value: counts.packages, icon: <UsersThree size={13} /> },
                { label: "Konten publikasi", value: counts.posts, icon: <ChatCircleDots size={13} /> },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[0.7rem] text-[var(--muted)]">
                    {item.icon} {item.label}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[var(--ink)]">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </AdminSection>

          <AdminSection title="Kepatuhan &amp; Audit">
            <div className="space-y-3 p-4 sm:p-5">
              <p className="flex items-start gap-2 text-[0.7rem] leading-relaxed text-[var(--muted)]">
                <CheckCircle size={13} className="mt-0.5 shrink-0 text-[var(--jade)]" />
                Kuota 10–30 pax dan indeks unik satu tanggal aktif ditegakkan pada level basis data.
              </p>
              <p className="flex items-start gap-2 border-t border-[var(--line)] pt-3 text-[0.7rem] leading-relaxed text-[var(--muted)]">
                <ShieldCheck size={13} className="mt-0.5 shrink-0 text-[var(--secondary)]" />
                Setiap perubahan status reservasi tercatat sebagai aktivitas admin.
              </p>
              <Link
                href="/kredit"
                className="a-label mt-1 inline-block !text-[var(--accent)]"
              >
                Kredit &amp; lisensi foto &rarr;
              </Link>
            </div>
          </AdminSection>
        </div>
      </div>
    </AdminFrame>
  );
}
