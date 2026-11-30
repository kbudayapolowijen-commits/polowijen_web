import Link from "next/link";
import { getSessionUser } from "@/infrastructure/auth/session";
import { listActivePackages } from "@/infrastructure/db/repositories/package";
import { PageIntro } from "@/components/PageIntro";
import { PackageCard } from "@/components/PackageCard";
import { PublicShell } from "@/components/PublicShell";

export const dynamic = "force-dynamic";

export default async function PaketPage() {
  const [user, packages] = await Promise.all([getSessionUser(), listActivePackages()]);

  return (
    <PublicShell user={user}>
      <PageIntro
        index="02"
        eyebrow="Paket Layanan"
        title="Lima cara masuk ke Polowijen"
        lead="Setiap paket disiapkan untuk satu rombongan per hari. Pilih yang paling dekat dengan keinginan grup Anda, lalu lanjut ke tanggal dan kuota."
        image="/images/sambung-kampung.webp"
        imageAlt="Rombongan mengikuti kegiatan di Kampung Budaya Polowijen"
      />
      <section className="kbp-container phi-section">
        <div className="kbp-grid">
          {packages.map((pkg, index) => (
            <div key={pkg.id} className="span-6">
              <PackageCard pkg={pkg} index={index} />
            </div>
          ))}
        </div>
        <div className="mt-12 border-t border-[var(--line)] pt-6">
          <Link href="/reservasi" className="btn-pill btn-pill--solid">
            <span>Cara reservasi</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
