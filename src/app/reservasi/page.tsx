import Link from "next/link";
import { getSessionUser } from "@/infrastructure/auth/session";
import { PageIntro } from "@/components/PageIntro";
import { PublicShell } from "@/components/PublicShell";
import { BOOKING_STEP, PAGE_COPY } from "@/content/site";

export const dynamic = "force-dynamic";

export default async function ReservasiPage() {
  const user = await getSessionUser();
  const copy = PAGE_COPY.reservasi;

  return (
    <PublicShell user={user}>
      <PageIntro
        index="06"
        eyebrow={copy.eyebrow}
        title={copy.title}
        lead={copy.lead}
        image={copy.image}
        imageAlt="Pelataran Kampung Budaya Polowijen"
      >
        <div className="mt-8 flex flex-wrap items-center gap-2.5">
          <Link href={BOOKING_STEP.href} className="btn-pill btn-pill--solid">
            <span>{BOOKING_STEP.label}</span>
            <span aria-hidden="true">→</span>
          </Link>
          <Link href="/paket" className="btn-pill">
            <span>Lihat paket dulu</span>
            <span aria-hidden="true">→</span>
          </Link>
          <Link href="/sop" className="btn-pill">
            <span>Baca SOP kunjungan</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </PageIntro>
      <section className="kbp-container phi-section">
        <div className="kbp-grid">
          {copy.blocks.map((block) => (
            <article key={block.heading} className="lg:col-span-4">
              <h2 className="font-display text-[1.5rem] leading-tight">{block.heading}</h2>
              <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">{block.body}</p>
            </article>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
