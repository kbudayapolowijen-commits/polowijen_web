import Link from "next/link";
import { DashboardShell, type DashboardActive } from "@/components/DashboardShell";
import type { SessionUser } from "@/lib/auth";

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
      <main id="main-content" className="min-h-[calc(100dvh-4rem)] px-4 pt-6 pb-28 lg:px-6 lg:pt-8 lg:pb-14">
        <div className="mx-auto max-w-[1500px]">{children}</div>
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
    <div className="mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
      <div className="min-w-0">
        {back && (
          <Link
            href={back.href}
            className="a-label mb-3 inline-block !text-[var(--accent)] hover:underline"
          >
            &larr; {back.label}
          </Link>
        )}
        <span className="a-kicker">{kicker}</span>
        <h1 className="a-display mt-3 text-2xl text-[var(--ink)] sm:text-3xl lg:text-[2.6rem]">
          {title}
        </h1>
        {desc && <p className="mt-2 max-w-3xl text-xs leading-relaxed text-[var(--muted)]">{desc}</p>}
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3.5 sm:px-5">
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
  icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  suffix?: string;
  note?: string;
  icon: React.ReactNode;
  tone?: "default" | "accent" | "jade" | "info";
}) {
  const toneCls =
    tone === "accent"
      ? "text-[var(--accent-soft)]"
      : tone === "jade"
        ? "text-[var(--secondary)]"
        : tone === "info"
          ? "text-[var(--tertiary)]"
          : "text-[var(--ink)]";
  return (
    <div className="a-card flex items-start justify-between gap-3 p-4 sm:p-5">
      <div className="min-w-0">
        <span className="a-label">{label}</span>
        <p className={`a-display mt-3 text-3xl leading-none break-words sm:text-4xl ${toneCls}`}>
          {value}
          {suffix && <span className="ml-1 text-sm text-[var(--muted)]">{suffix}</span>}
        </p>
        {note && <p className="mt-2 text-[0.7rem] text-[var(--muted)]">{note}</p>}
      </div>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[var(--line)] bg-[var(--surface-2)] text-[var(--muted)]">
        {icon}
      </span>
    </div>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-5 py-12 text-center text-xs text-[var(--muted)]">{children}</div>
  );
}
