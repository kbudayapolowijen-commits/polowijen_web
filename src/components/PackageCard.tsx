"use client";

import Link from "next/link";
import { ArrowRight, Check } from "@phosphor-icons/react";
import type { PackageItem } from "@/core/package/types";
import { formatRupiah } from "@/shared/format";

const FALLBACK_IMAGE = "/images/arsip-topeng.webp";

/** Package link used on the landing strip and the dedicated catalog page. */
export function PackageCard({ pkg, index }: { pkg: PackageItem; index: number }) {
  const perPerson = pkg.price_type === "PER_PERSON";

  return (
    <Link href={`/paket/${pkg.slug}`} data-shared-image className="pkg-card group">
      <div className="pkg-card__media">
        <img src={pkg.image_webp || FALLBACK_IMAGE} alt={pkg.name} loading="lazy" />
      </div>
      <div className="pkg-card__veil" />
      <div className="pkg-card__head">
        <span className="chip">{String(index + 1).padStart(2, "0")}</span>
        <span className={`chip ${perPerson ? "chip--accent" : "chip--jade"}`}>
          {perPerson ? "Per Orang" : "Per Grup"}
        </span>
      </div>
      <div className="pkg-card__foot">
        <p className="font-display text-[1.5rem] leading-tight">{pkg.name}</p>
        <p className="pkg-card__price mt-2">
          {pkg.slug === "paket-hasta-karya" ? "Mulai " : ""}
          {formatRupiah(pkg.price)} <small>{perPerson ? "/ peserta" : "/ rombongan"}</small>
        </p>
        <div className="pkg-card__facilities">
          {pkg.facilities.slice(0, 3).map((facility) => (
            <span key={facility}>
              <Check size={10} weight="bold" /> {facility}
            </span>
          ))}
        </div>
        <span className="mt-3 inline-flex items-center gap-2 text-[0.625rem] font-semibold tracking-[0.1em] uppercase">
          Lihat paket
          <span className="grid size-7 place-items-center rounded-full border border-[var(--surface)]/45 transition-transform duration-500 group-hover:rotate-45">
            <ArrowRight size={12} weight="bold" />
          </span>
        </span>
      </div>
    </Link>
  );
}
