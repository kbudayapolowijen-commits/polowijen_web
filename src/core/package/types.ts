export type PriceType = "PER_PERSON" | "PER_GROUP";

/** Paket seperti yang tampil di situs publik. */
export interface PackageItem {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  facilities: string[];
  price_type: PriceType;
  price: number;
  min_pax: number;
  max_pax: number;
  image_webp: string;
}

/** Paket lengkap untuk pengelolaan admin. */
export interface AdminPackage extends PackageItem {
  is_active: boolean;
}
