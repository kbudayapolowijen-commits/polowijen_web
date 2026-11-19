import { sql } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { BookingFormClient } from "@/components/BookingFormClient";
import type { PackageItem } from "@/components/LandingShowcase";

export const dynamic = "force-dynamic";

export default async function BookPackagePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [user, packageRows, bookedRows] = await Promise.all([
    getSessionUser(),
    sql`
      SELECT id, slug, name, tagline, description, facilities, price_type, price, min_pax, max_pax, image_webp
      FROM packages
      WHERE is_active = TRUE
      ORDER BY id ASC
    `,
    sql`
      SELECT visit_date::text AS visit_date
      FROM bookings
      WHERE status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'CONFIRMED')
        AND visit_date >= CURRENT_DATE
    `,
  ]);

  const packages = packageRows as unknown as PackageItem[];
  const bookedDates = bookedRows.map((r) => String(r.visit_date));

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
