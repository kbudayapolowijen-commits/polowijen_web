import { getSessionUser } from "@/infrastructure/auth/session";
import { listPublishedPosts } from "@/infrastructure/db/repositories/post";
import { PageIntro } from "@/components/PageIntro";
import { PublicShell } from "@/components/PublicShell";
import { PAGE_COPY } from "@/content/site";

export const dynamic = "force-dynamic";

const FALLBACK_IMAGE = "/images/arsip-topeng.webp";

export default async function GaleriPage() {
  const [user, posts] = await Promise.all([getSessionUser(), listPublishedPosts()]);
  const copy = PAGE_COPY.galeri;
  const images = posts.filter((post) => Boolean(post.image_webp));

  return (
    <PublicShell user={user}>
      <PageIntro
        index="05"
        eyebrow={copy.eyebrow}
        title={copy.title}
        lead={copy.lead}
        image={copy.image}
        imageAlt="Arsip wayang dan topeng Kampung Budaya Polowijen"
      />
      <section className="kbp-container pb-[clamp(4.5rem,8vw,9rem)]">
        <div className="kbp-grid">
          {images.map((post) => (
            <figure key={post.id} className="span-4">
              <div className="media-frame aspect-[4/5]">
                <img src={post.image_webp || FALLBACK_IMAGE} alt={post.title} loading="lazy" />
              </div>
              <figcaption className="mt-3 font-mono-tech text-[0.625rem] tracking-[0.1em] uppercase text-[var(--muted)]">
                {post.title}
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-10 text-xs text-[var(--muted)]">
          Foto lain tersedia di{" "}
          <a href="/kredit" className="underline">
            halaman kredit
          </a>
          .
        </p>
      </section>
    </PublicShell>
  );
}
