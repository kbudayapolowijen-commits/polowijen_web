import { getSessionUser } from "@/infrastructure/auth/session";
import { listActiveBookedDates } from "@/infrastructure/db/repositories/booking";
import { listActivePackages } from "@/infrastructure/db/repositories/package";
import { EntryCurtain } from "@/components/EntryCurtain";
import { LandingShowcase } from "@/components/LandingShowcase";
import { PublicShell } from "@/components/PublicShell";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const todayStr = new Date().toISOString().slice(0, 10);

  const [user, packages, bookedDates] = await Promise.all([
    getSessionUser(),
    listActivePackages(),
    listActiveBookedDates(),
  ]);

  return (
    <>
      <EntryCurtain />
      <PublicShell user={user}>
        <LandingShowcase packages={packages} todayBooked={bookedDates.includes(todayStr)} />
      </PublicShell>
    </>
  );
}
