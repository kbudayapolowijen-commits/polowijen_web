"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Plus, X } from "@phosphor-icons/react";
import { calculateTotalPrice, getAllowedVisitTimes } from "@/core/booking/rules";
import type { PaymentMethod } from "@/core/booking/types";
import type { PackageItem } from "@/core/package/types";
import { formatRupiah } from "@/shared/format";

export function ManualBookingModal({
  packages,
  defaultDate,
  buttonLabel = "Catat Booking Manual",
  buttonClassName = "a-btn",
  externalOpen,
  onExternalClose,
}: {
  packages: PackageItem[];
  defaultDate?: string;
  buttonLabel?: string;
  buttonClassName?: string;
  externalOpen?: boolean;
  onExternalClose?: () => void;
}) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen !== undefined ? externalOpen : internalOpen;

  const closeModal = () => {
    setInternalOpen(false);
    onExternalClose?.();
    setError(null);
  };

  const firstPkg = packages[0];
  const [packageId, setPackageId] = useState<number>(firstPkg?.id ?? 0);
  const selectedPkg = packages.find((p) => p.id === packageId) || firstPkg;

  const [visitDate, setVisitDate] = useState(
    defaultDate || new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const allowedTimes = getAllowedVisitTimes(selectedPkg?.slug);
  const [visitTime, setVisitTime] = useState<string>(allowedTimes[0] ?? "10:00");
  const [paxCount, setPaxCount] = useState(() =>
    selectedPkg ? Math.min(Math.max(15, selectedPkg.min_pax), selectedPkg.max_pax) : 15
  );
  const [institutionName, setInstitutionName] = useState("");
  const [coordinatorName, setCoordinatorName] = useState("");
  const [coordinatorEmail, setCoordinatorEmail] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [guideName, setGuideName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("BANK_TRANSFER");
  const [status, setStatus] = useState<"CONFIRMED" | "WAITING_VERIFICATION" | "PENDING_PAYMENT">(
    "CONFIRMED"
  );
  const [notes, setNotes] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (externalOpen && defaultDate && visitDate !== defaultDate && !busy && !institutionName) {
    setVisitDate(defaultDate);
  }

  const effectivePax = selectedPkg
    ? Math.min(Math.max(paxCount, selectedPkg.min_pax), selectedPkg.max_pax)
    : paxCount;

  const estimatedTotal = selectedPkg
    ? calculateTotalPrice(
        selectedPkg.price_type,
        Number(selectedPkg.price),
        effectivePax,
        selectedPkg.min_pax,
        selectedPkg.max_pax
      )
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;
    setBusy(true);
    setError(null);

    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_manual_booking",
          packageId: selectedPkg.id,
          visitDate,
          visitTime,
          institutionName,
          coordinatorName,
          coordinatorEmail: coordinatorEmail || undefined,
          whatsappNumber,
          paxCount: effectivePax,
          paymentMethod,
          status,
          guideName,
          notes,
          adminNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan booking manual.");
        setBusy(false);
        return;
      }

      const code = data.booking?.booking_code;
      closeModal();
      router.refresh();
      if (code) {
        router.push(`/admin/verifikasi/${encodeURIComponent(String(code))}`);
      }
    } catch {
      setError("Gagal menghubungi server admin.");
      setBusy(false);
    }
  };

  return (
    <>
      {externalOpen === undefined && (
        <button
          type="button"
          onClick={() => setInternalOpen(true)}
          className={buttonClassName}
        >
          <Plus size={14} weight="bold" />
          {buttonLabel}
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--forest)]/70 p-4 backdrop-blur-xs"
          onClick={closeModal}
        >
          <div
            className="a-card max-h-[90dvh] w-full max-w-2xl overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-4">
              <div>
                <span className="a-kicker">Walk-in / WhatsApp Booking</span>
                <h2 className="a-display mt-1.5 text-xl text-[var(--ink)]">
                  Catat Reservasi Manual
                </h2>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Rekam pemesanan yang masuk lewat WhatsApp Ki Demang atau tamu datang langsung.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Tutup dialog"
                className="cursor-pointer rounded p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded border border-[#9f2d20]/35 bg-[#fdf2f0] px-4 py-3 text-xs font-medium text-[#7f1d1d]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="a-label">Paket Kunjungan</span>
                <select
                  value={packageId}
                  onChange={(e) => {
                    const nextId = Number(e.target.value);
                    const nextPkg = packages.find((p) => p.id === nextId);
                    setPackageId(nextId);
                    if (nextPkg) {
                      setPaxCount((prev) =>
                        Math.min(Math.max(prev, nextPkg.min_pax), nextPkg.max_pax)
                      );
                      const nextTimes = getAllowedVisitTimes(nextPkg.slug);
                      if (!nextTimes.includes(visitTime)) {
                        setVisitTime(nextTimes[0] ?? "10:00");
                      }
                    }
                  }}
                  className="a-field mt-1.5"
                >
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.min_pax}–{p.max_pax} org · {formatRupiah(Number(p.price))}
                      {p.price_type === "PER_PERSON" ? "/org" : "/grup"})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="a-label">Tanggal Kunjungan</span>
                <input
                  type="date"
                  required
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="a-field mt-1.5 font-mono"
                />
              </label>

              <label className="block">
                <span className="a-label">Jam Kunjungan</span>
                <select
                  value={visitTime}
                  onChange={(e) => setVisitTime(e.target.value)}
                  className="a-field mt-1.5 font-mono"
                >
                  {allowedTimes.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot} WIB
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="a-label">
                  Jumlah Peserta ({selectedPkg?.min_pax ?? 1}–{selectedPkg?.max_pax ?? 30} pax)
                </span>
                <input
                  type="number"
                  required
                  min={selectedPkg?.min_pax ?? 1}
                  max={selectedPkg?.max_pax ?? 30}
                  value={effectivePax}
                  onChange={(e) => setPaxCount(Number(e.target.value))}
                  className="a-field mt-1.5 font-mono"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="a-label">Instansi / Sekolah / Komunitas</span>
                <input
                  type="text"
                  required
                  value={institutionName}
                  onChange={(e) => setInstitutionName(e.target.value)}
                  placeholder="Contoh: SMAN 3 Malang / Prodi Antropologi UB"
                  className="a-field mt-1.5"
                />
              </label>

              <label className="block">
                <span className="a-label">Nama Koordinator</span>
                <input
                  type="text"
                  required
                  value={coordinatorName}
                  onChange={(e) => setCoordinatorName(e.target.value)}
                  placeholder="Nama penanggung jawab"
                  className="a-field mt-1.5"
                />
              </label>

              <label className="block">
                <span className="a-label">Nomor WhatsApp</span>
                <input
                  type="tel"
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="081234567890"
                  className="a-field mt-1.5 font-mono"
                />
              </label>

              <label className="block">
                <span className="a-label">Email Koordinator (Opsional)</span>
                <input
                  type="email"
                  value={coordinatorEmail}
                  onChange={(e) => setCoordinatorEmail(e.target.value)}
                  placeholder="walkin@polowijen.id"
                  className="a-field mt-1.5"
                />
              </label>

              <label className="block">
                <span className="a-label">Status Awal</span>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(
                      e.target.value as "CONFIRMED" | "WAITING_VERIFICATION" | "PENDING_PAYMENT"
                    )
                  }
                  className="a-field mt-1.5"
                >
                  <option value="CONFIRMED">Terkonfirmasi (Terkunci)</option>
                  <option value="WAITING_VERIFICATION">Menunggu Validasi</option>
                  <option value="PENDING_PAYMENT">Menunggu Pembayaran</option>
                </select>
              </label>

              <label className="block">
                <span className="a-label">Metode Pembayaran (Full 100%)</span>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="a-field mt-1.5"
                >
                  <option value="BANK_TRANSFER">Transfer Bank</option>
                  <option value="QRIS">QRIS</option>
                </select>
              </label>

              <label className="block sm:col-span-2">
                <span className="a-label">Pemandu Bertugas (Opsional)</span>
                <input
                  type="text"
                  value={guideName}
                  onChange={(e) => setGuideName(e.target.value)}
                  placeholder="Contoh: Ki Demang / Mas Arif"
                  className="a-field mt-1.5"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="a-label">Permintaan Tambahan Tamu (mis. sego berkat / kriya)</span>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Catatan kegiatan atau konsumsi"
                  className="a-field mt-1.5"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="a-label">Catatan Internal Admin (Opsional)</span>
                <input
                  type="text"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Catatan internal sanggar"
                  className="a-field mt-1.5"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4 sm:col-span-2">
                <div>
                  <span className="a-label">Estimasi Tagihan</span>
                  <p className="a-display text-lg text-[var(--accent)]">
                    {formatRupiah(estimatedTotal)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={closeModal} className="a-btn a-btn-ghost">
                    Batal
                  </button>
                  <button type="submit" disabled={busy} className="a-btn">
                    <CalendarPlus size={14} weight="bold" />
                    {busy ? "Menyimpan..." : "Simpan Reservasi"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
