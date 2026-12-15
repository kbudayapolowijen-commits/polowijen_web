import { NextResponse } from "next/server";
import { getSessionUser } from "@/infrastructure/auth/session";
import { getBookings } from "@/infrastructure/db/repositories/booking";
import { formatPaymentMethodLabel } from "@/core/booking/rules";

function csvCell(value: unknown): string {
  const str = String(value ?? "").replace(/\r?\n/g, " ");
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const url = new URL(request.url);
  const statusFilter = (url.searchParams.get("status") || "").trim().toUpperCase();
  const monthFilter = (url.searchParams.get("bulan") || "").trim();

  let rows = await getBookings();
  if (statusFilter && statusFilter !== "ALL") {
    rows = rows.filter((b) => b.status === statusFilter);
  }
  if (/^\d{4}-\d{2}$/.test(monthFilter)) {
    rows = rows.filter((b) => b.visit_date.startsWith(monthFilter));
  }

  const header = [
    "Kode Booking",
    "Tanggal Kunjungan",
    "Jam Kunjungan",
    "Instansi",
    "Koordinator",
    "Email",
    "WhatsApp",
    "Paket",
    "Peserta",
    "Total Tagihan (Rp)",
    "Metode Pembayaran",
    "Status",
    "Pemandu",
    "Sumber",
    "Catatan Pengunjung",
    "Catatan Admin",
  ];

  const lines = [
    header.map(csvCell).join(","),
    ...rows.map((b) =>
      [
        b.booking_code,
        b.visit_date,
        `${b.visit_time || "10:00"} WIB`,
        b.institution_name,
        b.coordinator_name,
        b.coordinator_email,
        b.whatsapp_number,
        b.package_name,
        b.pax_count,
        b.total_price,
        formatPaymentMethodLabel(b.payment_method),
        b.status,
        b.guide_name ?? "",
        b.source ?? "WEB",
        b.notes ?? "",
        b.admin_notes ?? "",
      ]
        .map(csvCell)
        .join(",")
    ),
  ];

  const bom = "\uFEFF";
  const filename = `reservasi-kbp${monthFilter ? `-${monthFilter}` : ""}.csv`;

  return new NextResponse(bom + lines.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
