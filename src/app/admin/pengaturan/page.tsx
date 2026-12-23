import { requireAdmin } from "@/application/auth/require-admin";
import { getCounts } from "@/infrastructure/db/repositories/booking";
import { getSiteSettings } from "@/infrastructure/db/repositories/settings";
import { listStaff } from "@/infrastructure/db/repositories/user";
import { AdminFrame, AdminHeading } from "@/components/admin/AdminFrame";
import { SettingsAndStaffClient } from "@/components/admin/SettingsAndStaffClient";

export const dynamic = "force-dynamic";

export default async function AdminPengaturanPage() {
  const [user, counts, settings, users] = await Promise.all([
    requireAdmin(),
    getCounts(),
    getSiteSettings(),
    listStaff(),
  ]);

  return (
    <AdminFrame user={user} active="PENGATURAN" counts={counts}>
      <AdminHeading
        kicker="Pengaturan &amp; Staf"
        title="Konfigurasi Sanggar &amp; Manajemen Akses"
        desc="Atur rekening pembayaran, kontak WhatsApp resmi, jam layanan, serta kelola akun admin & koordinator."
      />
      <SettingsAndStaffClient
        initialSettings={settings}
        initialUsers={users}
        currentUserId={user.id}
      />
    </AdminFrame>
  );
}
