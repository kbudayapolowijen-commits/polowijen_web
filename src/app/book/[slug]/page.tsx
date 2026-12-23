import { getSessionUser } from "@/infrastructure/auth/session";
import { listBlockedDates } from "@/infrastructure/db/repositories/blocked-dates";
import { listActiveBookedDates } from "@/infrastructure/db/repositories/booking";
import { listActivePackages } from "@/infrastructure/db/repositories/package";
import { getSiteSettings } from "@/infrastructure/db/repositories/settings";
import { getUserProfileById } from "@/infrastructure/db/repositories/user";
import { Navbar } from "@/components/Navbar";
import { BookingFormClient } from "@/components/BookingFormClient";

export const dynamic = "force-dynamic";

export default async function BookPackagePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [sessionUser, packages, bookedDates, blockedDates, settings] = await Promise.all([
    getSessionUser(),
    listActivePackages(),
    listActiveBookedDates(),
    listBlockedDates(),
    getSiteSettings(),
  ]);

  const freshProfile = sessionUser ? await getUserProfileById(sessionUser.id) : null;
  const user = freshProfile ?? sessionUser;

  return (
    <main className="min-h-[100dvh] bg-[var(--ground)]">
      <Navbar user={user} />
      <BookingFormClient
        packages={packages}
        initialSlug={slug}
        bookedDates={bookedDates}
        blockedDates={blockedDates}
        user={user}
        settings={settings}
      />
    </main>
  );
}
