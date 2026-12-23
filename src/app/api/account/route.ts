import { NextResponse } from "next/server";
import { getSessionUser } from "@/infrastructure/auth/session";
import { getUserProfileById } from "@/infrastructure/db/repositories/user";
import {
  changePasswordAction,
  claimBookingAction,
  lookupBookingPreviewAction,
  updateProfileAction,
} from "@/application/user/manage-account";

export async function GET() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Silakan masuk ke akun Anda." }, { status: 401 });
  }
  const profile = await getUserProfileById(sessionUser.id);
  return NextResponse.json({ profile });
}

export async function POST(request: Request) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: "Silakan masuk ke akun terlebih dahulu." }, { status: 401 });
    }

    const body = await request.json();
    const action = String(body.action || "");

    const result =
      action === "update_profile"
        ? await updateProfileAction(body, sessionUser)
        : action === "change_password"
          ? await changePasswordAction(body, sessionUser)
          : action === "lookup_booking"
            ? await lookupBookingPreviewAction(body, sessionUser)
            : action === "claim_booking"
              ? await claimBookingAction(body, sessionUser)
              : null;

    if (!result) {
      return NextResponse.json({ error: "Aksi akun tidak dikenali." }, { status: 400 });
    }
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.data);
  } catch (error) {
    console.error("Account API error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses permintaan akun." },
      { status: 500 }
    );
  }
}
