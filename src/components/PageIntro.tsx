import type { ReactNode } from "react";

/** Static inner-page header. No GSAP hooks: new pages stay quiet. */
export function PageIntro({
  index,
  eyebrow,
  title,
  lead,
  image,
  imageAlt,
  children,
}: {
  index: string;
  eyebrow: string;
  title: string;
  lead: string;
  image: string;
  imageAlt: string;
  children?: ReactNode;
}) {
  return (
    <section className="kbp-container pt-32 pb-12 md:pt-40">
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-[var(--grid-gap)]">
        <p className="suptitle text-[var(--accent)] lg:col-span-3">
          {index} / {eyebrow}
        </p>
        <div className="lg:col-span-8 lg:col-start-5">
          <h1 className="text-section-fluid">{title}</h1>
          <p className="text-lead mt-5 max-w-[52ch] text-[var(--muted)]">{lead}</p>
          {children}
        </div>
      </div>
      <div className="media-frame mt-12 aspect-[16/7]">
        <img src={image} alt={imageAlt} />
      </div>
    </section>
  );
}
