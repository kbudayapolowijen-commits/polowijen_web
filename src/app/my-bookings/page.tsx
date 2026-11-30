import { redirect } from "next/navigation";
import { getSessionUser } from "@/infrastructure/auth/session";
import { listUserBookings } from "@/infrastructure/db/repositories/booking";
import { getSiteSettings } from "@/infrastructure/db/repositories/settings";
import { getUserProfileById } from "@/infrastructure/db/repositories/user";
import { PortalFrame } from "@/components/visitor/PortalFrame";
import { BookingsClient } from "./BookingsClient";

export const dynamic = "force-dynamic";

export default async function MyBookingsPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    redirect("/auth");
  }

  const [profile, bookings, settings] = await Promise.all([
    getUserProfileById(sessionUser.id),
    listUserBookings(sessionUser.id, sessionUser.email),
    getSiteSettings(),
  ]);

  const user = profile ?? sessionUser;
  const pendingCount = bookings.filter(
    (b) => b.status === "PENDING_PAYMENT" || b.status === "WAITING_VERIFICATION"
  ).length;

  return (
    <PortalFrame user={user} active="HISTORY" pendingCount={pendingCount}>
      <BookingsClient bookings={bookings} user={user} settings={settings} />
    </PortalFrame>
  );
}
