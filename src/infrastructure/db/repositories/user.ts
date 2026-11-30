import { sql } from "@/infrastructure/db/client";
import type { UserProfile } from "@/core/user/types";

export interface UserCredentials {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  default_institution: string | null;
  password_hash: string;
  role: string;
}

export interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: "ADMIN" | "VISITOR";
  created_at: string;
}

export async function findCredentialsByEmail(email: string): Promise<UserCredentials | undefined> {
  const rows = await sql`
    SELECT id, name, email, phone, default_institution, password_hash, role
    FROM users
    WHERE LOWER(email) = ${email}
    LIMIT 1
  `;
  return rows[0] as UserCredentials | undefined;
}

export async function getUserProfileById(id: number): Promise<UserProfile | null> {
  const rows = await sql`
    SELECT
      id,
      name,
      email,
      phone,
      default_institution,
      role,
      created_at::text AS created_at
    FROM users
    WHERE id = ${id}
    LIMIT 1
  `;
  const r = rows[0] as Record<string, unknown> | undefined;
  if (!r) return null;
  return {
    id: Number(r.id),
    name: String(r.name),
    email: String(r.email),
    phone: r.phone ? String(r.phone) : null,
    default_institution: r.default_institution ? String(r.default_institution) : null,
    role: r.role === "ADMIN" ? "ADMIN" : "VISITOR",
    created_at: String(r.created_at),
  };
}

export async function getUserAuthHashById(id: number): Promise<string | null> {
  const rows = await sql`SELECT password_hash FROM users WHERE id = ${id} LIMIT 1`;
  const row = rows[0] as { password_hash?: string } | undefined;
  return row?.password_hash ? String(row.password_hash) : null;
}

export async function updateUserProfile(
  id: number,
  input: { name: string; phone: string | null; default_institution: string | null }
): Promise<UserProfile | null> {
  const rows = await sql`
    UPDATE users
    SET
      name = ${input.name},
      phone = ${input.phone},
      default_institution = ${input.default_institution}
    WHERE id = ${id}
    RETURNING id, name, email, phone, default_institution, role, created_at::text AS created_at
  `;
  const r = rows[0] as Record<string, unknown> | undefined;
  if (!r) return null;
  return {
    id: Number(r.id),
    name: String(r.name),
    email: String(r.email),
    phone: r.phone ? String(r.phone) : null,
    default_institution: r.default_institution ? String(r.default_institution) : null,
    role: r.role === "ADMIN" ? "ADMIN" : "VISITOR",
    created_at: String(r.created_at),
  };
}

export async function emailExists(email: string): Promise<boolean> {
  const rows = await sql`SELECT id FROM users WHERE LOWER(email) = ${email} LIMIT 1`;
  return rows.length > 0;
}

export async function insertVisitor(input: {
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
}) {
  const rows = await sql`
    INSERT INTO users (name, email, phone, password_hash, role)
    VALUES (${input.name}, ${input.email}, ${input.phone || null}, ${input.passwordHash}, 'VISITOR')
    RETURNING id, name, email, phone, default_institution, role
  `;
  return rows[0];
}

export async function createStaffUser(input: {
  name: string;
  email: string;
  phone: string | null;
  passwordHash: string;
  role: "ADMIN" | "VISITOR";
}) {
  const rows = await sql`
    INSERT INTO users (name, email, phone, password_hash, role)
    VALUES (${input.name}, ${input.email}, ${input.phone}, ${input.passwordHash}, ${input.role})
    RETURNING id, name, email, phone, role, created_at::text AS created_at
  `;
  return rows[0] as unknown as AdminUserRow;
}

export async function updateUserRole(id: number, role: "ADMIN" | "VISITOR") {
  const rows = await sql`
    UPDATE users SET role = ${role} WHERE id = ${id}
    RETURNING id, name, email, phone, role
  `;
  return rows[0];
}

export async function updateUserPassword(id: number, passwordHash: string) {
  const rows = await sql`
    UPDATE users SET password_hash = ${passwordHash} WHERE id = ${id}
    RETURNING id, email
  `;
  return rows[0];
}

export async function countAdmins(): Promise<number> {
  const rows = await sql`SELECT COUNT(*)::int AS total FROM users WHERE role = 'ADMIN'`;
  return Number((rows[0] as { total: number })?.total ?? 0);
}

/** Auto-claim reservasi tamu yang dibuat dengan email sama. */
export async function claimGuestBookings(email: string, userId: number) {
  await sql`
    UPDATE bookings
    SET user_id = ${userId}
    WHERE LOWER(coordinator_email) = ${email} AND user_id IS NULL
  `;
}

export async function listStaff(): Promise<AdminUserRow[]> {
  const rows = await sql`
    SELECT id, name, email, phone, role, created_at::text AS created_at
    FROM users
    ORDER BY role ASC, id ASC
  `;
  return rows as unknown as AdminUserRow[];
}
