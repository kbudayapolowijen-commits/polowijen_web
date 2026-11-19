import Link from "next/link";
import {
  Archive,
  ArrowRight,
  Download,
  Package,
  PencilSimple,
  PlusCircle,
  TrendUp,
  UsersThree,
  Wallet,
} from "@phosphor-icons/react/dist/ssr";
import { formatRupiah } from "@/lib/booking-rules";
import {
  ACTIVE_STATUSES,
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

export const dynamic = "force-dynamic";

const FILTERS = [
  { key: "semua", label: "Semua" },
  { key: "aktif", label: "Aktif Publik" },
  { key: "PER_PERSON", label: "Per Peserta" },
  { key: "PER_GROUP", label: "Per Rombongan" },
];

export default async function AdminPaketPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const [user, packages, bookings, counts, params] = await Promise.all([
    requireAdmin(),
    getPackages(),
    getBookings(),
    getCounts(),
    searchParams,
  ]);

  const filter = FILTERS.some((f) => f.key === params.filter) ? params.filter! : "semua";
  const shown = packages.filter((p) => {
    if (filter === "aktif") return p.is_active;
    if (filter === "PER_PERSON" || filter === "PER_GROUP") return p.price_type === filter;
    return true;
  });

  const activeBookings = bookings.filter((b) => ACTIVE_STATUSES.includes(b.status));
  const priceValues = packages.map((p) => Number(p.price));
  const activeCount = packages.filter((p) => p.is_active).length;
  const totalPax = activeBookings.reduce((s, b) => s + b.pax_count, 0);

  return (
    <AdminFrame user={user} active="PAKET" counts={counts}>
      <AdminHeading
        kicker="KBP-OPS // KATALOG"
        title="Kelola Paket Budaya"
        desc="Atur katalog paket, kuota rombongan 10–30 pax, tipe tarif, dan status tayang publik untuk reservasi live."
        actions={
          <>
            <Link href="/admin/paket" className="a-btn a-btn-ghost">
              <Download size={14} /> Ekspor CSV
            </Link>
            <Link href="/admin/paket/baru" className="a-btn">
              <PlusCircle size={14} /> Tambah Paket Baru
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat
          label="Total Paket Katalog"
          value={String(packages.length).padStart(2, "0")}
          note={`${activeCount} aktif · ${packages.length - activeCount} draft`}
          icon={<Package size={17} />}
        />
        <AdminStat
          label="Rata-rata Reservasi"
          value={packages.length ? Math.round(activeBookings.length / packages.length) : 0}
          suffix="grup"
          note={`${totalPax} pax terdaftar`}
          icon={<UsersThree size={17} />}
          tone="jade"
        />
        <AdminStat
          label="Paket Terpopuler"
          value={
            [...packages].sort(
              (a, b) =>
                activeBookings.filter((x) => x.package_slug === b.slug).length -
                activeBookings.filter((x) => x.package_slug === a.slug).length
            )[0]?.name.split(" ").slice(0, 2).join(" ") || "—"
          }
          note="Berdasarkan reservasi aktif"
          icon={<TrendUp size={17} />}
          tone="accent"
        />
        <AdminStat
          label="Kisaran Kontribusi"
          value={`${Math.min(...priceValues) / 1000}k – ${Math.max(...priceValues) / 1000}k`}
          note="Tarif per paket"
          icon={<Wallet size={17} />}
          tone="info"
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const count =
              f.key === "semua"
                ? packages.length
                : f.key === "aktif"
                  ? activeCount
                  : packages.filter((p) => p.price_type === f.key).length;
            return (
              <Link
                key={f.key}
                href={f.key === "semua" ? "/admin/paket" : `/admin/paket?filter=${f.key}`}
                className={`a-pill ${
                  filter === f.key ? "a-pill--wait" : "a-pill--muted"
                } !px-3 !py-1.5`}
              >
                {f.label} ({count})
              </Link>
            );
          })}
        </div>
        <span className="a-label">Urutkan: No. Urut (01–{String(packages.length).padStart(2, "0")})</span>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((p) => {
          const bookingsForPackage = activeBookings.filter((b) => b.package_slug === p.slug);
          return (
            <article key={p.id} className="a-card flex flex-col overflow-hidden">
              <div className="relative aspect-[16/9] overflow-hidden bg-[var(--surface-3)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image_webp} alt={p.name} className="h-full w-full object-cover" />
                <span className="absolute top-3 left-3 a-label rounded bg-[var(--ground)]/90 px-2 py-1 !text-[var(--ink)]">
                  {String(p.id).padStart(2, "0")} / {p.slug.toUpperCase()}
                </span>
                <span
                  className={`absolute top-3 right-3 a-pill ${p.is_active ? "a-pill--ok" : "a-pill--muted"}`}
                >
                  {p.is_active ? "Aktif Publik" : "Draft"}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <span className="a-pill a-pill--info">{p.price_type}</span>
                  <span className="a-label">{p.min_pax}–{p.max_pax} PAX</span>
                </div>
                <h2 className="a-display mt-3 text-base text-[var(--ink)]">{p.name}</h2>
                <p className="mt-1 text-[0.7rem] text-[var(--muted)]">{p.tagline}</p>
                <p className="mt-3 line-clamp-2 text-[0.7rem] leading-relaxed text-[var(--muted)]">
                  {p.description}
                </p>
                <div className="mt-4 flex items-baseline justify-between border-t border-[var(--line)] pt-3">
                  <span className="a-display text-xl text-[var(--accent-soft)]">
                    {formatRupiah(Number(p.price))}
                  </span>
                  <span className="a-label">{p.price_type === "PER_PERSON" ? "/ pax" : "/ grup"}</span>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-[0.65rem] text-[var(--muted)]">
                  <UsersThree size={12} /> {bookingsForPackage.length} reservasi · {p.facilities.length} fasilitas
                </p>
                <Link
                  href={`/admin/paket/${p.slug}`}
                  className="a-btn a-btn-ghost mt-4 w-full justify-between"
                >
                  <span className="flex items-center gap-2">
                    <PencilSimple size={14} /> Kelola Detail
                  </span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </article>
          );
        })}
        {shown.length === 0 && (
          <div className="a-card col-span-full px-5 py-12 text-center text-xs text-[var(--muted)]">
            Tidak ada paket pada filter ini.
          </div>
        )}
      </div>

      <AdminSection
        title="Arsip & Publikasi"
        note="Konten pendukung katalog paket"
        className="mt-6"
        action={
          <Link href="/admin/konten" className="a-label !text-[var(--accent)]">
            Kelola Konten &rarr;
          </Link>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <p className="text-[0.7rem] text-[var(--muted)]">
            Berita, agenda event, dan galeri kegiatan dikelola terpisah agar katalog tetap fokus pada
            tarif dan kuota.
          </p>
          <Link href="/admin/konten" className="a-btn a-btn-ghost">
            <Archive size={14} /> Buka Modul Konten
          </Link>
        </div>
      </AdminSection>
    </AdminFrame>
  );
}
