import { redirect } from "next/navigation";
import { sql } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import {
  AdminDashboardClient,
  type AdminBookingRow,
  type AdminPackageRow,
  type AdminPostRow,
} from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    redirect("/auth");
  }

  const [bookingRows, packageRows, postRows] = await Promise.all([
    sql`
      SELECT
        b.id,
        b.booking_code,
        b.visit_date::text AS visit_date,
        b.institution_name,
        b.coordinator_name,
        b.coordinator_email,
        b.whatsapp_number,
        b.pax_count,
        b.total_price,
        b.notes,
        b.payment_proof_webp,
        b.status,
        p.name AS package_name,
        p.price_type
      FROM bookings b
      JOIN packages p ON p.id = b.package_id
      ORDER BY b.visit_date DESC, b.id DESC
      LIMIT 100
    `,
    sql`
      SELECT id, slug, name, tagline, description, facilities, price_type, price, min_pax, max_pax, image_webp, is_active
      FROM packages
      ORDER BY id ASC
    `,
    sql`
      SELECT id, category, title, slug, content, event_date::text AS event_date, image_webp
      FROM posts
      ORDER BY created_at DESC, id DESC
      LIMIT 50
    `,
  ]);

  return (
    <main className="min-h-[100dvh] bg-[var(--ground)]">
      <Navbar user={user} />
      <AdminDashboardClient
        initialBookings={bookingRows as unknown as AdminBookingRow[]}
        initialPackages={packageRows as unknown as AdminPackageRow[]}
        initialPosts={postRows as unknown as AdminPostRow[]}
      />
    </main>
  );
}
