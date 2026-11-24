import { getSessionUser } from "@/infrastructure/auth/session";
import { listActiveBookedDates } from "@/infrastructure/db/repositories/booking";
import { listActivePackages } from "@/infrastructure/db/repositories/package";
import { Navbar } from "@/components/Navbar";
import { BookingFormClient } from "@/components/BookingFormClient";

export const dynamic = "force-dynamic";

export default async function BookPackagePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [user, packages, bookedDates] = await Promise.all([
    getSessionUser(),
    listActivePackages(),
    listActiveBookedDates(),
  ]);

  return (
    <main className="min-h-[100dvh] bg-[var(--ground)]">
      <Navbar user={user} />
      <BookingFormClient
        packages={packages}
        initialSlug={slug}
        bookedDates={bookedDates}
        user={user}
      />
    </main>
  );
}
