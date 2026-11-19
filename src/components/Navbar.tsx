"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarCheck,
  Compass,
  MagnifyingGlass,
  MoonStars,
  ShieldCheck,
  SignIn,
  SignOut,
  SunDim,
  Ticket,
  X,
} from "@phosphor-icons/react";
import { gsap, useGSAP } from "@/lib/gsap";
import type { SessionUser } from "@/lib/auth";

export function Navbar({ user }: { user: SessionUser | null }) {
  const navRef = useRef<HTMLElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  const [isDark, setIsDark] = useState(true);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [bookingCodeInput, setBookingCodeInput] = useState("");

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  const { contextSafe } = useGSAP({ scope: navRef });

  const toggleTheme = () => {
    const html = document.documentElement;
    const nextDark = !html.classList.contains("dark");
    html.classList.toggle("dark", nextDark);
    setIsDark(nextDark);
    try {
      localStorage.setItem("kbp_theme", nextDark ? "dark" : "light");
    } catch {}
  };

  const scrollToSection = contextSafe((sectionId: string) => {
    if (pathname !== "/") {
      router.push(`/#${sectionId}`);
      return;
    }
    const target = document.getElementById(sectionId);
    if (!target) return;
    gsap.to(window, {
      duration: 0.9,
      scrollTo: { y: target, offsetY: 84 },
      ease: "power3.inOut",
    });
  });

  useGSAP(
    () => {
      if (!modalRef.current) return;
      if (lookupOpen) {
        gsap.to(modalRef.current, {
          autoAlpha: 1,
          y: 0,
          duration: 0.3,
          ease: "power3.out",
        });
      } else {
        gsap.to(modalRef.current, {
          autoAlpha: 0,
          y: -10,
          duration: 0.2,
          ease: "power2.in",
        });
      }
    },
    { dependencies: [lookupOpen] }
  );

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = bookingCodeInput.trim().toUpperCase();
    if (!cleaned) return;
    setLookupOpen(false);
    router.push(`/booking/${encodeURIComponent(cleaned)}`);
  };

  const handleLogout = async () => {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    router.refresh();
  };

  return (
    <header
      ref={navRef}
      className="fixed top-0 right-0 left-0 z-40 border-b border-[var(--line)] bg-[var(--glass)] backdrop-blur-md"
    >
      <div className="mx-auto flex h-18 max-w-[1400px] items-center justify-between px-4 sm:px-6 lg:px-10">
        {/* Brand Identity */}
        <Link
          href="/"
          className="group flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] font-mono-tech text-xs font-bold tracking-wider text-[var(--accent)] transition-transform duration-300 group-hover:scale-105">
            KBP
          </span>
          <div className="flex flex-col">
            <span className="font-display text-sm font-bold tracking-tight sm:text-base">
              POLOWIJEN
            </span>
            <span className="font-mono-tech text-[10px] tracking-[0.16em] text-[var(--muted)] uppercase">
              Kampung Budaya
            </span>
          </div>
        </Link>

        {/* Single-line Desktop Navigation */}
        <nav aria-label="Navigasi Utama" className="hidden items-center gap-7 lg:flex">
          <button
            type="button"
            onClick={() => scrollToSection("sejarah")}
            className="cursor-pointer text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            Latar Belakang
          </button>
          <button
            type="button"
            onClick={() => scrollToSection("paket-budaya")}
            className="cursor-pointer text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            6 Paket Layanan
          </button>
          <button
            type="button"
            onClick={() => scrollToSection("eksplorasi-budaya")}
            className="cursor-pointer text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            Berita, Event & Galeri
          </button>
          <button
            type="button"
            onClick={() => setLookupOpen((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
          >
            <MagnifyingGlass size={16} weight="bold" />
            <span>Cek Kode Booking</span>
          </button>
        </nav>

        {/* Actions: Theme Toggle, Auth / Member, Primary CTA */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setLookupOpen((v) => !v)}
            aria-label="Cek Kode Booking"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] transition-transform active:scale-95 lg:hidden"
          >
            <MagnifyingGlass size={18} weight="bold" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Ubah ke Tema Terang" : "Ubah ke Tema Gelap"}
            title={isDark ? "Mode Terang (Limestone Courtyard)" : "Mode Gelap (Wayang Night)"}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] transition-transform hover:border-[var(--accent)] active:scale-95"
          >
            {isDark ? <SunDim size={19} weight="duotone" /> : <MoonStars size={19} weight="duotone" />}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition-transform hover:-translate-y-0.5"
                >
                  <ShieldCheck size={16} weight="fill" className="text-[var(--accent)]" />
                  <span className="hidden sm:inline">Admin CRUD</span>
                </Link>
              )}
              <Link
                href="/my-bookings"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
              >
                <Ticket size={16} weight="duotone" />
                <span className="max-w-[96px] truncate sm:max-w-[140px]">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Keluar Akun"
                aria-label="Keluar Akun"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
              >
                <SignOut size={16} weight="bold" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
            >
              <SignIn size={16} weight="bold" />
              <span>Masuk</span>
            </Link>
          )}

          <Link
            href="/book/paket-edukasi"
            className="hidden items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition-transform hover:-translate-y-0.5 active:scale-98 sm:inline-flex"
          >
            <CalendarCheck size={16} weight="bold" />
            <span>Pesan Kunjungan</span>
          </Link>
        </div>
      </div>

      {/* Quick Booking Code Lookup Dropdown Modal (controlled with GSAP autoAlpha) */}
      <div
        ref={modalRef}
        style={{ visibility: "hidden", opacity: 0 }}
        className="border-t border-[var(--line)] bg-[var(--surface)] px-4 py-4 shadow-xl"
      >
        <form
          onSubmit={handleLookupSubmit}
          className="mx-auto flex max-w-2xl flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
            <Compass size={18} className="text-[var(--accent)]" />
            <span>Lacak Pesanan Guest / Upload Bukti:</span>
          </div>
          <input
            type="text"
            value={bookingCodeInput}
            onChange={(e) => setBookingCodeInput(e.target.value)}
            placeholder="Masukkan Kode Booking (contoh: KBP-20261125-A9X)"
            aria-label="Kode Booking"
            className="flex-1 rounded-full border border-[var(--line)] bg-[var(--ground)] px-4 py-2 font-mono-tech text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="cursor-pointer rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-white transition-transform active:scale-95"
            >
              Cek Status
            </button>
            <button
              type="button"
              onClick={() => setLookupOpen(false)}
              aria-label="Tutup pencarian kode booking"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] text-[var(--muted)]"
            >
              <X size={15} />
            </button>
          </div>
        </form>
      </div>
    </header>
  );
}
