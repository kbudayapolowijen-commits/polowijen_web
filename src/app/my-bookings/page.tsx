import { redirect } from "next/navigation";
import { getSessionUser } from "@/infrastructure/auth/session";
import { listUserBookings } from "@/infrastructure/db/repositories/booking";
import { DashboardShell } from "@/components/DashboardShell";
import { BookingsClient } from "./BookingsClient";

export const dynamic = "force-dynamic";

export default async function MyBookingsPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/auth");
  }

  const bookings = await listUserBookings(user.id, user.email);

  return (
    <DashboardShell user={user} variant="user" active="HISTORY">
      <main id="main-content" className="min-h-dvh bg-[var(--ground)]">
        <BookingsClient bookings={bookings} user={{ name: user.name, email: user.email }} />
      </main>
    </DashboardShell>
  );
}
