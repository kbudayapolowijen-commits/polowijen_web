import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { SessionUser } from "@/core/user/types";

const COOKIE_NAME = "kbp_session";
// ponytail: fallback secret derived from DATABASE_URL for zero-config $0 deploy; set AUTH_SECRET in prod if rotating
const getSecret = () =>
  new TextEncoder().encode(
    process.env.AUTH_SECRET || process.env.DATABASE_URL || "kbp-polowijen-secret-key-2026"
  );

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return {
      id: Number(payload.id),
      name: String(payload.name),
      email: String(payload.email),
      phone: payload.phone ? String(payload.phone) : null,
      default_institution: payload.default_institution ? String(payload.default_institution) : null,
      role: payload.role === "ADMIN" ? "ADMIN" : "VISITOR",
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(user: SessionUser) {
  const token = await createSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
