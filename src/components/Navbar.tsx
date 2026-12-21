"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, List, ShieldCheck, SignOut, Ticket, X } from "@phosphor-icons/react";
import { gsap, useGSAP } from "@/shared/gsap";
import type { SessionUser } from "@/core/user/types";

const NAV_LINKS = [
  { href: "/sejarah", label: "Sejarah & Silsilah", index: "01" },
  { href: "/paket", label: "Paket Layanan", index: "02" },
  { href: "/stories", label: "Cerita & Maestro", index: "03" },
  { href: "/pelestarian", label: "Pelestarian Budaya", index: "04" },
  { href: "/galeri", label: "Galeri Arsip", index: "05" },
  { href: "/reservasi", label: "Reservasi Rombongan", index: "06" },
  { href: "/sop", label: "SOP Kunjungan", index: "07" },
] as const;

export function Navbar({ user }: { user: SessionUser | null }) {
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [code, setCode] = useState("");
  const headerRef = useRef<HTMLElement>(null);
  const lastScrollY = useRef(0);
  const scrollDeltaAcc = useRef(0);
  const hasMounted = useRef(false);

  useEffect(() => {
    setHidden(false);
    scrollDeltaAcc.current = 0;
    lastScrollY.current = window.scrollY;
  }, [pathname]);

  useEffect(() => {
    lastScrollY.current = window.scrollY;
    const onScroll = () => {
      const currentY = window.scrollY;
      setScrolled(currentY > 24);

      const frameDelta = currentY - lastScrollY.current;
      lastScrollY.current = currentY;

      if (currentY <= 80) {
        scrollDeltaAcc.current = 0;
        setHidden(false);
        return;
      }

      if (frameDelta === 0) return;

      // Reset accumulator whenever scroll direction flips so gentle Lenis/trackpad motion stays responsive
      if (
        (frameDelta > 0 && scrollDeltaAcc.current < 0) ||
        (frameDelta < 0 && scrollDeltaAcc.current > 0)
      ) {
        scrollDeltaAcc.current = 0;
      }

      scrollDeltaAcc.current += frameDelta;

      if (scrollDeltaAcc.current > 16) {
        scrollDeltaAcc.current = 0;
        setHidden(true);
      } else if (scrollDeltaAcc.current < -10) {
        scrollDeltaAcc.current = 0;
        setHidden(false);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isHidden = hidden && !open;

  useGSAP(
    () => {
      const header = headerRef.current;
      if (!header) return;

      const targetY = isHidden ? -105 : 0;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (!hasMounted.current || reducedMotion) {
        hasMounted.current = true;
        gsap.set(header, { yPercent: targetY });
        return;
      }

      gsap.to(header, {
        yPercent: targetY,
        duration: isHidden ? 0.44 : 0.52,
        ease: isHidden ? "power3.inOut" : "malangan",
        overwrite: "auto",
      });
    },
    { dependencies: [isHidden] }
  );

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const handleLogout = async () => {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setOpen(false);
    router.refresh();
  };

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    setOpen(false);
    router.push(`/booking/${encodeURIComponent(cleaned)}`);
  };

  const solid = scrolled || open || pathname !== "/";

  return (
    <>
      <header
        ref={headerRef}
        aria-hidden={isHidden || undefined}
        className={`fixed inset-x-0 top-0 z-40 will-change-transform transition-[background-color,border-color,color] duration-300 ease-out ${
          isHidden ? "pointer-events-none" : ""
        } ${
          solid
            ? "border-b bg-[var(--ground)]/95 text-[var(--ink)] backdrop-blur-md"
            : "border-b border-transparent bg-transparent text-[var(--surface)]"
        }`}
        style={{ borderColor: solid ? "var(--line)" : "transparent" }}
      >
        <div className="kbp-container grid h-16 grid-cols-3 items-center md:h-20">
          {/* Left: MENU */}
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="kbp-drawer"
              className="group inline-flex items-center gap-2.5 text-[0.6875rem] font-medium tracking-[0.12em] uppercase"
            >
              <List
                size={17}
                weight="bold"
                className={solid ? "text-[var(--accent)]" : "text-current"}
              />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>

          {/* Center: wordmark */}
          <Link
            href="/"
            className="flex flex-col items-center justify-center text-center leading-none"
            aria-label="Kampung Budaya Polowijen — Beranda"
          >
            <span className="font-display text-[0.8rem] whitespace-nowrap uppercase tracking-[0.06em] md:text-[1.15rem] md:tracking-[0.02em]">
              Kampung Budaya
            </span>
            <span
              className={`font-display mt-0.5 text-[0.8rem] whitespace-nowrap uppercase tracking-[0.2em] md:text-[1.15rem] md:tracking-[0.24em] ${
                solid ? "text-[var(--accent)]" : "text-current"
              }`}
            >
              Polowijen
            </span>
          </Link>

          {/* Right: enquiry / account (hidden when logged in as ADMIN) */}
          <div className="flex items-center justify-end gap-4">
            {user?.role !== "ADMIN" && (
              <>
                {user && (
                  <Link
                    href="/my-bookings"
                    className="hidden items-center gap-1.5 text-[0.6875rem] font-medium tracking-[0.12em] uppercase hover:text-[var(--accent)] md:inline-flex"
                  >
                    <Ticket size={14} />
                    <span className="max-w-[9rem] truncate">
                      {user.name.split(" ").slice(0, 2).join(" ")}
                    </span>
                  </Link>
                )}
                <Link href="/book/paket-sambang-kampung" className="btn-pill btn-pill--solid hidden sm:inline-flex">
                  <span>Reservasi</span>
                  <span>
                    <ArrowRight size={12} weight="bold" />
                  </span>
                </Link>
                <Link
                  href={user ? "/my-bookings" : "/auth"}
                  className="text-[0.6875rem] font-medium tracking-[0.12em] uppercase sm:hidden"
                >
                  {user ? "Akun" : "Masuk"}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Slide-over drawer */}
      <div
        id="kbp-drawer"
        aria-hidden={!open}
        className={`fixed inset-0 z-50 transition-opacity duration-500 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div
          className="absolute inset-0 bg-[var(--forest)]/35 backdrop-blur-[2px]"
          onClick={() => setOpen(false)}
        />

        <div
          className="absolute inset-y-0 left-0 flex w-full max-w-[46rem] flex-col bg-[var(--ground)] transition-transform duration-700 md:w-[62%]"
          style={{
            transform: open ? "translate3d(0, 0, 0)" : "translate3d(-100%, 0, 0)",
            transitionTimingFunction: "cubic-bezier(0.19, 1, 0.22, 1)",
          }}
        >
          <div className="flex items-center justify-between px-[var(--gutter)] py-6">
            <span className="suptitle text-[var(--muted)]">Navigasi</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup menu"
              className="inline-flex items-center gap-2 text-[0.6875rem] font-medium tracking-[0.12em] uppercase"
            >
              <span>Tutup</span>
              <X size={16} weight="bold" />
            </button>
          </div>

          <div className="hairline flex-1 overflow-y-auto border-t px-[var(--gutter)] py-8">
            <nav aria-label="Navigasi utama" className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-[var(--grid-gap)]">
              <ul className="flex flex-col md:col-span-6">
                {NAV_LINKS.map((item) => (
                  <li key={item.href} className="hairline border-b">
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="group flex w-full items-baseline gap-4 py-3 text-left"
                    >
                      <span className="font-mono-tech text-[0.625rem] text-[var(--muted)]">
                        {item.index}
                      </span>
                      <span className="font-display text-[1.6rem] leading-tight transition-colors group-hover:text-[var(--accent)] md:text-[2rem]">
                        {item.label}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="flex flex-col gap-6 md:col-span-6">
                <div className="hairline border p-4">
                  <p className="suptitle mb-2 text-[var(--muted)]">Lacak Booking</p>
                  <form onSubmit={handleLookup} className="flex flex-col gap-2">
                    <input
                      type="text"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="KBP-YYYYMMDD-XXX"
                      aria-label="Kode booking"
                      className="field font-mono-tech text-xs uppercase"
                    />
                    <button type="submit" className="btn-pill btn-pill--solid w-full justify-between">
                      <span>Cek Status</span>
                      <span>
                        <ArrowRight size={12} weight="bold" />
                      </span>
                    </button>
                  </form>
                </div>

                <div className="flex flex-col gap-2 text-xs">
                  <Link
                    href={user ? "/my-bookings" : "/auth"}
                    onClick={() => setOpen(false)}
                    className="hairline flex items-center justify-between border-b pb-2 hover:text-[var(--accent)]"
                  >
                    <span>{user ? "Riwayat Pesanan Saya" : "Masuk / Daftar Akun"}</span>
                    <ArrowRight size={13} />
                  </Link>
                  {user?.role === "ADMIN" && (
                    <Link
                      href="/admin"
                      onClick={() => setOpen(false)}
                      className="hairline flex items-center justify-between border-b pb-2 hover:text-[var(--accent)]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck size={14} weight="fill" /> Dashboard Admin
                      </span>
                      <ArrowRight size={13} />
                    </Link>
                  )}
                  {user && (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="hairline flex cursor-pointer items-center justify-between border-b pb-2 text-left hover:text-[var(--accent)]"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <SignOut size={14} weight="bold" /> Keluar Akun
                      </span>
                    </button>
                  )}
                </div>

                <div className="text-xs leading-relaxed text-[var(--muted)]">
                  <p className="suptitle mb-2 text-[var(--ink)]">Kunjungan</p>
                  <p>
                    Jl. Cakalang, Polowijen, Kec. Blimbing,
                    <br />
                    Kota Malang, Jawa Timur.
                  </p>
                  <p className="mt-2">Eksklusif 1 rombongan per hari · 10–30 peserta.</p>
                </div>
              </div>
            </nav>
          </div>

          <div className="bamboo shrink-0" aria-hidden="true" />
        </div>
      </div>
    </>
  );
}
