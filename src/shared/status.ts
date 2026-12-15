export function statusPill(status: string) {
  if (status === "COMPLETED") return { label: "Selesai Berkunjung", cls: "a-pill--ok" };
  if (status === "CONFIRMED") return { label: "Terkonfirmasi", cls: "a-pill--ok" };
  if (status === "WAITING_VERIFICATION") return { label: "Menunggu Validasi", cls: "a-pill--wait" };
  if (status === "CANCELLED") return { label: "Dibatalkan", cls: "a-pill--danger" };
  return { label: "Menunggu Pembayaran", cls: "a-pill--info" };
}
