import { redirect } from "next/navigation";
import { getSessionUser } from "@/infrastructure/auth/session";
import type { SessionUser } from "@/core/user/types";

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") redirect("/auth");
  return user;
}
