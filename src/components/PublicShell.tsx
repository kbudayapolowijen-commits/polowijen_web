import type { ReactNode } from "react";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import type { SessionUser } from "@/core/user/types";

/** Shared chrome for public pages. Admin keeps its own light console. */
export function PublicShell({ user, children }: { user: SessionUser | null; children: ReactNode }) {
  return (
    <>
      <Navbar user={user} />
      {children}
      <SiteFooter />
    </>
  );
}
