"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  CalendarBlank,
  House,
  MagnifyingGlass,
  Newspaper,
  Package,
  PlusCircle,
  SignOut,
  SlidersHorizontal,
  SquaresFour,
  Ticket,
  UserCircleGear,
  WhatsappLogo,
  X,
} from "@phosphor-icons/react";
import type { SessionUser } from "@/core/user/types";

export type DashboardVariant = "admin" | "user" | "guest";
export type DashboardActive =
  | "RINGKASAN"
  | "PAKET"
  | "VERIFIKASI"
  | "JADWAL"
  | "PENGATURAN"
  | "KONTEN"
  | "BOOKINGS"
  | "PACKAGES"
  | "POSTS"
  | "HISTORY"
  | "RESERVE"
  | "CLAIM"
  | "PROFILE"
  | "NEW"
  | "TICKET"
  | "TRACK";

type Counts = { bookings?: number; packages?: number; posts?: number; pending?: number };

type Item = {
  key: DashboardActive;
  label: string;
  short: string;
  icon: React.ReactNode;
  href?: string;
  badge?: number;
  onClick?: () => void;
};

const ADMIN_NAV: Item[] = [
  {
    key: "RINGKASAN",
    label: "Ringkasan",
    short: "Ringkasan",
    icon: <SquaresFour size={18} weight="bold" />,
    href: "/admin",
  },
  {
    key: "PAKET",
    label: "Kelola Paket Budaya",
    short: "Paket",
    icon: <Package size={18} weight="bold" />,
    href: "/admin/paket",
  },
  {
    key: "VERIFIKASI",
    label: "Verifikasi Bayar",
    short: "Verifikasi",
    icon: <CalendarCheck size={18} weight="bold" />,
    href: "/admin/verifikasi",
  },
  {
    key: "JADWAL",
    label: "Jadwal & Kuota",
    short: "Jadwal",
    icon: <CalendarBlank size={18} weight="bold" />,
    href: "/admin/jadwal",
  },
  {
    key: "KONTEN",
    label: "Konten Budaya",
    short: "Konten",
    icon: <Newspaper size={18} weight="bold" />,
    href: "/admin/konten",
  },
  {
    key: "PENGATURAN",
    label: "Pengaturan & Staf",
    short: "Setelan",
    icon: <SlidersHorizontal size={18} weight="bold" />,
    href: "/admin/pengaturan",
  },
];

const USER_NAV: Item[] = [
  {
    key: "HISTORY",
    label: "Ringkasan & Pesanan",
    short: "Pesanan",
    icon: <Ticket size={18} weight="bold" />,
    href: "/my-bookings",
  },
  {
    key: "RESERVE",
    label: "Buat Reservasi",
    short: "Pesan",
    icon: <PlusCircle size={18} weight="bold" />,
    href: "/my-bookings/pesan",
  },
  {
    key: "CLAIM",
    label: "Lacak & Klaim",
    short: "Lacak",
    icon: <MagnifyingGlass size={18} weight="bold" />,
    href: "/my-bookings/lacak",
  },
  {
    key: "PROFILE",
    label: "Profil & Akun",
    short: "Profil",
    icon: <UserCircleGear size={18} weight="bold" />,
    href: "/my-bookings/profil",
  },
];

function TrackForm({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const [code, setCode] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const clean = code.trim().toUpperCase();
        if (!clean) return;
        onDone?.();
        router.push(`/booking/${encodeURIComponent(clean)}`);
      }}
      className="flex flex-col gap-2"
    >
      <label htmlFor="dash-track" className="suptitle text-[var(--muted)]">
        Lacak Booking
      </label>
      <input
        id="dash-track"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="KBP-YYYYMMDD-XXX"
        aria-label="Kode booking"
        className="field font-mono-tech text-xs uppercase"
      />
      <button type="submit" className="btn-pill btn-pill--solid w-full justify-between">
        <span>Cek Status</span>
        <span>
          <MagnifyingGlass size={12} weight="bold" />
        </span>
      </button>
    </form>
  );
}

