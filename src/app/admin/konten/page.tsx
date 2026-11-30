import { requireAdmin } from "@/application/auth/require-admin";
import { getCounts } from "@/infrastructure/db/repositories/booking";
import { listPosts } from "@/infrastructure/db/repositories/post";
import { AdminFrame, AdminHeading } from "@/components/admin/AdminFrame";
import { ContentManager } from "@/components/admin/ContentManager";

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
        title="Berita, Agenda &amp; Galeri Budaya"
        desc="Kelola publikasi yang tampil di beranda, halaman Cerita, dan Galeri Arsip."
      />
      <ContentManager initialPosts={rows} />
    </AdminFrame>
  );
}
