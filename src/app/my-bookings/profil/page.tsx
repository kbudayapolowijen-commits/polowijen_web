import { redirect } from "next/navigation";
import { getSessionUser } from "@/infrastructure/auth/session";
import { listUserBookings } from "@/infrastructure/db/repositories/booking";
import { getUserProfileById } from "@/infrastructure/db/repositories/user";
import { PortalFrame, PortalHeading } from "@/components/visitor/PortalFrame";
import { ProfileSettingsClient } from "@/components/visitor/ProfileSettingsClient";

export const dynamic = "force-dynamic";

export default async function ProfilPengunjungPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    redirect("/auth");
  }

  const [profile, userBookings] = await Promise.all([
    getUserProfileById(sessionUser.id),
    listUserBookings(sessionUser.id, sessionUser.email),
  ]);

  if (!profile) {
    redirect("/auth");
  }

  const pendingCount = userBookings.filter(
    (b) => b.status === "PENDING_PAYMENT" || b.status === "WAITING_VERIFICATION"
  ).length;

  return (
    <PortalFrame user={profile} active="PROFILE" pendingCount={pendingCount}>
      <PortalHeading
        kicker="Profil &amp; Akun"
        title="Pengaturan Koordinator &amp; Keamanan"
        desc="Atur instansi default untuk pengisian formulir cepat atau ganti kata sandi login Anda."
      />
      <ProfileSettingsClient initialProfile={profile} />
    </PortalFrame>
  );
}
