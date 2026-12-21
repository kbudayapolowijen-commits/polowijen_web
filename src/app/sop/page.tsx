import type { Metadata } from "next";
import { getSessionUser } from "@/infrastructure/auth/session";
import { getSiteSettings } from "@/infrastructure/db/repositories/settings";
import { PublicShell } from "@/components/PublicShell";
import { SopClient } from "@/components/SopClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SOP Kunjungan, Tugas Belajar & Penelitian | Kampung Budaya Polowijen",
  description:
    "Standar Operasional Prosedur (SOP) resmi Kampung Budaya Polowijen untuk kategori Menyusun Tugas Belajar dan Dokumentasi serta Penelitian, Skripsi, Tesis, dan Lainnya.",
};

export default async function SopPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string }>;
}) {
  const [{ kategori }, user, settings] = await Promise.all([
    searchParams,
    getSessionUser(),
    getSiteSettings(),
  ]);

  const initialCategory =
    kategori === "tugas-belajar" || kategori === "penelitian" ? kategori : "all";

  return (
    <PublicShell user={user}>
      <main id="main-content">
        <SopClient initialCategory={initialCategory} settings={settings} />
      </main>
    </PublicShell>
  );
}
