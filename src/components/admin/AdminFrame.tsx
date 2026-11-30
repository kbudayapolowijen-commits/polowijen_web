import Link from "next/link";
import { DashboardShell, type DashboardActive } from "@/components/DashboardShell";
import type { SessionUser } from "@/core/user/types";

export function AdminFrame({
  user,
  active,
  counts,
  children,
}: {
  user: SessionUser;
  active: DashboardActive;
  counts: { bookings: number; pending: number; packages: number; posts: number };
  children: React.ReactNode;
}) {
  return (
    <DashboardShell user={user} variant="admin" active={active} counts={counts}>
      <main id="main-content" className="min-h-[calc(100dvh-3.5rem)] px-5 pt-8 pb-28 lg:px-10 lg:pt-10 lg:pb-20">
        <div className="mx-auto max-w-[1200px]">{children}</div>
      </main>
    </DashboardShell>
  );
}

export function AdminHeading({
  kicker,
  title,
  desc,
  actions,
  back,
}: {
  kicker: string;
  title: string;
  desc?: string;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-9 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
      <div className="min-w-0">
        {back && (
          <div className="mb-3">
            <Link
              href={back.href}
              className="a-label inline-block !text-[var(--accent)] hover:underline"
            >
              &larr; {back.label}
            </Link>
          </div>
        )}
        <span className="a-kicker block">{kicker}</span>
        <h1 className="a-display mt-2 text-2xl text-[var(--ink)] sm:text-3xl lg:text-[2rem]">
          {title}
        </h1>
        {desc && <p className="mt-2 max-w-2xl text-[0.8125rem] leading-relaxed text-[var(--muted)]">{desc}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AdminSection({
  title,
  note,
  action,
  children,
  className = "",
}: {
  title: string;
  note?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`a-card overflow-hidden ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4 sm:px-6">
        <div>
          <h2 className="a-display text-sm text-[var(--ink)] sm:text-base">{title}</h2>
          {note && <p className="mt-1 text-[0.7rem] text-[var(--muted)]">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function AdminStat({
  label,
  value,
  suffix,
  note,
  tone = "default",
}: {
  label: string;
  value: string | number;
  suffix?: string;
  note?: string;
  // ponytail: icon prop kept so existing pages compile; remove once all call sites drop it.
  icon?: React.ReactNode;
  tone?: "default" | "accent" | "jade" | "info";
}) {
  const toneCls =
    tone === "accent" || tone === "jade"
      ? "text-[var(--accent)]"
      : tone === "info"
        ? "text-[var(--on-surface)]"
        : "text-[var(--ink)]";
  return (
    <div className="a-card p-5 sm:p-6">
      <span className="a-label">{label}</span>
      <p className={`a-display mt-3 text-3xl leading-none break-words ${toneCls}`}>
        {value}
        {suffix && <span className="ml-1 text-sm font-normal text-[var(--muted)]">{suffix}</span>}
      </p>
      {note && <p className="mt-2.5 text-xs text-[var(--muted)]">{note}</p>}
    </div>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-5 py-12 text-center text-xs text-[var(--muted)]">{children}</div>
  );
}
