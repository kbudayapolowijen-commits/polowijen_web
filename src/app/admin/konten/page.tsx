import { requireAdmin } from "@/application/auth/require-admin";
import { getCounts } from "@/infrastructure/db/repositories/booking";
import { listPosts } from "@/infrastructure/db/repositories/post";
import {
  AdminDashboardClient,
  type AdminPostRow,
} from "@/components/AdminDashboardClient";
import { AdminFrame, AdminHeading } from "@/components/admin/AdminFrame";

export const dynamic = "force-dynamic";

export default async function AdminKontenPage() {
  const [user, counts, rows] = await Promise.all([
    requireAdmin(),
    getCounts(),
    listPosts(),
  ]);

  return (
    <AdminFrame user={user} active="KONTEN" counts={counts}>
      <AdminHeading
        kicker="Konten"
        title="Berita, Event & Galeri"
        desc="Kelola publikasi yang tampil di situs publik."
      />
      <AdminDashboardClient
        tab="POSTS"
        initialBookings={[]}
        initialPackages={[]}
        initialPosts={rows as unknown as AdminPostRow[]}
      />
    </AdminFrame>
  );
}
