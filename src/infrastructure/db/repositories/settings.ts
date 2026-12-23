import { sql } from "@/infrastructure/db/client";
import type { SiteSettings } from "@/core/booking/types";

export const OFFICIAL_QRIS_PATH = "/images/qris-polowijen.webp";

export const OFFICIAL_QRIS_META = {
  merchantName: "KAMPUNG BUDAYA POLOWIJEN, BLIMBING",
  nmid: "ID1025424403893",
  terminal: "A01",
} as const;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  bank_name: "Bank Jatim / BRI",
  bank_account: "0041-01-002938-50-7",
  bank_holder: "Pokdarwis Kampung Budaya Polowijen",
  whatsapp_number: "628155181303",
  whatsapp_label: "Ki Demang · 0815-5181-303",
  service_hours: "10.00 – 17.00 WIB",
  address: "Jl. Cakalang RT 3 RW 2, Polowijen, Blimbing, Kota Malang",
  dp_percent: 100,
  qris_image_webp: OFFICIAL_QRIS_PATH,
  qris_merchant_name: OFFICIAL_QRIS_META.merchantName,
  qris_nmid: OFFICIAL_QRIS_META.nmid,
};

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const rows = await sql`
      SELECT
        bank_name,
        bank_account,
        bank_holder,
        whatsapp_number,
        whatsapp_label,
        service_hours,
        address,
        dp_percent,
        qris_image_webp,
        qris_merchant_name,
        qris_nmid
      FROM site_settings
      WHERE id = 1
      LIMIT 1
    `;
    if (!rows[0]) return DEFAULT_SITE_SETTINGS;
    const row = rows[0] as Record<string, unknown>;
    return {
      bank_name: String(row.bank_name || DEFAULT_SITE_SETTINGS.bank_name),
      bank_account: String(row.bank_account || DEFAULT_SITE_SETTINGS.bank_account),
      bank_holder: String(row.bank_holder || DEFAULT_SITE_SETTINGS.bank_holder),
      whatsapp_number: String(row.whatsapp_number || DEFAULT_SITE_SETTINGS.whatsapp_number),
      whatsapp_label: String(row.whatsapp_label || DEFAULT_SITE_SETTINGS.whatsapp_label),
      service_hours: String(row.service_hours || DEFAULT_SITE_SETTINGS.service_hours),
      address: String(row.address || DEFAULT_SITE_SETTINGS.address),
      dp_percent: Number(row.dp_percent ?? DEFAULT_SITE_SETTINGS.dp_percent),
      qris_image_webp: row.qris_image_webp ? String(row.qris_image_webp) : OFFICIAL_QRIS_PATH,
      qris_merchant_name: String(row.qris_merchant_name || OFFICIAL_QRIS_META.merchantName),
      qris_nmid: String(row.qris_nmid || OFFICIAL_QRIS_META.nmid),
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function updateSiteSettings(input: SiteSettings): Promise<SiteSettings> {
  const rows = await sql`
    INSERT INTO site_settings (
      id,
      bank_name,
      bank_account,
      bank_holder,
      whatsapp_number,
      whatsapp_label,
      service_hours,
      address,
      dp_percent,
      qris_image_webp,
      qris_merchant_name,
      qris_nmid,
      updated_at
    )
    VALUES (
      1,
      ${input.bank_name},
      ${input.bank_account},
      ${input.bank_holder},
      ${input.whatsapp_number},
      ${input.whatsapp_label},
      ${input.service_hours},
      ${input.address},
      ${input.dp_percent},
      ${input.qris_image_webp},
      ${input.qris_merchant_name},
      ${input.qris_nmid},
      NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      bank_name = EXCLUDED.bank_name,
      bank_account = EXCLUDED.bank_account,
      bank_holder = EXCLUDED.bank_holder,
      whatsapp_number = EXCLUDED.whatsapp_number,
      whatsapp_label = EXCLUDED.whatsapp_label,
      service_hours = EXCLUDED.service_hours,
      address = EXCLUDED.address,
      dp_percent = EXCLUDED.dp_percent,
      qris_image_webp = EXCLUDED.qris_image_webp,
      qris_merchant_name = EXCLUDED.qris_merchant_name,
      qris_nmid = EXCLUDED.qris_nmid,
      updated_at = NOW()
    RETURNING
      bank_name,
      bank_account,
      bank_holder,
      whatsapp_number,
      whatsapp_label,
      service_hours,
      address,
      dp_percent,
      qris_image_webp,
      qris_merchant_name,
      qris_nmid
  `;
  return rows[0] as unknown as SiteSettings;
}
