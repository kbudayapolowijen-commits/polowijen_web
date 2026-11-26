import { getSessionUser } from "@/infrastructure/auth/session";
import { listPublishedPosts } from "@/infrastructure/db/repositories/post";
import { PageIntro } from "@/components/PageIntro";
import { PublicShell } from "@/components/PublicShell";
import { PAGE_COPY } from "@/content/site";
import { formatDateId } from "@/shared/format";

export const dynamic = "force-dynamic";

const FALLBACK_IMAGE = "/images/arsip-topeng.webp";

const excerpt = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

export default async function StoriesPage() {
  const [user, posts] = await Promise.all([getSessionUser(), listPublishedPosts()]);
  const copy = PAGE_COPY.stories;

  return (
    <PublicShell user={user}>
      <PageIntro
        index="03"
        eyebrow={copy.eyebrow}
        title={copy.title}
        lead={copy.lead}
        image={copy.image}
        imageAlt="Arsip dokumentasi Kampung Budaya Polowijen"
      />

      <section className="kbp-container phi-section">
        <blockquote className="border-l border-[var(--accent)] pl-6 font-display text-[1.75rem] leading-snug md:text-[2.25rem]">
          “Langgam Polowijen lahir dari tatah kayu sengon untuk Panji, Sekartaji, dan Klana
          Sewandana.”
        </blockquote>
        <p className="mt-3 font-mono-tech text-[0.625rem] tracking-[0.12em] uppercase text-[var(--muted)]">
          Catatan sanggar · Ki Tjondro Suwono
        </p>
      </section>

      <section className="kbp-container pb-[clamp(4.5rem,8vw,9rem)]">
        <div className="kbp-grid">
          {posts.map((post) => (
            <article key={post.id} className="span-6">
              <div className="media-frame aspect-[16/10]">
                <img
                  src={post.image_webp || FALLBACK_IMAGE}
                  alt={post.title}
                  loading="lazy"
                />
              </div>
              <p className="suptitle mt-4 text-[var(--accent)]">
                {post.category} · {formatDateId(post.event_date || post.created_at)}
              </p>
              <h2 className="font-display mt-2 text-[1.5rem] leading-tight">{post.title}</h2>
              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[var(--muted)]">
                {excerpt(post.content).slice(0, 220)}
              </p>
            </article>
          ))}
        </div>
      </section>
    </PublicShell>
  );
}
