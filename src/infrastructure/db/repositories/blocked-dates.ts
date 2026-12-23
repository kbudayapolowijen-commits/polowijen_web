import { sql } from "@/infrastructure/db/client";
import type { BlockedDateItem } from "@/core/booking/types";

export async function listBlockedDates(): Promise<BlockedDateItem[]> {
  try {
    const rows = await sql`
      SELECT
        id,
        blocked_date::text AS blocked_date,
        reason,
        created_by,
        created_at::text AS created_at
      FROM blocked_dates
      ORDER BY blocked_date ASC
    `;
    return rows as unknown as BlockedDateItem[];
  } catch {
    return [];
  }
}

export async function getBlockedDate(dateStr: string): Promise<BlockedDateItem | null> {
  try {
    const rows = await sql`
      SELECT
        id,
        blocked_date::text AS blocked_date,
        reason,
        created_by,
        created_at::text AS created_at
      FROM blocked_dates
      WHERE blocked_date = ${dateStr}
      LIMIT 1
    `;
    return (rows[0] as unknown as BlockedDateItem) ?? null;
  } catch {
    return null;
  }
}

export async function addBlockedDate(
  blockedDate: string,
  reason: string,
  createdBy: string | null
): Promise<BlockedDateItem> {
  const rows = await sql`
    INSERT INTO blocked_dates (blocked_date, reason, created_by)
    VALUES (${blockedDate}, ${reason}, ${createdBy})
    ON CONFLICT (blocked_date) DO UPDATE SET
      reason = EXCLUDED.reason,
      created_by = EXCLUDED.created_by
    RETURNING id, blocked_date::text AS blocked_date, reason, created_by, created_at::text AS created_at
  `;
  return rows[0] as unknown as BlockedDateItem;
}

export async function removeBlockedDate(id: number): Promise<void> {
  await sql`DELETE FROM blocked_dates WHERE id = ${id}`;
}
