import { NextResponse } from "next/server";
import { getSessionUser } from "@/infrastructure/auth/session";
import { clearSessionCookie, setSessionCookie } from "@/infrastructure/auth/session";
import { login, signup } from "@/application/auth/authenticate";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({ user });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (body.action === "logout") {
      await clearSessionCookie();
      return NextResponse.json({ ok: true });
    }

    const result =
      body.action === "login"
        ? await login(body)
        : body.action === "signup"
          ? await signup(body)
          : null;

    if (!result) {
      return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
    }
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.data);
  } catch (error) {
    console.error("Auth API error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan pada server autentikasi." }, { status: 500 });
  }
}
