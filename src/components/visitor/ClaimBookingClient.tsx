"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarBlank,
  CheckCircle,
  LinkSimple,
  MagnifyingGlass,
  UsersThree,
  WhatsappLogo,
} from "@phosphor-icons/react";
import type { SiteSettings } from "@/core/booking/types";
import { PortalSection } from "@/components/visitor/PortalFrame";
import { formatDateId, formatRupiah } from "@/shared/format";
import { statusPill } from "@/shared/status";

type LookupResult = {
  preview: {
    booking_code: string;
    package_name: string;
    visit_date: string;
    visit_time?: string;
    institution_name: string;
    pax_count: number;
    total_price: number;
    status: string;
  };
  isOwner: boolean;
  alreadyClaimedByOther: boolean;
  canAutoClaim: boolean;
  needsWhatsappVerify: boolean;
};

export function ClaimBookingClient({ settings }: { settings: SiteSettings }) {
  const router = useRouter();
  const [codeInput, setCodeInput] = useState("");
  const [verifyWa, setVerifyWa] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [result, setResult] = useState<LookupResult | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned) return;

    setBusy(true);
    setError(null);
    setSuccess(null);
    setResult(null);
    try {
      const res = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "lookup_booking", bookingCode: cleaned }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Kode booking tidak ditemukan.");
        return;
      }
      setResult(data as LookupResult);
    } catch {
      setError("Gagal menghubungi server pelacakan.");
    } finally {
      setBusy(false);
    }
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "claim_booking",
          bookingCode: result.preview.booking_code,
          verifyWhatsapp: verifyWa,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menautkan reservasi.");
        return;
      }
      setSuccess(
        `Reservasi ${data.bookingCode} berhasil ditautkan ke akun Anda dan kini muncul di Ringkasan & Pesanan.`
      );
      setResult({ ...result, isOwner: true, canAutoClaim: false, needsWhatsappVerify: false });
      router.refresh();
    } catch {
      setError("Gagal menautkan reservasi.");
    } finally {
      setBusy(false);
    }
  };

  const pill = result ? statusPill(result.preview.status) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <PortalSection
          title="Cari &amp; Tautkan Kode Reservasi"
          note="Gabungkan pesanan Guest Booking atau input manual Admin ke riwayat akun ini"
        >
          <div className="space-y-4 p-5 sm:p-6">
            <form onSubmit={handleLookup} className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                required
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="KBP-YYYYMMDD-XXX"
                aria-label="Masukkan kode booking"
                className="a-field flex-1 font-mono text-xs uppercase"
              />
              <button type="submit" disabled={busy} className="a-btn shrink-0 text-xs">
                <MagnifyingGlass size={14} weight="bold" />
                {busy ? "Mencari..." : "Lacak Kode"}
              </button>
            </form>

            {error && (
              <div
                role="alert"
                className="rounded border border-[#9f2d20]/35 bg-[#fdf2f0] px-3.5 py-2.5 text-xs font-medium text-[#7f1d1d]"
              >
                {error}
              </div>
            )}

            {success && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--jade)]/40 bg-[#e7eee0] px-3.5 py-3 text-xs font-medium text-[#40592f]">
                <span>{success}</span>
                <Link href="/my-bookings" className="font-bold underline">
                  Lihat Daftar Pesanan &rarr;
                </Link>
              </div>
            )}

            <div className="rounded border border-[var(--line)] bg-[var(--surface-2)] p-4 text-xs leading-relaxed text-[var(--muted)]">
              <p className="font-semibold text-[var(--ink)]">Kapan fitur klaim digunakan?</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>
                  Anda pernah memesan tanpa login memakai alamat email lain atau didaftarkan manual
                  oleh pengelola via WhatsApp.
                </li>
                <li>
                  Sistem mencocokkan alamat email akun atau nomor WhatsApp pemesanan sebelum menautkan
                  tiket ke akun Anda.
                </li>
              </ul>
            </div>
          </div>
        </PortalSection>
      </div>

      <div className="lg:col-span-6">
        <PortalSection
          title="Hasil Pencarian Reservasi"
          note="Detail status jadwal dan verifikasi kepemilikan"
        >
          {!result ? (
            <div className="p-8 text-center text-xs text-[var(--muted)]">
              Masukkan kode reservasi di sebelah kiri untuk melihat status dan menautkannya ke akun Anda.
            </div>
          ) : (
            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-[var(--ink)]">
                  {result.preview.booking_code}
                </span>
                {pill && <span className={`a-pill ${pill.cls}`}>{pill.label}</span>}
              </div>

              <div>
                <h3 className="a-display text-base text-[var(--ink)]">
                  {result.preview.package_name}
                </h3>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {result.preview.institution_name}
                </p>
              </div>

              <div className="flex flex-wrap gap-4 border-y border-[var(--line)] py-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <CalendarBlank size={14} className="text-[var(--accent)]" />
                  {formatDateId(result.preview.visit_date)} · {result.preview.visit_time || "10:00"} WIB
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <UsersThree size={14} className="text-[var(--jade)]" />
                  {result.preview.pax_count} pax
                </span>
                <span className="font-mono font-semibold text-[var(--ink)]">
                  {formatRupiah(Number(result.preview.total_price))}
                </span>
              </div>

              {result.isOwner ? (
                <div className="space-y-3">
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#40592f]">
                    <CheckCircle size={15} weight="fill" /> Reservasi ini terhubung ke akun Anda.
                  </p>
                  <div>
                    <Link
                      href={`/booking/${encodeURIComponent(result.preview.booking_code)}`}
                      className="a-btn text-xs"
                    >
                      Buka E-Ticket Lengkap <ArrowRight size={13} weight="bold" />
                    </Link>
                  </div>
                </div>
              ) : result.alreadyClaimedByOther ? (
                <div className="space-y-3 text-xs text-[var(--muted)]">
                  <p>Kode ini sudah terhubung dengan akun koordinator lain.</p>
                  <a
                    href={`https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(
                      `Halo Admin KBP, mohon bantuan terkait akses kode booking ${result.preview.booking_code}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="a-btn a-btn-ghost text-xs"
                  >
                    <WhatsappLogo size={14} weight="fill" className="text-[var(--jade)]" /> Hubungi{" "}
                    {settings.whatsapp_label}
                  </a>
                </div>
              ) : (
                <form onSubmit={handleClaim} className="space-y-3">
                  {result.needsWhatsappVerify && (
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="claim-wa" className="a-label">
                        Konfirmasi No. WhatsApp saat memesan
                      </label>
                      <input
                        id="claim-wa"
                        type="tel"
                        required
                        value={verifyWa}
                        onChange={(e) => setVerifyWa(e.target.value)}
                        placeholder="081234567890"
                        className="a-field font-mono text-xs"
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <button type="submit" disabled={busy} className="a-btn text-xs">
                      <LinkSimple size={14} weight="bold" />
                      {busy ? "Menautkan..." : "Tautkan ke Akun Saya"}
                    </button>
                    <Link
                      href={`/booking/${encodeURIComponent(result.preview.booking_code)}`}
                      className="a-btn a-btn-ghost text-xs"
                    >
                      Lihat E-Ticket Publik
                    </Link>
                  </div>
                </form>
              )}
            </div>
          )}
        </PortalSection>
      </div>
    </div>
  );
}
