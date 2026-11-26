import { getSessionUser } from "@/infrastructure/auth/session";
import { PageIntro } from "@/components/PageIntro";
import { PublicShell } from "@/components/PublicShell";
import { PAGE_COPY } from "@/content/site";

export const dynamic = "force-dynamic";

export default async function PelestarianPage() {
  const user = await getSessionUser();
  const copy = PAGE_COPY.pelestarian;

  return (
    <PublicShell user={user}>
      <PageIntro
        index="04"
        eyebrow={copy.eyebrow}
        title={copy.title}
        lead={copy.lead}
        image={copy.image}
        imageAlt="Tari tradisional di Kampung Budaya Polowijen"
      />
      <section className="kbp-container phi-section">
        <div className="kbp-grid">
          {copy.blocks.map((block, index) => (
            <article key={block.heading} className="lg:col-span-4">
              <span className="suptitle text-[var(--accent)]">0{index + 1}</span>
              <h2 className="font-display mt-3 text-[1.5rem] leading-tight">{block.heading}</h2>
              <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">{block.body}</p>
            </article>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
