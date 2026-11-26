"use client";

import Link from "next/link";
import { MaskHappy, UsersThree, WhatsappLogo } from "@phosphor-icons/react";
import { LANDING_INDEX } from "@/content/site";

/** Footer shared by the landing index and its dedicated public pages. */
export function SiteFooter() {
  return (
    <footer className="kbp-footer text-[var(--surface)]">
      <span className="kbp-footer__mark" aria-hidden="true">
        Polowijen
      </span>
      <div className="kbp-container relative py-[clamp(4.5rem,7vw,7rem)] kbp-footer__inner">
        <div className="kbp-grid">
          <div className="col-1-4">
            <p className="font-display text-[1.6rem] leading-tight">
              Kampung Budaya
              <br />
              Polowijen
            </p>
            <p className="mt-4 max-w-[26ch] text-xs leading-relaxed text-[var(--surface)]/75">
              Jl. Cakalang, Polowijen, Kec. Blimbing, Kota Malang, Jawa Timur.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 text-xs text-[var(--surface)]/75">
              <MaskHappy size={15} weight="duotone" /> Sejak 2017 · 1 grup per hari
            </p>
          </div>

          <div className="col-5-7">
            <p className="suptitle text-[var(--surface)]/60">Jelajahi</p>
            <ul className="mt-3 space-y-1.5 text-xs">
              {LANDING_INDEX.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-8-9">
            <p className="suptitle text-[var(--surface)]/60">Akun</p>
            <ul className="mt-3 space-y-1.5 text-xs">
              <li>
                <Link href="/auth" className="hover:underline">
                  Masuk / Daftar
                </Link>
              </li>
              <li>
                <Link href="/my-bookings" className="hover:underline">
                  Riwayat Pesanan
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:underline">
                  Dashboard Admin
                </Link>
              </li>
              <li>
                <Link href="/kredit" className="hover:underline">
                  Kredit Foto
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-10-12">
            <p className="suptitle text-[var(--surface)]/60">Kontak</p>
            <a
              href="https://wa.me/6281234567890"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 text-xs hover:underline"
            >
              <WhatsappLogo size={16} weight="fill" /> +62 812 3456 7890
            </a>
            <p className="mt-3 inline-flex items-center gap-2 text-xs text-[var(--surface)]/75">
              <UsersThree size={15} /> 10–30 peserta per rombongan
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-[var(--surface)]/25 pt-5 text-[0.625rem] tracking-[0.1em] uppercase text-[var(--surface)]/60 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Kampung Budaya Polowijen</span>
          <span>Arsip Hidup Topeng Malangan</span>
        </div>
      </div>
    </footer>
  );
}
