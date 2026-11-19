"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle,
  LockKey,
  ShieldCheck,
  UserPlus,
} from "@phosphor-icons/react";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        setError(data.error || "Autentikasi gagal.");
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
      setError("Gagal menghubungi server.");
      setLoading(false);
    }
  };

  const fillDemo = (demoRole: "ADMIN" | "VISITOR") => {
    setMode("login");
    if (demoRole === "ADMIN") {
      setEmail("admin@polowijen.id");
      setPassword("polowijen123");
    } else {
      setEmail("koordinator@kampus.ac.id");
      setPassword("mahasiswa123");
    }
  };

  return (
    <main className="min-h-[100dvh] bg-[var(--ground)] py-12">
      <div className="phi-container-narrow">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
        >
          <ArrowLeft size={15} weight="bold" />
          <span>Kembali ke Beranda</span>
        </Link>

        <div className="phi-grid-major-right">
          {/* Minor Golden Column (38.2%): Narrative & Hybrid Booking Explanation */}
          <div className="phi-card-pad flex flex-col justify-between rounded-[2px] border border-[var(--line)] bg-[var(--surface)]">
            <div>
              <span className="font-mono-tech mb-3 inline-block text-xs tracking-[0.16em] text-[var(--accent)] uppercase">
                AKSES HYBRID POLOWIJEN
              </span>
              <h1 className="font-display text-card-fluid mb-4 font-extrabold text-[var(--ink)]">
                Masuk Akun Koordinator atau Pesan Langsung Sebagai Guest.
              </h1>
              <p className="mb-6 text-sm leading-relaxed text-[var(--muted)]">
                Kampung Budaya Polowijen memudahkan koordinator sekolah, kampus,
                dan peneliti. Anda dapat membuat akun untuk menyimpan seluruh
                riwayat kunjungan, atau langsung memesan tanpa login menggunakan
                Kode Booking unik.
              </p>

              <ul className="space-y-3 border-t border-[var(--line)] pt-5 text-xs text-[var(--ink)]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle
                    size={17}
                    weight="fill"
                    className="mt-0.5 shrink-0 text-[var(--jade)]"
                  />
                  <span>
                    Klaim otomatis: pesanan Guest sebelumnya dengan email yang
                    sama otomatis tertaut saat Anda Sign Up.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle
                    size={17}
                    weight="fill"
                    className="mt-0.5 shrink-0 text-[var(--jade)]"
                  />
                  <span>
                    Autofill data koordinator &amp; akses cepat seluruh E-Ticket
                    di halaman Riwayat Pesanan.
                  </span>
                </li>
              </ul>
            </div>

            {/* Quick Fill Demo Accounts */}
            <div className="mt-8 rounded-[2px] border border-[var(--line)] bg-[var(--ground)] p-4">
              <p className="font-mono-tech mb-2.5 text-[11px] font-bold tracking-wider text-[var(--muted)] uppercase">
                Akun Uji Coba Cepat (Klik untuk Isi):
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo("ADMIN")}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--accent)] px-3 py-1.5 font-mono-tech text-[11px] font-semibold text-[var(--ink)] hover:bg-[var(--accent)] hover:text-white"
                >
                  <ShieldCheck size={14} weight="fill" />
                  <span>Admin Pengelola</span>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("VISITOR")}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] px-3 py-1.5 font-mono-tech text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
                >
                  <span>Koordinator Kampus</span>
                </button>
              </div>
            </div>
          </div>

          {/* Major Golden Column (61.8%): Form Container */}
          <div className="phi-card-pad rounded-[2px] border border-[var(--line)] bg-[var(--surface)]">
            <div className="mb-6 flex rounded-full border border-[var(--line)] bg-[var(--ground)] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`flex-1 cursor-pointer rounded-full py-2.5 text-xs font-bold transition-colors ${
                  mode === "login"
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                Masuk Akun
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
                className={`flex-1 cursor-pointer rounded-full py-2.5 text-xs font-bold transition-colors ${
                  mode === "signup"
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                Sign Up (Daftar)
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-[2px] border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-400"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="auth-name"
                    className="text-xs font-semibold text-[var(--ink)]"
                  >
                    Nama Lengkap Koordinator
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Dr. Ratna Sari / Raka Pratama"
                    className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-4 py-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="auth-email"
                  className="text-xs font-semibold text-[var(--ink)]"
                >
                  Alamat Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@instansi.ac.id"
                  className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-4 py-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              {mode === "signup" && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="auth-phone"
                    className="text-xs font-semibold text-[var(--ink)]"
                  >
                    Nomor WhatsApp Aktif
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="081234567890"
                    className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-4 py-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="auth-password"
                  className="text-xs font-semibold text-[var(--ink)]"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="rounded-[2px] border border-[var(--line)] bg-[var(--ground)] px-4 py-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3.5 text-sm font-semibold text-white transition-transform active:scale-98 disabled:opacity-50"
              >
                {mode === "login" ? (
                  <>
                    <LockKey size={18} weight="bold" />
                    <span>{loading ? "Memverifikasi..." : "Masuk ke Akun"}</span>
                  </>
                ) : (
                  <>
                    <UserPlus size={18} weight="bold" />
                    <span>{loading ? "Mendaftarkan..." : "Buat Akun & Masuk"}</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-[var(--line)] pt-5 text-center">
              <Link
                href="/book/paket-edukasi"
                className="font-mono-tech text-xs font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
              >
                Atau lanjutkan Guest Booking tanpa membuat akun &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
