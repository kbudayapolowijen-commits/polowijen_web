import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  UsersThree,
  WhatsappLogo,
} from "@phosphor-icons/react/dist/ssr";
import { getSessionUser } from "@/infrastructure/auth/session";
import {
  getPackageBySlug,
  listActivePackages,
} from "@/infrastructure/db/repositories/package";
import { getSiteSettings } from "@/infrastructure/db/repositories/settings";
import { Navbar } from "@/components/Navbar";
import { formatRupiah } from "@/shared/format";

export const dynamic = "force-dynamic";

const FALLBACK_IMAGE = "/images/arsip-topeng.webp";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await getPackageBySlug(slug);
  if (!pkg) return { title: "Paket tidak ditemukan | Kampung Budaya Polowijen" };
  return {
    title: `${pkg.name} | Kampung Budaya Polowijen`,
    description: pkg.tagline || pkg.description.slice(0, 155),
  };
}

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [pkg, packages, user, settings] = await Promise.all([
    getPackageBySlug(slug),
    listActivePackages(),
    getSessionUser(),
    getSiteSettings(),
  ]);
  if (!pkg) notFound();

  const perPerson = pkg.price_type === "PER_PERSON";
  const image = pkg.image_webp || FALLBACK_IMAGE;
  const others = packages.filter((item) => item.id !== pkg.id).slice(0, 3);

  return (
    <main id="main-content" className="min-h-[100dvh] bg-[var(--ground)]">
      <Navbar user={user} />

      <header className="relative isolate overflow-hidden bg-[var(--forest)] text-[var(--surface)]">
        <div className="relative h-[min(78svh,46rem)] min-h-[28rem]">
          <div data-parallax className="kbp-parallax">
            <img
              data-shared-image-target
              src={image}
              alt={pkg.name}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#141a14]/90 via-[#141a14]/30 to-[#141a14]/40" />

          <div className="absolute inset-x-0 bottom-0">
            <div className="phi-container-narrow pb-10 md:pb-14">
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip bg-[var(--surface)]/90 text-[var(--ink)]">
                  {perPerson ? "Per Orang" : "Per Grup"}
                </span>
                <span className="chip border-[var(--surface)]/40 text-[var(--surface)]">
                  {pkg.min_pax}–{pkg.max_pax} peserta
                </span>
              </div>
              <h1 className="text-section-fluid mt-4">
                <span className="kbp-mask">
                  <span data-mask-line className="block">
                    {pkg.name}
                  </span>
                </span>
              </h1>
              <p className="text-lead mt-3 max-w-[48ch] text-[var(--surface)]/85">
                {pkg.tagline}
              </p>
              <Link
                href="/paket"
                className="mt-5 inline-flex items-center gap-2 text-xs tracking-[0.08em] uppercase text-[var(--surface)]/80 hover:text-[var(--surface)]"
              >
                <ArrowLeft size={13} weight="bold" /> Kembali ke katalog
              </Link>
            </div>
          </div>
        </div>
      </header>

      <section className="phi-section">
        <div className="phi-container-narrow phi-grid-major-left">
          <div>
            <span className="suptitle text-[var(--accent)]">Tentang paket</span>
            <p className="mt-4 whitespace-pre-line text-[0.95rem] leading-relaxed text-[var(--ink)]/85">
              {pkg.description}
            </p>

            <h2 className="text-card-fluid mt-12">Yang termasuk</h2>
            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {pkg.facilities.map((facility) => (
                <li
                  key={facility}
                  className="flex items-start gap-2 border-b border-[var(--line)] pb-2 text-sm text-[var(--ink)]/85"
                >
                  <Check
                    size={14}
                    weight="bold"
                    className="mt-1 shrink-0 text-[var(--accent)]"
                  />
                  <span>{facility}</span>
                </li>
              ))}
            </ul>
          </div>

          <aside>
            <div className="phi-card-pad sticky top-24 border border-[var(--line)] bg-[var(--surface)]">
              <p className="suptitle text-[var(--muted)]">Kontribusi</p>
              <p className="font-display mt-2 text-[2.4rem] leading-none text-[var(--ink)]">
                {pkg.slug === "paket-hasta-karya" ? "Mulai " : ""}
                {formatRupiah(pkg.price)}
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {perPerson ? "per peserta" : "per rombongan"} ·{" "}
                {pkg.min_pax === pkg.max_pax
                  ? `maks. ${pkg.max_pax} peserta`
                  : `${pkg.min_pax}–${pkg.max_pax} peserta`}
              </p>

              <ul className="mt-5 space-y-2 text-xs text-[var(--ink)]/80">
                <li className="flex items-center gap-2">
                  <UsersThree size={14} className="shrink-0 text-[var(--accent)]" />
                  Satu rombongan per hari
                </li>
                <li className="flex items-center gap-2">
                  <Check size={14} className="shrink-0 text-[var(--accent)]" />
                  Pemandu yang tumbuh di kampung
                </li>
              </ul>

              <Link
                href={`/book/${pkg.slug}`}
                className="btn-pill btn-pill--solid mt-6 w-full justify-between"
              >
                <span>Reservasi Paket Ini</span>
                <span>
                  <ArrowRight size={12} weight="bold" />
                </span>
              </Link>

              <a
                href={`https://wa.me/${settings.whatsapp_number}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-2 text-xs text-[var(--muted)] hover:text-[var(--accent)]"
              >
                <WhatsappLogo size={14} weight="fill" /> Hubungi {settings.whatsapp_label}
              </a>
            </div>
          </aside>
        </div>
      </section>

      <section className="phi-section border-t border-[var(--line)]">
        <div className="phi-container-narrow">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-card-fluid">Paket lain di Polowijen</h2>
            <Link
              href="/paket"
              className="inline-flex items-center gap-2 text-xs text-[var(--accent)] hover:underline"
            >
              Lihat semua paket <ArrowRight size={13} weight="bold" />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {others.map((item) => (
              <Link
                key={item.id}
                href={`/paket/${item.slug}`}
                data-shared-image
                className="group block border border-[var(--line)] bg-[var(--surface)] transition-colors duration-200 hover:border-[var(--accent)]"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={item.image_webp || FALLBACK_IMAGE}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4">
                  <p className="font-display text-lg leading-tight text-[var(--ink)]">
                    {item.name}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {formatRupiah(item.price)}{" "}
                    {item.price_type === "PER_PERSON" ? "/ peserta" : "/ grup"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
