"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CloudArrowUp, Key, QrCode, ArrowCounterClockwise, UserGear, UserPlus } from "@phosphor-icons/react";

const OFFICIAL_QRIS_PATH = "/images/qris-polowijen.webp";
const OFFICIAL_QRIS_NAME = "KAMPUNG BUDAYA POLOWIJEN, BLIMBING";
const OFFICIAL_QRIS_NMID = "ID1025424403893";
import type { SiteSettings } from "@/core/booking/types";
import type { AdminUserRow } from "@/infrastructure/db/repositories/user";
import { AdminSection } from "@/components/admin/AdminFrame";
import { compressImageToWebp } from "@/shared/image-compress";

export function SettingsAndStaffClient({
  initialSettings,
  initialUsers,
  currentUserId,
}: {
  initialSettings: SiteSettings;
  initialUsers: AdminUserRow[];
  currentUserId: number;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [busy, setBusy] = useState(false);
  const [compressingQris, setCompressingQris] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Staff creation form
  const [userFilter, setUserFilter] = useState<"ADMIN" | "ALL">("ADMIN");
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"ADMIN" | "VISITOR">("ADMIN");

  // Inline password reset
  const [resetUserId, setResetUserId] = useState<number | null>(null);
  const [resetPassword, setResetPassword] = useState("");

  const postAction = async (payload: Record<string, unknown>, okMessage: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(`Error: ${data.error || "Gagal menyimpan perubahan."}`);
        return false;
      }
      setFeedback(okMessage);
      router.refresh();
      return true;
    } catch {
      setFeedback("Error: Gagal menghubungi server admin.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await postAction(
      { action: "save_settings", ...settings },
      "Konfigurasi rekening, QRIS, WhatsApp, dan layanan sanggar berhasil diperbarui."
    );
  };

  const handleQrisUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressingQris(true);
    setFeedback(null);
    try {
      const webp = await compressImageToWebp(file, 960, 75 * 1024);
      setSettings((s) => ({ ...s, qris_image_webp: webp }));
      setFeedback("Gambar QRIS siap disimpan. Klik 'Simpan Pengaturan Resmi' untuk menerapkan.");
    } catch (err) {
      setFeedback(
        `Error: ${err instanceof Error ? err.message : "Gagal memproses gambar QRIS."}`
      );
    } finally {
      setCompressingQris(false);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await postAction(
      {
        action: "create_staff",
        name: newName,
        email: newEmail,
        phone: newPhone,
        password: newPassword,
        role: newRole,
      },
      `Akun ${newName} berhasil ditambahkan sebagai ${newRole}.`
    );
    if (ok) {
      setNewName("");
      setNewEmail("");
      setNewPhone("");
      setNewPassword("");
    }
  };

  const adminUsers = initialUsers.filter((u) => u.role === "ADMIN");
  const visibleUsers = userFilter === "ADMIN" ? adminUsers : initialUsers;

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`a-card px-4 py-3 text-xs font-medium ${
            feedback.startsWith("Error:")
              ? "border-[#9f2d20]/40 bg-[#fdf2f0] text-[#7f1d1d]"
              : "border-[var(--jade)]/40 bg-[#e7eee0] text-[#40592f]"
          }`}
        >
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Live Configurable Sanggar Settings */}
        <div className="space-y-4 lg:col-span-6">
          <AdminSection
            title="Konfigurasi Pembayaran &amp; Kontak Resmi"
            note="Langsung diterapkan ke E-Ticket pengunjung, detail paket, & halaman verifikasi"
          >
            <form onSubmit={handleSaveSettings} className="space-y-4 p-4 sm:p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="a-label">Nama Bank</span>
                  <input
                    required
                    value={settings.bank_name}
                    onChange={(e) => setSettings((s) => ({ ...s, bank_name: e.target.value }))}
                    className="a-field mt-1.5"
                  />
                </label>

                <label className="block">
                  <span className="a-label">Nomor Rekening</span>
                  <input
                    required
                    value={settings.bank_account}
                    onChange={(e) => setSettings((s) => ({ ...s, bank_account: e.target.value }))}
                    className="a-field mt-1.5 font-mono"
                  />
                </label>
              </div>

              <label className="block">
                <span className="a-label">Atas Nama Rekening</span>
                <input
                  required
                  value={settings.bank_holder}
                  onChange={(e) => setSettings((s) => ({ ...s, bank_holder: e.target.value }))}
                  className="a-field mt-1.5"
                />
              </label>

              {/* Official Static QRIS for Full Payment */}
              <div className="rounded border border-[var(--line)] bg-[var(--surface-2)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <QrCode size={16} className="text-[var(--jade)]" />
                    <span className="a-label">QRIS Resmi Sanggar</span>
                  </div>
                  {settings.qris_image_webp && settings.qris_image_webp !== OFFICIAL_QRIS_PATH && (
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((s) => ({ ...s, qris_image_webp: OFFICIAL_QRIS_PATH,
                          qris_merchant_name: OFFICIAL_QRIS_NAME, qris_nmid: OFFICIAL_QRIS_NMID }))
                      }
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                    >
                      <ArrowCounterClockwise size={12} /> Reset ke QRIS Bawaan
                    </button>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-[var(--muted)]">
                  Nama merchant dan NMID di bawah dipakai sebagai acuan pemeriksaan bukti QRIS.
                </p>

                <div className="mt-3 flex justify-center rounded border border-[var(--line)] bg-white p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={settings.qris_image_webp || OFFICIAL_QRIS_PATH}
                    alt="Preview QRIS Kampung Budaya Polowijen"
                    className="max-h-56 w-auto object-contain"
                  />
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="a-label">Nama Merchant QRIS</span>
                    <input required value={settings.qris_merchant_name}
                      onChange={(e) => setSettings((s) => ({ ...s, qris_merchant_name: e.target.value }))}
                      className="a-field mt-1.5" />
                  </label>
                  <label className="block">
                    <span className="a-label">NMID Merchant</span>
                    <input required value={settings.qris_nmid}
                      onChange={(e) => setSettings((s) => ({ ...s, qris_nmid: e.target.value.toUpperCase() }))}
                      className="a-field mt-1.5 font-mono" />
                  </label>
                </div>

                <label className="a-btn a-btn-ghost mt-3 w-full cursor-pointer text-xs">
                  <CloudArrowUp size={15} weight="bold" />
                  <span>
                    {compressingQris
                      ? "Mengompresi QRIS..."
                      : "Ganti dengan Gambar QRIS Lain"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleQrisUpload}
                    disabled={compressingQris || busy}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid gap-4 border-t border-[var(--line)] pt-4 sm:grid-cols-2">
                <label className="block">
                  <span className="a-label">Nomor WhatsApp (Format 628xxx)</span>
                  <input
                    required
                    value={settings.whatsapp_number}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, whatsapp_number: e.target.value }))
                    }
                    className="a-field mt-1.5 font-mono"
                  />
                </label>

                <label className="block">
                  <span className="a-label">Label Kontak Tampil</span>
                  <input
                    required
                    value={settings.whatsapp_label}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, whatsapp_label: e.target.value }))
                    }
                    className="a-field mt-1.5"
                  />
                </label>
              </div>

              <label className="block">
                <span className="a-label">Jam Layanan Sanggar</span>
                <input
                  required
                  value={settings.service_hours}
                  onChange={(e) => setSettings((s) => ({ ...s, service_hours: e.target.value }))}
                  className="a-field mt-1.5 font-mono"
                />
              </label>

              <label className="block">
                <span className="a-label">Alamat Resmi Sanggar</span>
                <input
                  required
                  value={settings.address}
                  onChange={(e) => setSettings((s) => ({ ...s, address: e.target.value }))}
                  className="a-field mt-1.5"
                />
              </label>

              <button type="submit" disabled={busy} className="a-btn w-full">
                <Check size={14} weight="bold" />
                {busy ? "Menyimpan..." : "Simpan Pengaturan Resmi"}
              </button>
            </form>
          </AdminSection>
        </div>

        {/* Right: Staff & Access Control */}
        <div className="space-y-4 lg:col-span-6">
          <AdminSection
            title="Tambah Staf / Akun Admin"
            note="Daftarkan pengelola sanggar baru atau koordinator"
          >
            <form onSubmit={handleCreateStaff} className="space-y-3 p-4 sm:p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="a-label">Nama Lengkap</span>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Contoh: Ki Demang"
                    className="a-field mt-1"
                  />
                </label>
                <label className="block">
                  <span className="a-label">Email Login</span>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="staf@polowijen.id"
                    className="a-field mt-1"
                  />
                </label>
                <label className="block">
                  <span className="a-label">WhatsApp</span>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="08155181303"
                    className="a-field mt-1 font-mono"
                  />
                </label>
                <label className="block">
                  <span className="a-label">Password Awal (Min. 6)</span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="a-field mt-1"
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="flex items-center gap-2 text-xs">
                  <span className="a-label">Peran:</span>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as "ADMIN" | "VISITOR")}
                    className="a-field !w-auto !py-1.5 text-xs"
                  >
                    <option value="ADMIN">ADMIN (Pengelola)</option>
                    <option value="VISITOR">VISITOR (Koordinator)</option>
                  </select>
                </label>
                <button type="submit" disabled={busy} className="a-btn">
                  <UserPlus size={14} weight="bold" /> Tambah Akun
                </button>
              </div>
            </form>
          </AdminSection>

          <AdminSection
            title="Daftar Pengguna &amp; Peran"
            note={`${adminUsers.length} Admin aktif · ${initialUsers.length - adminUsers.length} Pengunjung`}
            action={
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setUserFilter("ADMIN")}
                  className={`a-pill cursor-pointer ${
                    userFilter === "ADMIN" ? "a-pill--wait" : "a-pill--muted"
                  }`}
                >
                  Staf Admin ({adminUsers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setUserFilter("ALL")}
                  className={`a-pill cursor-pointer ${
                    userFilter === "ALL" ? "a-pill--wait" : "a-pill--muted"
                  }`}
                >
                  Semua ({initialUsers.length})
                </button>
              </div>
            }
          >
            <div className="divide-y divide-[var(--line)]">
              {visibleUsers.map((u) => {
                const isSelf = u.id === currentUserId;
                const nextRole = u.role === "ADMIN" ? "VISITOR" : "ADMIN";
                return (
                  <div key={u.id} className="space-y-2.5 px-4 py-3.5 sm:px-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--muted)]">
                          <UserGear size={14} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--on-surface)]">
                            {u.name} {isSelf ? "(Anda)" : ""}
                          </p>
                          <p className="truncate font-mono text-[0.65rem] text-[var(--muted)]">
                            {u.email}
                            {u.phone ? ` · ${u.phone}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`a-pill ${u.role === "ADMIN" ? "a-pill--ok" : "a-pill--muted"}`}>
                          {u.role}
                        </span>
                        {!isSelf && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              postAction(
                                { action: "update_user_role", id: u.id, role: nextRole },
                                `Peran ${u.name} diubah ke ${nextRole}.`
                              )
                            }
                            className="a-btn a-btn-ghost !px-2.5 !py-1 !text-[10px]"
                          >
                            Jadikan {nextRole}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setResetUserId(resetUserId === u.id ? null : u.id);
                            setResetPassword("");
                          }}
                          className="a-btn a-btn-ghost !px-2 !py-1 !text-[10px]"
                          title="Reset password"
                        >
                          <Key size={12} />
                        </button>
                      </div>
                    </div>

                    {resetUserId === u.id && (
                      <div className="flex flex-wrap items-center gap-2 rounded border border-[var(--line)] bg-[var(--surface-2)] p-2.5">
                        <input
                          type="password"
                          minLength={6}
                          value={resetPassword}
                          onChange={(e) => setResetPassword(e.target.value)}
                          placeholder="Password baru min. 6 karakter"
                          className="a-field flex-1 !py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          disabled={busy || resetPassword.length < 6}
                          onClick={async () => {
                            const ok = await postAction(
                              { action: "reset_user_password", id: u.id, password: resetPassword },
                              `Password untuk ${u.email} diperbarui.`
                            );
                            if (ok) {
                              setResetUserId(null);
                              setResetPassword("");
                            }
                          }}
                          className="a-btn !py-1.5 text-xs"
                        >
                          Simpan Password
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </AdminSection>
        </div>
      </div>
    </div>
  );
}
