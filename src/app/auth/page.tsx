import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/infrastructure/auth/session";
import { AuthPortalClient } from "@/components/auth/AuthPortalClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Masuk & Daftar | Kampung Budaya Polowijen",
  description:
    "Portal autentikasi koordinator dan tamu Kampung Budaya Polowijen untuk mengelola reservasi kunjungan edukasi budaya dan E-Ticket.",
};

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const [user, resolvedSearchParams] = await Promise.all([
    getSessionUser(),
    searchParams,
  ]);

  if (user) {
    redirect(user.role === "ADMIN" ? "/admin" : "/my-bookings");
  }

  const initialMode = resolvedSearchParams?.mode === "signup" ? "signup" : "login";

  return <AuthPortalClient initialMode={initialMode} />;
}
