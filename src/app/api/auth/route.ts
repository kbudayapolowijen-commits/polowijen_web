import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { sql } from "@/db";
import { clearSessionCookie, getSessionUser, setSessionCookie } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({ user });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === "logout") {
      await clearSessionCookie();
      return NextResponse.json({ ok: true });
    }

    if (action === "login") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");

      if (!email || !password) {
        return NextResponse.json({ error: "Email dan password wajib diisi." }, { status: 400 });
      }

      const rows = await sql`
        SELECT id, name, email, phone, password_hash, role
        FROM users
        WHERE LOWER(email) = ${email}
        LIMIT 1
      `;
      const row = rows[0];
      if (!row || !(await bcrypt.compare(password, row.password_hash))) {
        return NextResponse.json({ error: "Email atau password tidak sesuai." }, { status: 401 });
      }

      const sessionUser = {
        id: Number(row.id),
        name: String(row.name),
        email: String(row.email),
        phone: row.phone ? String(row.phone) : null,
        role: (row.role === "ADMIN" ? "ADMIN" : "VISITOR") as "VISITOR" | "ADMIN",
      };

      await setSessionCookie(sessionUser);
      return NextResponse.json({ user: sessionUser });
    }

    if (action === "signup") {
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const phone = String(body.phone || "").trim();
      const password = String(body.password || "");

      if (!name || !email || password.length < 6) {
        return NextResponse.json(
          { error: "Nama, email, dan password (minimal 6 karakter) wajib diisi." },
          { status: 400 }
        );
      }

      const existing = await sql`SELECT id FROM users WHERE LOWER(email) = ${email} LIMIT 1`;
      if (existing.length > 0) {
        return NextResponse.json(
          { error: "Email sudah terdaftar. Silakan masuk menggunakan akun Anda." },
          { status: 409 }
        );
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const inserted = await sql`
        INSERT INTO users (name, email, phone, password_hash, role)
        VALUES (${name}, ${email}, ${phone || null}, ${passwordHash}, 'VISITOR')
        RETURNING id, name, email, phone, role
      `;
      const newUser = inserted[0];

      // Auto-claim previous guest bookings made with the same email
      await sql`
        UPDATE bookings
        SET user_id = ${newUser.id}
        WHERE LOWER(coordinator_email) = ${email} AND user_id IS NULL
      `;

      const sessionUser = {
        id: Number(newUser.id),
        name: String(newUser.name),
        email: String(newUser.email),
        phone: newUser.phone ? String(newUser.phone) : null,
        role: "VISITOR" as const,
      };

      await setSessionCookie(sessionUser);
      return NextResponse.json({ user: sessionUser });
    }

    return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
  } catch (error) {
    console.error("Auth API error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan pada server autentikasi." }, { status: 500 });
  }
}
