import bcrypt from "bcryptjs";
import type { SessionUser } from "@/core/user/types";
import { setSessionCookie } from "@/infrastructure/auth/session";
import {
  claimGuestBookings,
  emailExists,
  findCredentialsByEmail,
  insertVisitor,
} from "@/infrastructure/db/repositories/user";
import type { Result } from "@/shared/result";

type Body = Record<string, any>;

export async function login(body: Body): Promise<Result<{ user: SessionUser }>> {
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (!email || !password) {
    return { ok: false, status: 400, error: "Email dan password wajib diisi." };
  }

  const row = await findCredentialsByEmail(email);
  if (!row || !(await bcrypt.compare(password, row.password_hash))) {
    return { ok: false, status: 401, error: "Email atau password tidak sesuai." };
  }

  const user: SessionUser = {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    phone: row.phone ? String(row.phone) : null,
    default_institution: row.default_institution ? String(row.default_institution) : null,
    role: row.role === "ADMIN" ? "ADMIN" : "VISITOR",
  };

  await setSessionCookie(user);
  return { ok: true, data: { user } };
}

export async function signup(body: Body): Promise<Result<{ user: SessionUser }>> {
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const phone = String(body.phone || "").trim();
  const password = String(body.password || "");

  if (!name || !email || password.length < 6) {
    return {
      ok: false,
      status: 400,
      error: "Nama, email, dan password (minimal 6 karakter) wajib diisi.",
    };
  }

  if (await emailExists(email)) {
    return {
      ok: false,
      status: 409,
      error: "Email sudah terdaftar. Silakan masuk menggunakan akun Anda.",
    };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const created = await insertVisitor({ name, email, phone, passwordHash });
  await claimGuestBookings(email, Number(created.id));

  const user: SessionUser = {
    id: Number(created.id),
    name: String(created.name),
    email: String(created.email),
    phone: created.phone ? String(created.phone) : null,
    default_institution: created.default_institution ? String(created.default_institution) : null,
    role: "VISITOR",
  };

  await setSessionCookie(user);
  return { ok: true, data: { user } };
}
