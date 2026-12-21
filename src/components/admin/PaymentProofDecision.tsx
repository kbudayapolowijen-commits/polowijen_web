"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatRupiah } from "@/shared/format";

export function PaymentProofDecision({ bookingId, proofId, detectedAmount, confirmedAmount }: {
  bookingId: number;
  proofId: number;
  detectedAmount: number | null;
  confirmedAmount: number | null;
}) {
  const router = useRouter();
  const [amount, setAmount] = useState(String(detectedAmount ?? ""));
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");

  if (confirmedAmount !== null) {
    return <p className="text-xs font-semibold text-[var(--jade)]">Dana disahkan: {formatRupiah(confirmedAmount)}</p>;
  }

  const submit = async (confirmedAmountValue: number) => {
    setBusy(true);
    setFeedback("");
    try {
      const response = await fetch("/api/admin", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm_payment_proof", bookingId, proofId, confirmedAmount: confirmedAmountValue }),
      });
      const data = await response.json();
      if (!response.ok) setFeedback(data.error || "Gagal menyimpan keputusan.");
      else router.refresh();
    } catch { setFeedback("Gagal menghubungi server."); }
    finally { setBusy(false); }
  };

  return <div className="mt-3 space-y-2">
    <label className="block text-xs text-[var(--ink)]">Dana yang benar-benar masuk (Rp)
      <input type="number" min="0" step="1" value={amount} onChange={(e) => setAmount(e.target.value)}
        className="a-field mt-1.5 font-mono" />
    </label>
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={busy || !/^\d+$/.test(amount)}
        onClick={() => submit(Number(amount))} className="a-btn a-btn-jade !py-1.5 text-xs">
        {busy ? "Menyimpan..." : "Sahkan Dana Masuk"}
      </button>
      <button type="button" disabled={busy} onClick={() => submit(0)}
        className="a-btn a-btn-ghost !py-1.5 text-xs">Tolak Bukti</button>
    </div>
    {feedback && <p role="alert" className="text-xs text-[#9f2d20]">{feedback}</p>}
  </div>;
}

export function ResolveRefundButton({ bookingId, confirmedAmount }: { bookingId: number; confirmedAmount: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [note, setNote] = useState("");
  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/admin", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resolve_payment_refund", bookingId,
          refundAmount: confirmedAmount, refundNote: note.trim() }),
      });
      const data = await response.json();
      if (!response.ok) setFeedback(data.error || "Gagal menyelesaikan pengembalian dana.");
      else router.refresh();
    } catch { setFeedback("Gagal menghubungi server."); }
    finally { setBusy(false); }
  };
  return <div className="mt-3 space-y-2">
    <p>Dana yang harus dikembalikan: <strong>{formatRupiah(confirmedAmount)}</strong></p>
    <label className="block">Catatan transfer pengembalian
      <input type="text" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)}
        placeholder="Nomor referensi atau rincian penyelesaian" className="a-field mt-1.5" />
    </label>
    <button type="button" disabled={busy || confirmedAmount <= 0 || note.trim().length < 3}
      onClick={submit} className="a-btn a-btn-jade !py-1.5 text-xs">
      {busy ? "Menyimpan..." : "Tandai Pengembalian Selesai"}
    </button>
    {confirmedAmount <= 0 && <p>Periksa dan sahkan dana masuk sebelum menutup permintaan.</p>}
    {feedback && <p role="alert" className="text-xs text-[#9f2d20]">{feedback}</p>}
  </div>;
}
