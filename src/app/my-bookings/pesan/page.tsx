import { redirect } from "next/navigation";
import { getSessionUser } from "@/infrastructure/auth/session";
import { listBlockedDates } from "@/infrastructure/db/repositories/blocked-dates";
import { listActiveBookedDates, listUserBookings } from "@/infrastructure/db/repositories/booking";
import { listActivePackages } from "@/infrastructure/db/repositories/package";
import { getSiteSettings } from "@/infrastructure/db/repositories/settings";
import { getUserProfileById } from "@/infrastructure/db/repositories/user";
import { BookingFormClient } from "@/components/BookingFormClient";
import { PortalFrame, PortalHeading } from "@/components/visitor/PortalFrame";

export const dynamic = "force-dynamic";

export default async function VisitorBookPage({
  searchParams,
}: {
  searchParams: Promise<{ paket?: string }>;
}) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    redirect("/auth");
  }

  const [{ paket }, profile, userBookings, packages, bookedDates, blockedDates, settings] =
    await Promise.all([
      searchParams,
      getUserProfileById(sessionUser.id),
      listUserBookings(sessionUser.id, sessionUser.email),
      listActivePackages(),
      listActiveBookedDates(),
      listBlockedDates(),
      getSiteSettings(),
    ]);

  const user = profile ?? sessionUser;
  const pendingCount = userBookings.filter(
    (b) => b.status === "PENDING_PAYMENT" || b.status === "WAITING_VERIFICATION"
  ).length;

  return (
    <PortalFrame user={user} active="RESERVE" pendingCount={pendingCount}>
      <PortalHeading
        kicker="Buat Reservasi"
        title="Jadwalkan Kunjungan Rombongan"
        desc="Pilih paket budaya, tanggal & jam operasional (mulai 10.00 WIB), metode pembayaran penuh 100%, lalu unggah bukti bayar."
      />
      <BookingFormClient
        packages={packages}
        initialSlug={paket}
        bookedDates={bookedDates}
        blockedDates={blockedDates}
        user={user}
        settings={settings}
        embedded={true}
      />
    </PortalFrame>
  );
}
