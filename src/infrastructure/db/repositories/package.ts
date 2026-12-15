import { sql } from "@/infrastructure/db/client";
import type { AdminPackage, PackageItem, PriceType } from "@/core/package/types";

export interface PackageInput {
  id: number | null;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  facilities: string[];
  priceType: PriceType;
  price: number;
  minPax: number;
  maxPax: number;
  imageWebp: string;
}

export async function listPackages(): Promise<AdminPackage[]> {
  const rows = await sql`SELECT * FROM packages ORDER BY id ASC`;
  return rows as unknown as AdminPackage[];
}

export async function listActivePackages(): Promise<PackageItem[]> {
  const rows = await sql`
    SELECT id, slug, name, tagline, description, facilities, price_type, price, min_pax, max_pax, image_webp
    FROM packages
    WHERE is_active = TRUE
    ORDER BY
      CASE slug
        WHEN 'paket-sambang-kampung' THEN 1
        WHEN 'paket-sobo-pawon' THEN 2
        WHEN 'paket-medoyoh' THEN 3
        WHEN 'paket-selamatan-metri' THEN 4
        WHEN 'paket-hasta-karya' THEN 5
        ELSE id + 100
      END ASC
  `;
  return rows as unknown as PackageItem[];
}

export async function getPackageBySlug(slug: string): Promise<PackageItem | undefined> {
  const rows = await sql`
    SELECT id, slug, name, tagline, description, facilities, price_type, price, min_pax, max_pax, image_webp
    FROM packages
    WHERE slug = ${slug} AND is_active = TRUE
    LIMIT 1
  `;
  return rows[0] as unknown as PackageItem | undefined;
}

export async function getPackageById(id: number) {
  const rows = await sql`
    SELECT id, slug, name, price_type, price, min_pax, max_pax, is_active
    FROM packages
    WHERE id = ${id}
    LIMIT 1
  `;
  return rows[0] as
    | { id: number; slug: string; name: string; price_type: string; price: number; min_pax: number; max_pax: number; is_active: boolean }
    | undefined;
}

export async function savePackage(input: PackageInput) {
  if (input.id) {
    const rows = await sql`
      UPDATE packages
      SET
        name = ${input.name},
        slug = ${input.slug},
        tagline = ${input.tagline},
        description = ${input.description},
        facilities = ${input.facilities},
        price_type = ${input.priceType},
        price = ${input.price},
        min_pax = ${input.minPax},
        max_pax = ${input.maxPax},
        image_webp = ${input.imageWebp}
      WHERE id = ${input.id}
      RETURNING *
    `;
    return rows[0];
  }

  const rows = await sql`
    INSERT INTO packages (slug, name, tagline, description, facilities, price_type, price, min_pax, max_pax, image_webp)
    VALUES (${input.slug}, ${input.name}, ${input.tagline}, ${input.description}, ${input.facilities}, ${input.priceType}, ${input.price}, ${input.minPax}, ${input.maxPax}, ${input.imageWebp})
    RETURNING *
  `;
  return rows[0];
}

export async function setPackageActive(id: number, isActive: boolean) {
  const rows = await sql`
    UPDATE packages SET is_active = ${isActive} WHERE id = ${id} RETURNING id, is_active
  `;
  return rows[0];
}

export async function countPackageBookings(id: number): Promise<number> {
  const rows = await sql`
    SELECT COUNT(*)::int AS total FROM bookings WHERE package_id = ${id}
  `;
  return Number((rows[0] as { total: number })?.total ?? 0);
}

export async function deletePackage(id: number) {
  await sql`DELETE FROM packages WHERE id = ${id}`;
}
