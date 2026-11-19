import { sql } from "@/db";
import { requireAdmin, getCounts } from "@/lib/admin-data";
import {
  AdminDashboardClient,
  type AdminPostRow,
} from "@/components/AdminDashboardClient";
import { AdminFrame } from "@/components/admin/AdminFrame";

export const dynamic = "force-dynamic";

export default async function AdminKontenPage() {
  const [user, counts, rows] = await Promise.all([
    requireAdmin(),
    getCounts(),
    sql`
      SELECT id, category, title, slug, content, event_date::text AS event_date, image_webp
      FROM posts
      ORDER BY created_at DESC, id DESC
      LIMIT 50
    `,
  ]);

  return (
    <AdminFrame user={user} active="KONTEN" counts={counts}>
      <AdminDashboardClient
        tab="POSTS"
        initialBookings={[]}
        initialPackages={[]}
        initialPosts={rows as unknown as AdminPostRow[]}
      />
    </AdminFrame>
  );
}
