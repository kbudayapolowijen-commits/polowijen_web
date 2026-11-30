"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Key, UserCircle } from "@phosphor-icons/react";
import type { UserProfile } from "@/core/user/types";
import { PortalSection } from "@/components/visitor/PortalFrame";

export function ProfileSettingsClient({ initialProfile }: { initialProfile: UserProfile }) {
  const router = useRouter();

  const [name, setName] = useState(initialProfile.name);
  const [phone, setPhone] = useState(initialProfile.phone ?? "");
  const [defaultInstitution, setDefaultInstitution] = useState(
    initialProfile.default_institution ?? ""
  );

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [profileBusy, setProfileBusy] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);

  const [pwBusy, setPwBusy] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileBusy(true);
    setProfileFeedback(null);
    try {
      const res = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_profile",
          name,
          phone,
          defaultInstitution,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileFeedback(`Error: ${data.error || "Gagal memperbarui profil."}`);
        return;
      }
      setProfileFeedback("Profil & instansi default tersimpan. Formulir booking kini terisi otomatis.");
      router.refresh();
    } catch {
      setProfileFeedback("Error: Gagal menghubungi server.");
    } finally {
      setProfileBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    setPwFeedback(null);
    try {
      const res = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "change_password",
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwFeedback(`Error: ${data.error || "Gagal mengganti kata sandi."}`);
        return;
      }
      setPwFeedback("Kata sandi akun berhasil diperbarui.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setPwFeedback("Error: Gagal menghubungi server.");
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <PortalSection
          title="Identitas Koordinator &amp; Instansi Default"
          note="Data ini mengisi otomatis formulir reservasi baru agar pemesanan lebih cepat"
        >
          <form onSubmit={handleSaveProfile} className="space-y-4 p-5 sm:p-6">
            {profileFeedback && (
              <div
                className={`rounded border px-3.5 py-2.5 text-xs font-medium ${
                  profileFeedback.startsWith("Error:")
                    ? "border-[#9f2d20]/35 bg-[#fdf2f0] text-[#7f1d1d]"
                    : "border-[var(--jade)]/40 bg-[#e7eee0] text-[#40592f]"
                }`}
              >
                {profileFeedback}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-name" className="a-label">
                  Nama Lengkap Koordinator
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="a-field"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-email" className="a-label">
                  Alamat Email Akun
                </label>
                <input
                  id="prof-email"
                  type="email"
                  disabled
                  value={initialProfile.email}
                  className="a-field cursor-not-allowed bg-[var(--surface-2)] font-mono text-xs opacity-75"
                />
              </div>
            </div>

            <div className="grid items-end gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-phone" className="a-label">
                  Nomor WhatsApp Aktif
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="081234567890"
                  className="a-field font-mono text-xs"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="prof-inst" className="a-label">
                  Asal Instansi Default
                </label>
                <input
                  id="prof-inst"
                  type="text"
                  value={defaultInstitution}
                  onChange={(e) => setDefaultInstitution(e.target.value)}
                  placeholder="Contoh: Jurusan Seni & Desain UM"
                  className="a-field"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
                <UserCircle size={15} /> Peran: <strong className="font-mono text-[var(--ink)]">{initialProfile.role}</strong>
              </span>
              <button type="submit" disabled={profileBusy} className="a-btn text-xs">
                <Check size={14} weight="bold" />
                {profileBusy ? "Menyimpan..." : "Simpan Perubahan Profil"}
              </button>
            </div>
          </form>
        </PortalSection>
      </div>

      <div className="lg:col-span-5">
        <PortalSection
          title="Keamanan &amp; Kata Sandi"
          note="Ubah kata sandi login secara berkala untuk menjaga keamanan akun"
        >
          <form onSubmit={handleChangePassword} className="space-y-4 p-5 sm:p-6">
            {pwFeedback && (
              <div
                className={`rounded border px-3.5 py-2.5 text-xs font-medium ${
                  pwFeedback.startsWith("Error:")
                    ? "border-[#9f2d20]/35 bg-[#fdf2f0] text-[#7f1d1d]"
                    : "border-[var(--jade)]/40 bg-[#e7eee0] text-[#40592f]"
                }`}
              >
                {pwFeedback}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="pw-current" className="a-label">
                Kata Sandi Saat Ini
              </label>
              <input
                id="pw-current"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="a-field"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="pw-new" className="a-label">
                Kata Sandi Baru (Min. 6 Karakter)
              </label>
              <input
                id="pw-new"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="a-field"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="pw-confirm" className="a-label">
                Konfirmasi Kata Sandi Baru
              </label>
              <input
                id="pw-confirm"
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="a-field"
              />
            </div>

            <div className="pt-2">
              <button type="submit" disabled={pwBusy} className="a-btn a-btn-ghost w-full text-xs">
                <Key size={14} weight="bold" />
                {pwBusy ? "Memperbarui..." : "Perbarui Kata Sandi"}
              </button>
            </div>
          </form>
        </PortalSection>
      </div>
    </div>
  );
}
