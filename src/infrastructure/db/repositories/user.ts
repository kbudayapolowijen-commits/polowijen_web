import { sql } from "@/infrastructure/db/client";

export interface UserCredentials {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  password_hash: string;
  role: string;
}

export async function findCredentialsByEmail(email: string): Promise<UserCredentials | undefined> {
  const rows = await sql`
    SELECT id, name, email, phone, password_hash, role
    FROM users
    WHERE LOWER(email) = ${email}
    LIMIT 1
  `;
  return rows[0] as UserCredentials | undefined;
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
    RETURNING id, name, email, phone, role
  `;
  return rows[0];
}

/** Auto-claim reservasi tamu yang dibuat dengan email sama. */
export async function claimGuestBookings(email: string, userId: number) {
  await sql`
    UPDATE bookings
    SET user_id = ${userId}
    WHERE LOWER(coordinator_email) = ${email} AND user_id IS NULL
  `;
}

export async function listStaff() {
  const rows = await sql`SELECT name, email, role FROM users ORDER BY role DESC, id ASC`;
  return rows as unknown as { name: string; email: string; role: string }[];
}
