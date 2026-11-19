import { sql } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import {
  LandingShowcase,
  type PackageItem,
  type PostItem,
} from "@/components/LandingShowcase";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const todayStr = new Date().toISOString().slice(0, 10);

  // Parallel server queries (vercel-react-best-practices: async-parallel & neon-postgres: explicit column selection)
  const [user, packageRows, postRows, bookedRows] = await Promise.all([
    getSessionUser(),
    sql`
      SELECT id, slug, name, tagline, description, facilities, price_type, price, min_pax, max_pax, image_webp
      FROM packages
      WHERE is_active = TRUE
      ORDER BY id ASC
    `,
    sql`
      SELECT id, category, title, slug, content, event_date::text AS event_date, image_webp, created_at::text AS created_at
      FROM posts
      WHERE is_published = TRUE
      ORDER BY created_at DESC, id DESC
      LIMIT 12
    `,
    sql`
      SELECT visit_date::text AS visit_date
      FROM bookings
      WHERE status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'CONFIRMED')
        AND visit_date >= CURRENT_DATE
    `,
  ]);

  const packages = packageRows as unknown as PackageItem[];
  const posts = postRows as unknown as PostItem[];
  const bookedDates = bookedRows.map((r) => String(r.visit_date));
  const todayBooked = bookedDates.includes(todayStr);

  return (
    <>
      <Navbar user={user} />
      <LandingShowcase
        packages={packages}
        posts={posts}
        todayBooked={todayBooked}
        upcomingBookedCount={bookedDates.length}
      />
    </>
  );
}
