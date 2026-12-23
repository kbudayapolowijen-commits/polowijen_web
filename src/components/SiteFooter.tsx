"use client";

import Link from "next/link";
import { ArrowRight, WhatsappLogo } from "@phosphor-icons/react";
import { FOOTER_NAV } from "@/content/site";

/** Flat-top 5-column olive footer shared across public routes. */
export function SiteFooter() {
  return (
    <footer className="kbp-footer text-[var(--surface)]">
      <div className="kbp-container pt-[clamp(4rem,7vw,6.5rem)] pb-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-[var(--grid-gap)]">
          <div>
            <p className="suptitle text-[var(--surface)]/70">Jelajahi</p>
            <ul className="mt-4 space-y-2 text-xs">
              <li>
                <Link href="/" className="hover:underline">
                  Beranda
                </Link>
              </li>
              {FOOTER_NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="suptitle text-[var(--surface)]/70">Informasi</p>
            <ul className="mt-4 space-y-2 text-xs">
              <li>
                <Link href="/reservasi" className="hover:underline">
                  Cara Reservasi
                </Link>
              </li>
              <li>
                <Link href="/sop" className="hover:underline">
                  SOP Tugas Belajar &amp; Riset
                </Link>
              </li>
              <li>
                <Link href="/auth" className="hover:underline">
                  Masuk / Daftar Akun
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

          <div>
            <p className="suptitle text-[var(--surface)]/70">Sanggar Polowijen</p>
            <p className="mt-4 text-xs leading-relaxed text-[var(--surface)]/90">
              Jl. Cakalang RT 3 RW 2,
              <br />
              Polowijen, Kec. Blimbing,
              <br />
              Kota Malang, Jawa Timur 65126
            </p>
            <a
              href="https://wa.me/628155181303"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 text-xs hover:underline"
            >
              <WhatsappLogo size={15} weight="fill" /> Ki Demang · 0815-5181-303
            </a>
          </div>

          <div>
            <p className="suptitle text-[var(--surface)]/70">Kunjungan</p>
            <p className="mt-4 text-xs leading-relaxed text-[var(--surface)]/90">
              Eksklusif 1 grup per hari
              <br />
              Kapasitas 10–30 peserta
            </p>
            <p className="mt-4 text-xs leading-relaxed text-[var(--surface)]/80">
              Selasa – Minggu
              <br />
              10.00 – 17.00 WIB
            </p>
          </div>

          <div>
            <p className="suptitle text-[var(--surface)]/70">Terhubung</p>
            <p className="mt-4 max-w-[30ch] text-xs leading-relaxed text-[var(--surface)]/90">
              Jadwalkan kunjungan studi, riset budaya, atau lokakarya bersama warga Polowijen.
            </p>
            <Link href="/book/paket-sambang-kampung" className="btn-pill mt-5">
              <span>Reservasi Kunjungan</span>
              <span>
                <ArrowRight size={12} weight="bold" />
              </span>
            </Link>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-[var(--surface)]/25 pt-6 text-[0.6875rem] text-[var(--surface)]/75 md:flex-row md:items-center md:justify-between">
          <span>© {new Date().getFullYear()} Kampung Budaya Polowijen. Seluruh hak dilindungi.</span>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/reservasi" className="hover:text-[var(--surface)] hover:underline">
              Panduan Kunjungan
            </Link>
            <Link href="/sop" className="hover:text-[var(--surface)] hover:underline">
              SOP Kunjungan
            </Link>
            <Link href="/kredit" className="hover:text-[var(--surface)] hover:underline">
              Kredit Foto
            </Link>
          </div>
          <span>Arsip Hidup Topeng Malangan</span>
        </div>
      </div>
    </footer>
  );
}
