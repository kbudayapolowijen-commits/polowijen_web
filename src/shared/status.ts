export function statusPill(status: string) {
  if (status === "COMPLETED") return { label: "Selesai Berkunjung", cls: "a-pill--ok" };
  if (status === "CONFIRMED") return { label: "Terkonfirmasi", cls: "a-pill--ok" };
  if (status === "WAITING_VERIFICATION") return { label: "Menunggu Validasi", cls: "a-pill--wait" };
  if (status === "PAYMENT_REVIEW") return { label: "Perlu Ditinjau", cls: "a-pill--wait" };
  if (status === "PARTIAL_PAYMENT") return { label: "Pembayaran Sebagian", cls: "a-pill--wait" };
  if (status === "PARTIAL_HOLD") return { label: "Ditahan 24 Jam", cls: "a-pill--wait" };
  if (status === "CANCELLED") return { label: "Dibatalkan", cls: "a-pill--danger" };
  return { label: "Menunggu Pembayaran", cls: "a-pill--info" };
}
