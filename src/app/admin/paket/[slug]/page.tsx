import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarBlank,
  Check,
  ImageSquare,
  Info,
  ShieldCheck,
  UsersThree,
  Wallet,
} from "@phosphor-icons/react/dist/ssr";
import { formatRupiah } from "@/lib/booking-rules";
import {
  ACTIVE_STATUSES,
  formatDateId,
  getBookings,
  getCounts,
  getPackages,
  requireAdmin,
} from "@/lib/admin-data";
import {
  AdminFrame,
  AdminHeading,
  AdminSection,
  AdminStat,
} from "@/components/admin/AdminFrame";
import { PackageEditor } from "@/components/admin/PackageEditor";

export const dynamic = "force-dynamic";

export default async function AdminPackageDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [user, packages, bookings, counts, { slug }] = await Promise.all([
    requireAdmin(),
    getPackages(),
    getBookings(),
    getCounts(),
    params,
  ]);

  const isNew = slug === "baru";
  const pkg = packages.find((p) => p.slug === slug);
  if (!isNew && !pkg) notFound();

  const related = pkg ? bookings.filter((b) => b.package_slug === pkg.slug) : [];
  const active = related.filter((b) => ACTIVE_STATUSES.includes(b.status));
  const pax = active.reduce((sum, b) => sum + b.pax_count, 0);
  const revenue = active.reduce((sum, b) => sum + Number(b.total_price), 0);

  return (
    <AdminFrame user={user} active="PAKET" counts={counts}>
      <AdminHeading
        kicker={isNew ? "KBP-OPS // PAKET BARU" : `KBP-OPS // DETAIL PAKET #${String(pkg!.id).padStart(2, "0")}`}
        title={isNew ? "Tambah Paket Budaya" : pkg!.name}
        desc={
          isNew
            ? "Buat paket baru dengan tarif per peserta atau per rombongan, lalu tentukan kuota dan fasilitasnya."
            : pkg!.description
        }
        back={{ href: "/admin/paket", label: "Kembali ke katalog paket" }}
        actions={
          !isNew ? (
            <>
              <span className="a-kicker hidden sm:inline-flex">
                <ShieldCheck size={12} /> Sinkronisasi basis data OK
              </span>
              <span className={`a-pill ${pkg!.is_active ? "a-pill--ok" : "a-pill--muted"}`}>
                {pkg!.is_active ? "Aktif Publik" : "Draft"}
              </span>
            </>
          ) : undefined
        }
      />

      {!isNew && (
        <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStat
            label="Total Rombongan"
            value={active.length}
            suffix="grup"
            note="Reservasi aktif"
            icon={<UsersThree size={17} />}
          />
          <AdminStat
            label="Total Peserta"
            value={pax}
            suffix="pax"
            note={`Kuota ${pkg!.min_pax}–${pkg!.max_pax} per grup`}
            icon={<UsersThree size={17} />}
            tone="jade"
          />
          <AdminStat
            label="Kontribusi Terhimpun"
            value={formatRupiah(revenue).replace(",00", "")}
            note="Dari reservasi aktif"
            icon={<Wallet size={17} />}
            tone="accent"
          />
          <AdminStat
            label="Tipe Tarif"
            value={pkg!.price_type === "PER_PERSON" ? "Per Orang" : "Per Grup"}
            note={formatRupiah(Number(pkg!.price))}
            icon={<Info size={17} />}
            tone="info"
          />
        </div>
      )}

      <PackageEditor initial={pkg || null} />

      {!isNew && (
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <AdminSection
            title="Fasilitas & Materi Paket"
            note={`${pkg!.facilities.length} item tercatat`}
            className="lg:col-span-5"
          >
            <ul className="divide-y divide-[var(--line)]">
              {pkg!.facilities.map((f) => (
                <li key={f} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                  <Check size={14} className="mt-0.5 shrink-0 text-[var(--jade)]" />
                  <span className="text-[0.75rem] text-[var(--on-surface)]">{f}</span>
                </li>
              ))}
            </ul>
          </AdminSection>

          <AdminSection
            title="Rombongan Terkait"
            note="Jadwal yang memakai paket ini"
            className="lg:col-span-4"
          >
            {related.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-[var(--muted)] sm:px-5">
                Belum ada reservasi untuk paket ini.
              </p>
            ) : (
              <div className="divide-y divide-[var(--line)]">
                {related.slice(0, 5).map((b) => (
                  <div key={b.id} className="px-4 py-3 sm:px-5">
                    <p className="flex items-center gap-1.5 text-[0.7rem] text-[var(--muted)]">
                      <CalendarBlank size={12} /> {formatDateId(b.visit_date)}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[var(--ink)]">
                      {b.institution_name}
                    </p>
                    <p className="mt-0.5 text-[0.65rem] text-[var(--muted)]">
                      {b.pax_count} pax · {b.status}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </AdminSection>

          <AdminSection title="Dokumentasi Paket" className="lg:col-span-3">
            <div className="p-4 sm:p-5">
              <div className="aspect-[4/3] overflow-hidden rounded bg-[var(--surface-3)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pkg!.image_webp} alt={pkg!.name} className="h-full w-full object-cover" />
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[0.65rem] text-[var(--muted)]">
                <ImageSquare size={12} /> Gambar utama katalog
              </p>
              <Link
                href="/kredit"
                className="a-label mt-2 inline-block !text-[var(--accent)]"
              >
                Kredit foto &rarr;
              </Link>
            </div>
          </AdminSection>
        </div>
      )}
    </AdminFrame>
  );
}
