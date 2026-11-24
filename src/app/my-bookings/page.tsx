import { redirect } from "next/navigation";
import { sql } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { DashboardShell } from "@/components/DashboardShell";
import { BookingsClient } from "./BookingsClient";

export const dynamic = "force-dynamic";

export default async function MyBookingsPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/auth");
  }

  const rows = await sql`
    SELECT
      b.id,
      b.booking_code,
      b.visit_date::text AS visit_date,
      b.institution_name,
      b.pax_count,
      b.total_price,
      b.status,
      b.created_at::text AS created_at,
      p.name AS package_name,
      p.price_type
    FROM bookings b
    JOIN packages p ON p.id = b.package_id
    WHERE b.user_id = ${user.id} OR LOWER(b.coordinator_email) = ${user.email.toLowerCase()}
    ORDER BY b.visit_date DESC, b.id DESC
    LIMIT 50
  `;

  const bookings: Array<{
    id: number;
    booking_code: string;
    visit_date: string;
    institution_name: string;
    pax_count: number;
    total_price: number;
    status: string;
    package_name: string;
  }> = rows.map((r) => ({
    id: Number(r.id),
    booking_code: String(r.booking_code),
    visit_date: String(r.visit_date),
    institution_name: String(r.institution_name),
    pax_count: Number(r.pax_count),
    total_price: Number(r.total_price),
    status: String(r.status),
    package_name: String(r.package_name),
  }));

  return (
    <DashboardShell user={user} variant="user" active="HISTORY">
      <main id="main-content" className="min-h-dvh bg-[var(--ground)]">
        <BookingsClient bookings={bookings} user={{ name: user.name, email: user.email }} />
      </main>
    </DashboardShell>
  );
}
