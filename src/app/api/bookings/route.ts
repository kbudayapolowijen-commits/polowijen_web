import { NextResponse } from "next/server";
import { getSessionUser } from "@/infrastructure/auth/session";
import { getBookingDetail, listActiveBookedDates } from "@/infrastructure/db/repositories/booking";
import { createBooking } from "@/application/booking/create-booking";
import { uploadPaymentProof } from "@/application/booking/upload-payment-proof";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim().toUpperCase();

  if (code) {
    const booking = await getBookingDetail(code);
    if (!booking) {
      return NextResponse.json({ error: "Kode booking tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ booking });
  }

  return NextResponse.json({ bookedDates: await listActiveBookedDates() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const sessionUser = await getSessionUser();
    const result = await createBooking(body, sessionUser);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.data, { status: 201 });
  } catch (error) {
    console.error("Create booking error:", error);
    return NextResponse.json({ error: "Gagal memproses pemesanan kunjungan." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const result = await uploadPaymentProof(await request.json());
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.data);
  } catch (error) {
    console.error("Upload payment proof error:", error);
    return NextResponse.json({ error: "Gagal mengunggah bukti pembayaran." }, { status: 500 });
  }
}
