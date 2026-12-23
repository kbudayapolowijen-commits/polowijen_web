"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeSlash,
  LockKey,
  UserPlus,
} from "@phosphor-icons/react";
import { gsap, useGSAP } from "@/shared/gsap";

type AuthMode = "login" | "signup";

/**
 * Editorial 50/50 split-screen authentication atelier:
 * atmospheric Topeng Malangan photographic sanctuary on the left
 * paired with architectural hairline inputs and animated mode switcher on the right.
 */
export function AuthPortalClient({
  initialMode = "login",
}: {
  initialMode?: AuthMode;
}) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLImageElement>(null);
  const formBodyRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Subtle heritage photo aperture settle + optical pointer drift
  useGSAP(
    () => {
      const root = rootRef.current;
      const photo = photoRef.current;
      if (!root || !photo) return;

      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reducedMotion) return;

      gsap.fromTo(
        photo,
        { scale: 1.07 },
        { scale: 1.02, duration: 1.35, ease: "malangan" }
      );

      gsap.from("[data-auth-stagger]", {
        y: 18,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: "malangan",
        clearProps: "transform,opacity",
      });

      const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      if (!finePointer) return;

      const xTo = gsap.quickTo(photo, "x", { duration: 0.9, ease: "power3.out" });
      const yTo = gsap.quickTo(photo, "y", { duration: 0.9, ease: "power3.out" });

      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        const nx = event.clientX / window.innerWidth - 0.5;
        const ny = event.clientY / window.innerHeight - 0.5;
        xTo(-nx * 14);
        yTo(-ny * 10);
      };

      const onLeave = () => {
        xTo(0);
        yTo(0);
      };

      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
      return () => {
        root.removeEventListener("pointermove", onMove);
        root.removeEventListener("pointerleave", onLeave);
      };
    },
    { scope: rootRef }
  );

  // Gentle settle for Sign Up fields when toggling modes
  useGSAP(
    () => {
      if (mode !== "signup") return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      gsap.from("[data-signup-field]", {
        y: 10,
        opacity: 0,
        duration: 0.42,
        stagger: 0.06,
        ease: "malangan",
        clearProps: "transform,opacity",
      });
    },
    { scope: formBodyRef, dependencies: [mode] }
  );

  const switchMode = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: mode,
          name,
          email,
          phone,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Autentikasi gagal. Periksa kembali data Anda.");
        setLoading(false);
        return;
      }

      if (data.user?.role === "ADMIN") {
        router.push("/admin");
      } else {
        router.push("/my-bookings");
      }
      router.refresh();
    } catch {
      setError("Gagal menghubungi server autentikasi. Silakan coba lagi.");
      setLoading(false);
    }
  };

  return (
    <main
      ref={rootRef}
      className="grid min-h-[100dvh] grid-cols-1 bg-[var(--ground)] lg:grid-cols-12"
    >
      {/* Left 50%: Deep Forest Atmospheric Heritage Sanctuary */}
      <aside className="relative flex min-h-[12.5rem] flex-col justify-between overflow-hidden bg-[var(--forest)] text-[var(--surface)] lg:col-span-6 lg:min-h-[100dvh]">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            ref={photoRef}
            src="/images/pendopo-topeng.webp"
            alt="Koleksi Topeng Malangan dan pendopo sanggar Kampung Budaya Polowijen"
            className="h-full w-full object-cover object-center will-change-transform"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(20, 26, 20, 0.78) 0%, rgba(20, 26, 20, 0.58) 45%, rgba(20, 26, 20, 0.92) 100%)",
            }}
          />
        </div>

        {/* Crest bar */}
        <div className="relative z-10 flex items-center justify-between px-[var(--gutter)] pt-5 lg:pt-9">
          <Link href="/" className="inline-flex flex-col leading-none">
            <span className="font-display text-sm tracking-[0.06em] uppercase lg:text-base">
              Kampung Budaya
            </span>
            <span className="font-display mt-0.5 text-sm tracking-[0.22em] text-[var(--surface)]/85 uppercase lg:text-base">
              Polowijen
            </span>
          </Link>
          <span className="font-mono-tech text-[0.6875rem] tracking-[0.14em] text-[var(--surface)]/80 uppercase">
            07°56&apos;S · Malang
          </span>
        </div>

        {/* Main editorial thesis */}
        <div className="relative z-10 px-[var(--gutter)] py-6 lg:my-auto lg:py-0">
          <h1
            data-auth-stagger
            className="font-display max-w-[14ch] text-[clamp(1.9rem,3.8vw,3.9rem)] leading-[1.03] font-light tracking-[-0.02em] text-[var(--surface)]"
          >
            Pintu Masuk Ruang Hidup Polowijen.
          </h1>
          <p
            data-auth-stagger
            className="mt-4 hidden max-w-[42ch] text-sm leading-relaxed text-[var(--surface)]/86 lg:block"
          >
            Kelola jadwal kunjungan rombongan sekolah, kampus, maupun riset budaya—atau
            lanjutkan reservasi langsung tanpa perlu membuat akun terlebih dahulu.
          </p>
        </div>

        {/* Bottom heritage notes */}
        <div className="relative z-10 hidden px-[var(--gutter)] pb-9 lg:block">
          <div
            data-auth-stagger
            className="grid grid-cols-2 gap-6 border-t border-[var(--surface)]/20 pt-6"
          >
            <div>
              <p className="font-mono-tech text-[0.625rem] tracking-[0.14em] text-[var(--surface)]/75 uppercase">
                Tautan Otomatis
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--surface)]/88">
                Pesanan Guest sebelumnya dengan email yang sama otomatis terhubung saat mendaftar.
              </p>
            </div>
            <div>
              <p className="font-mono-tech text-[0.625rem] tracking-[0.14em] text-[var(--surface)]/75 uppercase">
                Arsip &amp; E-Ticket
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--surface)]/88">
                Simpan seluruh kode booking, status pembayaran, dan tiket rombongan dalam satu portal.
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right 50%: Architectural Hairline Form Atelier */}
      <section className="flex flex-col justify-between px-[var(--gutter)] py-6 lg:col-span-6 lg:py-9">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="group inline-flex items-center gap-2 text-[0.6875rem] font-medium tracking-[0.12em] text-[var(--ink)] uppercase transition-colors hover:text-[var(--accent)]"
          >
            <ArrowLeft
              size={14}
              weight="bold"
              className="transition-transform duration-300 group-hover:-translate-x-0.5"
            />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>

        {/* Form column centered with ample negative space */}
        <div ref={formBodyRef} className="mx-auto my-auto w-full max-w-[26rem] py-8 lg:py-6">
          <h2
            data-auth-stagger
            className="font-display text-[clamp(2rem,2.8vw,2.65rem)] leading-[1.08] tracking-[-0.02em] text-[var(--ink)]"
          >
            {mode === "login" ? "Masuk ke Akun Anda" : "Buat Akun Koordinator"}
          </h2>
          <p
            data-auth-stagger
            className="mt-2.5 text-xs leading-relaxed text-[var(--ink)]/72 md:text-sm"
          >
            {mode === "login"
              ? "Akses riwayat kunjungan, status verifikasi, dan E-Ticket rombongan."
              : "Daftarkan akun koordinator instansi untuk menyimpan riwayat reservasi."}
          </p>

          {/* Animated underline mode switcher */}
          <div
            role="tablist"
            aria-label="Pilih mode autentikasi"
            className="relative mt-8 grid grid-cols-2 border-b border-[var(--line)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => switchMode("login")}
              className={`cursor-pointer pb-3 text-left text-xs font-semibold tracking-[0.08em] uppercase transition-colors ${mode === "login"
                  ? "text-[var(--ink)]"
                  : "text-[var(--ink)]/55 hover:text-[var(--ink)]"
                }`}
            >
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => switchMode("signup")}
              className={`cursor-pointer pb-3 text-left text-xs font-semibold tracking-[0.08em] uppercase transition-colors ${mode === "signup"
                  ? "text-[var(--ink)]"
                  : "text-[var(--ink)]/55 hover:text-[var(--ink)]"
                }`}
            >
              Daftar Akun
            </button>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[-1px] left-0 h-[1.5px] w-1/2 bg-[var(--accent)] transition-transform duration-500"
              style={{
                transform: mode === "login" ? "translateX(0%)" : "translateX(100%)",
                transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          </div>

          {error && (
            <div
              role="alert"
              data-auth-error
              className="mt-6 rounded-[2px] border border-[#9f2d20]/35 bg-[#fdf2f0] px-4 py-3 text-xs font-medium text-[#7f1d1d]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            {mode === "signup" && (
              <div data-signup-field className="flex flex-col gap-1">
                <label htmlFor="auth-name" className="field-label text-[var(--ink)]/85">
                  Nama Lengkap Koordinator
                </label>
                <div className="auth-field-wrap">
                  <input
                    id="auth-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Raka Pratama"
                    className="auth-input"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label htmlFor="auth-email" className="field-label text-[var(--ink)]/85">
                Alamat Email
              </label>
              <div className="auth-field-wrap">
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@instansi.ac.id"
                  className="auth-input"
                />
              </div>
              {mode === "signup" && (
                <p className="mt-1 text-[11px] leading-snug text-[var(--ink)]/68">
                  Pesanan Guest sebelumnya dengan email ini otomatis tertaut setelah mendaftar.
                </p>
              )}
            </div>

            {mode === "signup" && (
              <div data-signup-field className="flex flex-col gap-1">
                <label htmlFor="auth-phone" className="field-label text-[var(--ink)]/85">
                  Nomor WhatsApp Aktif
                </label>
                <div className="auth-field-wrap">
                  <input
                    id="auth-phone"
                    type="tel"
                    inputMode="tel"
                    required
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="081234567890"
                    className="auth-input"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label htmlFor="auth-password" className="field-label text-[var(--ink)]/85">
                Kata Sandi
              </label>
              <div className="auth-field-wrap flex items-center gap-2">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="auth-input flex-1 pr-2"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="cursor-pointer p-1.5 text-[var(--ink)]/65 transition-colors hover:text-[var(--ink)]"
                >
                  {showPassword ? <EyeSlash size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="pt-3">
              <button
                type="submit"
                disabled={loading}
                className="btn-pill btn-pill--solid w-full cursor-pointer transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="flex-1 justify-between">
                  <span>
                    {mode === "login"
                      ? loading
                        ? "Memverifikasi..."
                        : "Masuk ke Akun"
                      : loading
                        ? "Mendaftarkan..."
                        : "Buat Akun & Masuk"}
                  </span>
                  {mode === "login" ? (
                    <LockKey size={14} weight="bold" />
                  ) : (
                    <UserPlus size={14} weight="bold" />
                  )}
                </span>
                <span className="shrink-0">
                  <ArrowRight size={13} weight="bold" />
                </span>
              </button>
            </div>
          </form>

          {/* Guest Booking shortcut */}
          <div className="mt-8 border-t border-[var(--line)] pt-5">
            <Link
              href="/book/paket-sambang-kampung"
              className="group inline-flex w-full items-center justify-between text-xs font-medium text-[var(--ink)]/80 transition-colors hover:text-[var(--accent)]"
            >
              <span>Atau lanjutkan Guest Booking tanpa membuat akun</span>
              <ArrowRight
                size={14}
                weight="bold"
                className="shrink-0 transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>
          </div>
        </div>

        {/* Bottom metadata bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-4 text-[0.6875rem] text-[var(--ink)]/65">
          <span>Jl. Cakalang RT 3 RW 2 · Polowijen, Malang</span>
        </div>
      </section>
    </main>
  );
}
