"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  CalendarBlank,
  CaretRight,
  House,
  MagnifyingGlass,
  Newspaper,
  Notification,
  Package,
  PlusCircle,
  SignOut,
  SlidersHorizontal,
  SquaresFour,
  Ticket,
  WhatsappLogo,
  X,
} from "@phosphor-icons/react";
import type { SessionUser } from "@/lib/auth";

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
    key: "PENGATURAN",
    label: "Pengaturan",
    short: "Setelan",
    icon: <SlidersHorizontal size={18} weight="bold" />,
    href: "/admin/pengaturan",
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
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-[var(--line)] bg-[var(--surface)] lg:flex">
      <div className="flex h-16 items-center justify-between border-b border-[var(--line)] bg-[var(--forest)] px-5">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)]">
            <Ticket size={18} weight="fill" className="text-[var(--ink)]" />
          </span>
          <span className="flex flex-col">
            <span className="a-display text-sm uppercase leading-none text-[var(--ink)]">KBP Ops</span>
            <span className="a-label mt-1 !text-[9px]">Polowijen Admin</span>
          </span>
        </div>
        <span className="a-label rounded bg-[var(--surface-2)] px-2 py-1 !text-[10px] !text-[var(--accent)]">
          v2.4
        </span>
      </div>

      <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--surface-alt)] px-5 py-3">
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--jade)]" />
          <span className="a-label !tracking-wider !text-[var(--on-surface)]">Sistem Aktif</span>
        </span>
        <span className="a-label !tracking-widest">PAHAT/TIRTA</span>
      </div>

      <nav aria-label="Navigasi admin" className="flex-1 space-y-1 overflow-y-auto px-4 py-5">
        {ADMIN_NAV.map((item) => {
          const isActive = item.key === active;
          const badge = item.key === "VERIFIKASI" ? counts?.pending : undefined;
          return (
            <Link
              key={item.key}
              href={item.href!}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center justify-between rounded-lg px-3.5 py-3 text-[0.8125rem] transition-colors ${
                isActive
                  ? "bg-[var(--accent)] font-semibold text-[var(--ink)]"
                  : "text-[var(--muted)] hover:bg-[var(--surface-3)] hover:text-[var(--on-surface)]"
              }`}
            >
              <span className="flex items-center gap-3">
                {item.icon}
                {item.label}
              </span>
              {badge !== undefined && badge > 0 && (
                <span
                  className={`a-label rounded-full px-2 py-1 !text-[10px] ${
                    isActive ? "bg-black/20 !text-[var(--ink)]" : "bg-[var(--jade-deep)] !text-[var(--secondary)]"
                  }`}
                >
                  {badge} Baru
                </span>
              )}
            </Link>
          );
        })}
        <div className="border-t border-[var(--line)] pt-3">
          <Link
            href="/admin/konten"
            aria-current={active === "KONTEN" ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3.5 py-3 text-[0.8125rem] transition-colors ${
              active === "KONTEN"
                ? "bg-[var(--accent)] font-semibold text-[var(--ink)]"
                : "text-[var(--muted)] hover:bg-[var(--surface-3)] hover:text-[var(--on-surface)]"
            }`}
          >
            <Newspaper size={18} weight="bold" />
            Konten Budaya
          </Link>
        </div>
      </nav>

      <div className="border-t border-[var(--line)] bg-[var(--forest)] p-4">
        <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-2)] p-3">
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent)]">
              <span className="a-display text-xs !text-[var(--ink)]">
                {user?.name.slice(0, 2).toUpperCase() || "KB"}
              </span>
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold text-[var(--ink)]">
                {user?.name || "Pengelola KBP"}
              </span>
              <span className="a-label mt-1 block truncate !text-[10px]">Pengelola KBP</span>
            </span>
          </span>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Keluar akun"
            className="cursor-pointer rounded p-1 text-[var(--muted)] hover:text-[var(--accent)]"
          >
            <SignOut size={17} weight="bold" />
          </button>
        </div>
      </div>
    </aside>
  );
}