function ItemView({ item, active, mobile }: { item: Item; active: boolean; mobile: boolean }) {
  const cls = `flex w-full items-center gap-3 ${
    mobile
      ? `flex-col justify-center gap-1 px-1 py-2 text-[0.625rem] tracking-[0.04em] uppercase ${
          active ? "text-[var(--accent)]" : "text-[var(--muted)]"
        }`
      : `px-3 py-2.5 text-xs font-medium ${
          active
            ? "bg-[var(--accent)] text-white"
            : "text-[var(--ink)] hover:bg-[var(--ground)] hover:text-[var(--accent)]"
        }`
  }`;

  const body = (
    <>
      {item.icon}
      <span className={mobile ? "whitespace-nowrap" : "flex-1 text-left"}>
        {mobile ? item.short : item.label}
      </span>
      {!mobile && item.badge !== undefined && (
        <span className="font-mono-tech text-[0.625rem] opacity-70">{item.badge}</span>
      )}
    </>
  );

  if (item.href) {
    return (
      <Link href={item.href} className={cls} aria-current={active ? "page" : undefined}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" onClick={item.onClick} className={`${cls} cursor-pointer`}>
      {body}
    </button>
  );
}

function AdminSidebar({
  active,
  counts,
  user,
  onLogout,
}: {
  active: DashboardActive;
  counts?: Counts;
  user: SessionUser | null;
  onLogout: () => void;
}) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[var(--line)] bg-[var(--surface)] lg:flex">
      <div className="flex h-16 items-center gap-3 border-b border-[var(--line)] px-6">
        <span className="flex h-8 w-8 items-center justify-center rounded bg-[var(--accent)] text-[var(--accent-fg)]">
          <Ticket size={17} weight="fill" />
        </span>
        <span className="a-display text-sm uppercase tracking-wide text-[var(--ink)]">KBP Ops</span>
      </div>

      <nav aria-label="Navigasi admin" className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
        {ADMIN_NAV.map((item) => {
          const isActive = item.key === active;
          const badge =
            item.key === "VERIFIKASI"
              ? counts?.pending
              : item.key === "KONTEN"
                ? counts?.posts
                : undefined;
          return (
            <Link
              key={item.key}
              href={item.href!}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center justify-between rounded px-3 py-2.5 text-[0.8125rem] transition-colors ${
                isActive
                  ? "bg-[var(--accent)] font-semibold text-white"
                  : "text-[var(--on-surface)] hover:bg-[var(--surface-2)] hover:text-[var(--accent)]"
              }`}
            >
              <span className="flex items-center gap-3">
                {item.icon}
                {item.label}
              </span>
              {badge !== undefined && badge > 0 && (
                <span
                  className={`a-label rounded px-2 py-1 ${
                    isActive ? "bg-white/20 !text-white" : "bg-[var(--surface-3)]"
                  }`}
                >
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] px-5 py-4">
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[var(--surface-3)] text-[var(--accent)]">
            <span className="text-[0.6875rem] font-semibold">
              {user?.name.slice(0, 2).toUpperCase() || "KB"}
            </span>
          </span>
          <span className="block truncate text-xs font-medium text-[var(--ink)]">
            {user?.name || "Pengelola KBP"}
          </span>
        </span>
        <button
          type="button"
          onClick={onLogout}
          aria-label="Keluar akun"
          className="cursor-pointer rounded p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--accent)]"
        >
          <SignOut size={16} />
        </button>
      </div>
    </aside>
  );
}

function AdminTopbar({ user, onLogout }: { user: SessionUser | null; onLogout: () => void }) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--surface)] px-4 lg:px-8">
      <div className="flex items-center gap-2 lg:hidden">
        <span className="flex h-7 w-7 items-center justify-center rounded bg-[var(--accent)] text-[var(--accent-fg)]">
          <Ticket size={15} weight="fill" />
        </span>
        <span className="a-display text-xs uppercase text-[var(--ink)]">KBP Ops</span>
      </div>
      <span className="a-label hidden lg:inline">Panel Operasional KBP</span>

      <div className="flex items-center gap-3">
        <span className="hidden truncate text-xs font-medium text-[var(--on-surface)] sm:block">
          {user?.name || "Pengelola KBP"}
        </span>
        <button
          type="button"
          onClick={onLogout}
          className="cursor-pointer rounded p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--accent)] lg:hidden"
          aria-label="Keluar akun"
        >
          <SignOut size={16} />
        </button>
      </div>
    </header>
  );
}

export function DashboardShell({
  user,
  variant,
  active,
  counts,
  children,
}: {
  user: SessionUser | null;
  variant: DashboardVariant;
  active: DashboardActive;
  counts?: Counts;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [trackOpen, setTrackOpen] = useState(false);

  const logout = async () => {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    router.push("/auth");
    router.refresh();
  };

  if (variant === "admin") {
    const nav = ADMIN_NAV.map((item) => ({
      ...item,
      badge: item.key === "VERIFIKASI" ? counts?.pending : undefined,
    }));
    return (
      <div className="admin-scope min-h-dvh">
        <AdminSidebar active={active} counts={counts} user={user} onLogout={logout} />
        <div className="lg:pl-64">
          <AdminTopbar user={user} onLogout={logout} />
          {children}
        </div>
        <nav
          aria-label="Navigasi admin"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-md lg:hidden"
        >
          {nav.map((item) => (
            <ItemView key={item.key} item={item} active={item.key === active} mobile />
          ))}
        </nav>
      </div>
    );
  }

  if (variant === "user") {
    const userNav = USER_NAV.map((item) => ({
      ...item,
      badge: item.key === "HISTORY" ? counts?.pending : undefined,
    }));

    return (
      <div className="admin-scope min-h-dvh">
        {/* Sidebar desktop portal pengunjung */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[var(--line)] bg-[var(--surface)] lg:flex">
          <div className="flex h-16 items-center gap-3 border-b border-[var(--line)] px-6">
            <span className="flex h-8 w-8 items-center justify-center rounded bg-[var(--accent)] text-[var(--accent-fg)]">
              <Ticket size={17} weight="fill" />
            </span>
            <span className="a-display text-sm uppercase tracking-wide text-[var(--ink)]">
              Portal KBP
            </span>
          </div>

          <nav aria-label="Navigasi pengunjung" className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
            {userNav.map((item) => {
              const isActive = item.key === active;
              return (
                <Link
                  key={item.key}
                  href={item.href!}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center justify-between rounded px-3 py-2.5 text-[0.8125rem] transition-colors ${
                    isActive
                      ? "bg-[var(--accent)] font-semibold text-white"
                      : "text-[var(--on-surface)] hover:bg-[var(--surface-2)] hover:text-[var(--accent)]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`a-label rounded px-2 py-1 ${
                        isActive ? "bg-white/20 !text-white" : "bg-[var(--surface-3)]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            <div className="mt-6 border-t border-[var(--line)] pt-4">
              <Link
                href="/"
                className="flex items-center gap-3 rounded px-3 py-2 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
              >
                <House size={16} weight="bold" />
                Kembali ke Beranda Publik
              </Link>
            </div>
          </nav>

          <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] px-5 py-4">
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[var(--surface-3)] text-[var(--accent)]">
                <span className="text-[0.6875rem] font-semibold">
                  {user?.name?.slice(0, 2).toUpperCase() || "KO"}
                </span>
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-medium text-[var(--ink)]">
                  {user?.name || "Koordinator"}
                </span>
                {user?.default_institution && (
                  <span className="block truncate text-[0.65rem] text-[var(--muted)]">
                    {user.default_institution}
                  </span>
                )}
              </span>
            </span>
            <button
              type="button"
              onClick={logout}
              aria-label="Keluar akun"
              className="cursor-pointer rounded p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--accent)]"
            >
              <SignOut size={16} />
            </button>
          </div>
        </aside>

        <div className="lg:pl-64">
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--surface)] px-4 lg:px-8">
            <div className="flex items-center gap-2 lg:hidden">
              <span className="flex h-7 w-7 items-center justify-center rounded bg-[var(--accent)] text-[var(--accent-fg)]">
                <Ticket size={15} weight="fill" />
              </span>
              <span className="a-display text-xs uppercase text-[var(--ink)]">Portal KBP</span>
            </div>
            <span className="a-label hidden lg:inline">Portal Koordinator &amp; Tamu Polowijen</span>

            <div className="flex items-center gap-3">
              {user?.role === "ADMIN" && (
                <Link href="/admin" className="a-btn a-btn-ghost !py-1 text-xs">
                  Panel Admin &rarr;
                </Link>
              )}
              <Link
                href="/"
                className="text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)] lg:hidden"
              >
                Beranda
              </Link>
              <span className="hidden truncate text-xs font-medium text-[var(--on-surface)] sm:block">
                {user?.name || "Pengunjung"}
              </span>
              <button
                type="button"
                onClick={logout}
                className="cursor-pointer rounded p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--accent)] lg:hidden"
                aria-label="Keluar akun"
              >
                <SignOut size={16} />
              </button>
            </div>
          </header>

          {children}
        </div>

        <nav
          aria-label="Navigasi pengunjung"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-md lg:hidden"
        >
          {userNav.map((item) => (
            <ItemView key={item.key} item={item} active={item.key === active} mobile />
          ))}
        </nav>
      </div>
    );
  }

  const items: Item[] = [
    {
      key: "TRACK",
      label: "Lacak Booking",
      short: "Lacak",
      icon: <MagnifyingGlass size={17} weight="bold" />,
      onClick: () => setTrackOpen(true),
    },
    {
      key: "KONTEN",
      label: "Lihat Situs Publik",
      short: "Situs",
      icon: <House size={17} weight="bold" />,
      href: "/",
    },
    {
      key: "TICKET",
      label: "Bantuan WhatsApp",
      short: "Bantuan",
      icon: <WhatsappLogo size={17} weight="bold" />,
      href: "https://wa.me/628155181303",
    },
    {
      key: "KONTEN",
      label: "Masuk / Daftar",
      short: "Masuk",
      icon: <SignOut size={17} weight="bold" />,
      href: "/auth",
    },
  ];

  return (
    <div className="min-h-dvh bg-[var(--ground)]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[var(--line)] bg-[var(--surface)] lg:flex">
        <div className="px-6 py-7">
          <Link href="/" className="font-display block text-lg leading-none uppercase">
            Kampung Budaya
            <span className="mt-1 block tracking-[0.2em] text-[var(--accent)]">Polowijen</span>
          </Link>
          <p className="suptitle mt-5 text-[var(--muted)]">Akses Tamu</p>
        </div>

        <nav aria-label="Navigasi dashboard" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {items.map((item) => (
            <ItemView key={item.label} item={item} active={item.key === active} mobile={false} />
          ))}
        </nav>

        <div className="px-6 py-5">
          <TrackForm />
        </div>
        <div className="bamboo shrink-0" aria-hidden="true" />
      </aside>

      <div className="lg:pl-64">{children}</div>

      <nav
        aria-label="Navigasi dashboard"
        className={`fixed inset-x-0 bottom-0 z-40 grid border-t border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-md lg:hidden ${
          items.length === 5 ? "grid-cols-5" : "grid-cols-4"
        }`}
      >
        {items.map((item) => (
          <ItemView key={item.label} item={item} active={item.key === active} mobile />
        ))}
      </nav>

      {trackOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-[var(--forest)]/40 lg:hidden"
          onClick={() => setTrackOpen(false)}
        >
          <div
            className="w-full border-t border-[var(--line)] bg-[var(--surface)] p-6 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <p className="suptitle">Lacak Booking</p>
              <button
                type="button"
                onClick={() => setTrackOpen(false)}
                aria-label="Tutup lacak booking"
                className="cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <TrackForm onDone={() => setTrackOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
