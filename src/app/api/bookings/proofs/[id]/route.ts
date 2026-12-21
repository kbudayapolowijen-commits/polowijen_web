import { NextResponse } from "next/server";
import { decodePaymentImage } from "@/shared/payment-image";
import { getSessionUser } from "@/infrastructure/auth/session";
import { getPaymentProofImage } from "@/infrastructure/db/repositories/booking";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const proofId = Number(id);
  if (!Number.isInteger(proofId) || proofId < 1) {
    return NextResponse.json({ error: "Bukti tidak valid." }, { status: 400 });
  }
  const proof = await getPaymentProofImage(proofId);
  if (!proof) return NextResponse.json({ error: "Bukti tidak ditemukan." }, { status: 404 });
  const session = await getSessionUser();
  const code = new URL(request.url).searchParams.get("code")?.trim().toUpperCase();
  if (session?.role !== "ADMIN" && code !== proof.booking_code) {
    return NextResponse.json({ error: "Akses bukti ditolak." }, { status: 403 });
  }
  try {
    const mime = /^data:(image\/(?:webp|png|jpeg));base64,/.exec(proof.image_data)?.[1];
    const bytes = decodePaymentImage(proof.image_data);
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": mime || "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return NextResponse.json({ error: "Bukti tidak dapat dibaca." }, { status: 422 });
  }
}