function AdminTopbar({ user, onLogout }: { user: SessionUser | null; onLogout: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--surface)]/90 px-4 backdrop-blur-md lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex items-center gap-2 lg:hidden">
          <span className="flex h-7 w-7 items-center justify-center rounded bg-[var(--accent)]">
            <Ticket size={15} weight="fill" className="text-[var(--ink)]" />
          </span>
          <span className="a-display text-xs uppercase">KBP Ops</span>
        </span>
        <span className="hidden items-center gap-2 text-[0.7rem] text-[var(--muted)] lg:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--jade)]" />
          Sumur Windu, Polowijen
          <CaretRight size={10} />
          Pusat Konservasi Topeng Malangan
        </span>
      </div>

      <div className="flex items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) router.push(`/admin/verifikasi?q=${encodeURIComponent(query.trim())}`);
          }}
          className="relative hidden sm:block"
        >
          <MagnifyingGlass
            size={14}
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--muted)]"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode booking..."
            aria-label="Cari kode booking"
            className="a-field w-52 !py-1.5 !pl-8 text-xs"
          />
        </form>
        <Link
          href="/admin/verifikasi"
          aria-label="Notifikasi verifikasi"
          className="relative flex h-8 w-8 items-center justify-center rounded border border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--on-surface)]"
        >
          <Notification size={15} />
          <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
        </Link>
        <span className="hidden items-center gap-2 border-l border-[var(--line)] pl-3 md:flex">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)]">
            <span className="a-display text-[10px] !text-[var(--ink)]">
              {user?.name.slice(0, 2).toUpperCase() || "KB"}
            </span>
          </span>
          <span className="hidden flex-col xl:flex">
            <span className="max-w-32 truncate text-[0.7rem] font-semibold text-[var(--on-surface)]">
              {user?.name}
            </span>
            <span className="a-label !text-[9px]">Pengelola KBP</span>
          </span>
        </span>
        <button
          type="button"
          onClick={onLogout}
          className="cursor-pointer text-[var(--muted)] md:hidden"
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
        <div className="lg:pl-72">
          <AdminTopbar user={user} onLogout={logout} />
          {children}
        </div>
        <nav
          aria-label="Navigasi admin"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-md lg:hidden"
        >
          {nav.map((item) => (
            <ItemView key={item.key} item={item} active={item.key === active} mobile />
          ))}
        </nav>
      </div>
    );
  }

  const logoutItem: Item = {
    key: "KONTEN",
    label: "Keluar Akun",
    short: "Keluar",
    icon: <SignOut size={17} weight="bold" />,
    onClick: logout,
  };
  const siteItem: Item = {
    key: "KONTEN",
    label: "Lihat Situs Publik",
    short: "Situs",
    icon: <House size={17} weight="bold" />,
    href: "/",
  };

  const items: Item[] =
    variant === "user"
      ? [
          {
            key: "HISTORY",
            label: "Riwayat Kunjungan",
            short: "Riwayat",
            icon: <Ticket size={17} weight="bold" />,
            href: "/my-bookings",
          },
          {
            key: "NEW",
            label: "Buat Reservasi Baru",
            short: "Reservasi",
            icon: <PlusCircle size={17} weight="bold" />,
            href: "/book/paket-edukasi",
          },
          siteItem,
          logoutItem,
        ]
      : [
          {
            key: "TRACK",
            label: "Lacak Booking",
            short: "Lacak",
            icon: <MagnifyingGlass size={17} weight="bold" />,
            onClick: () => setTrackOpen(true),
          },
          siteItem,
          {
            key: "TICKET",
            label: "Bantuan WhatsApp",
            short: "Bantuan",
            icon: <WhatsappLogo size={17} weight="bold" />,
            href: "https://wa.me/6281234567890",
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
          <p className="suptitle mt-5 text-[var(--muted)]">
            {variant === "user" ? "Area Pengunjung" : "Akses Tamu"}
          </p>
          {user && (
            <div className="mt-2 min-w-0">
              <p className="truncate text-xs font-medium text-[var(--ink)]">{user.name}</p>
              <p className="font-mono-tech truncate text-[0.625rem] text-[var(--muted)]">
                {user.email}
              </p>
            </div>
          )}
        </div>

        <nav aria-label="Navigasi dashboard" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {items
            .filter((item) => item.key !== "KONTEN" || item.label !== "Keluar Akun")
            .map((item) => (
              <ItemView key={item.label} item={item} active={item.key === active} mobile={false} />
            ))}
        </nav>

        <div className="px-6 py-5">
          {variant === "guest" ? (
            <TrackForm />
          ) : (
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-3 border-t border-[var(--line)] pt-4 text-xs font-medium text-[var(--muted)] hover:text-[var(--accent)]"
            >
              <SignOut size={16} weight="bold" />
              Keluar Akun
            </button>
          )}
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
