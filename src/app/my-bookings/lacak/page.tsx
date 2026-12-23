import { redirect } from "next/navigation";
import { getSessionUser } from "@/infrastructure/auth/session";
import { listUserBookings } from "@/infrastructure/db/repositories/booking";
import { getSiteSettings } from "@/infrastructure/db/repositories/settings";
import { getUserProfileById } from "@/infrastructure/db/repositories/user";
import { PortalFrame, PortalHeading } from "@/components/visitor/PortalFrame";
import { ClaimBookingClient } from "@/components/visitor/ClaimBookingClient";

export const dynamic = "force-dynamic";

export default async function LacakBookingPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    redirect("/auth");
  }

  const [profile, userBookings, settings] = await Promise.all([
    getUserProfileById(sessionUser.id),
    listUserBookings(sessionUser.id, sessionUser.email),
    getSiteSettings(),
  ]);

  const user = profile ?? sessionUser;
  const pendingCount = userBookings.filter(
    (b) => b.status === "PENDING_PAYMENT" || b.status === "WAITING_VERIFICATION"
  ).length;

  return (
    <PortalFrame user={user} active="CLAIM" pendingCount={pendingCount}>
      <PortalHeading
        kicker="Lacak &amp; Klaim"
        title="Lacak Status &amp; Klaim Kode Tamu"
        desc="Periksa status reservasi menggunakan kode KBP atau tautkan pemesanan tamu ke riwayat akun Anda."
      />
      <ClaimBookingClient settings={settings} />
    </PortalFrame>
  );
}
