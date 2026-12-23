import { DashboardShell, type DashboardActive } from "@/components/DashboardShell";
import { AdminHeading, AdminSection, AdminStat } from "@/components/admin/AdminFrame";
import type { SessionUser } from "@/core/user/types";

export {
  AdminHeading as PortalHeading,
  AdminSection as PortalSection,
  AdminStat as PortalStat,
};

export function PortalFrame({
  user,
  active,
  pendingCount,
  children,
}: {
  user: SessionUser;
  active: DashboardActive;
  pendingCount?: number;
  children: React.ReactNode;
}) {
  return (
    <DashboardShell
      user={user}
      variant="user"
      active={active}
      counts={pendingCount !== undefined ? { pending: pendingCount } : undefined}
    >
      <main
        id="main-content"
        className="min-h-[calc(100dvh-3.5rem)] px-5 pt-8 pb-28 lg:px-10 lg:pt-10 lg:pb-20"
      >
        <div className="mx-auto max-w-[1200px]">{children}</div>
      </main>
    </DashboardShell>
  );
}
