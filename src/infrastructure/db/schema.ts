import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    phone: text("phone"),
    defaultInstitution: text("default_institution"),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("VISITOR"), // VISITOR | ADMIN
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check("users_role_check", sql`${table.role} IN ('VISITOR', 'ADMIN')`),
  ]
);

export const packages = pgTable(
  "packages",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    tagline: text("tagline").notNull(),
    description: text("description").notNull(),
    facilities: text("facilities").array().notNull(),
    priceType: text("price_type").notNull(), // PER_PERSON | PER_GROUP
    price: integer("price").notNull(),
    minPax: integer("min_pax").notNull().default(10),
    maxPax: integer("max_pax").notNull().default(30),
    imageWebp: text("image_webp").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check("packages_price_type_check", sql`${table.priceType} IN ('PER_PERSON', 'PER_GROUP')`),
  ]
);

export const bookings = pgTable(
  "bookings",
  {
    id: serial("id").primaryKey(),
    bookingCode: text("booking_code").notNull().unique(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    packageId: integer("package_id")
      .notNull()
      .references(() => packages.id, { onDelete: "restrict" }),
    visitDate: date("visit_date", { mode: "string" }).notNull(),
    visitTime: text("visit_time").notNull().default("10:00"),
    institutionName: text("institution_name").notNull(),
    coordinatorName: text("coordinator_name").notNull(),
    coordinatorEmail: text("coordinator_email").notNull(),
    whatsappNumber: text("whatsapp_number").notNull(),
    paxCount: integer("pax_count").notNull(),
    totalPrice: integer("total_price").notNull(),
    dpAmount: integer("dp_amount").default(0).notNull(),
    paymentMethod: text("payment_method").notNull().default("BANK_TRANSFER"),
    notes: text("notes"),
    adminNotes: text("admin_notes"),
    guideName: text("guide_name"),
    source: text("source").notNull().default("WEB"), // WEB | ADMIN
    // ponytail: stored as <80KB WebP data URI in Postgres for $0 stack; move to R2/Blob if DB > 400MB
    paymentProofWebp: text("payment_proof_webp"),
    paymentHoldExpiresAt: timestamp("payment_hold_expires_at", { withTimezone: true }),
    paymentHoldStartedAt: timestamp("payment_hold_started_at", { withTimezone: true }),
    refundRequestedAt: timestamp("refund_requested_at", { withTimezone: true }),
    refundResolvedAt: timestamp("refund_resolved_at", { withTimezone: true }),
    refundAmount: integer("refund_amount"),
    refundNote: text("refund_note"),
    status: text("status").notNull().default("PENDING_PAYMENT"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check("bookings_pax_range_check", sql`${table.paxCount} BETWEEN 1 AND 30`),
    check(
      "bookings_status_check",
      sql`${table.status} IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'PAYMENT_REVIEW', 'PARTIAL_PAYMENT', 'PARTIAL_HOLD', 'CONFIRMED', 'COMPLETED', 'CANCELLED')`
    ),
    check("bookings_source_check", sql`${table.source} IN ('WEB', 'ADMIN')`),
    check("bookings_payment_method_check", sql`${table.paymentMethod} IN ('BANK_TRANSFER', 'QRIS')`),
    uniqueIndex("uniq_active_visit_date")
      .on(table.visitDate)
      .where(
        sql`${table.status} IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'PARTIAL_HOLD', 'CONFIRMED', 'COMPLETED')`
      ),
  ]
);

export const paymentProofs = pgTable(
  "payment_proofs",
  {
    id: serial("id").primaryKey(),
    bookingId: integer("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
    imageData: text("image_data").notNull(),
    imageSha256: text("image_sha256").notNull(),
    detectedAmount: integer("detected_amount"),
    ocrConfidence: integer("ocr_confidence"),
    confirmedAmount: integer("confirmed_amount"),
    verificationStatus: text("verification_status").notNull(),
    verificationReason: text("verification_reason").notNull(),
    extractedText: text("extracted_text"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("uniq_booking_payment_image").on(table.bookingId, table.imageSha256),
    uniqueIndex("uniq_payment_image_global").on(table.imageSha256).where(sql`${table.imageSha256} NOT LIKE 'legacy-%'`),
    check("payment_proofs_confirmed_amount_check", sql`${table.confirmedAmount} IS NULL OR ${table.confirmedAmount} >= 0`),
  ]
);

export const posts = pgTable(
  "posts",
  {
    id: serial("id").primaryKey(),
    category: text("category").notNull(), // NEWS | EVENT | GALLERY
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    content: text("content").notNull(),
    eventDate: date("event_date", { mode: "string" }),
    imageWebp: text("image_webp").notNull(),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check("posts_category_check", sql`${table.category} IN ('NEWS', 'EVENT', 'GALLERY')`),
  ]
);

export const blockedDates = pgTable("blocked_dates", {
  id: serial("id").primaryKey(),
  blockedDate: date("blocked_date", { mode: "string" }).notNull().unique(),
  reason: text("reason").notNull(),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const siteSettings = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  bankName: text("bank_name").notNull(),
  bankAccount: text("bank_account").notNull(),
  bankHolder: text("bank_holder").notNull(),
  whatsappNumber: text("whatsapp_number").notNull(),
  whatsappLabel: text("whatsapp_label").notNull(),
  serviceHours: text("service_hours").notNull(),
  address: text("address").notNull(),
  dpPercent: integer("dp_percent").notNull().default(100),
  qrisImageWebp: text("qris_image_webp"),
  qrisMerchantName: text("qris_merchant_name").notNull().default("KAMPUNG BUDAYA POLOWIJEN, BLIMBING"),
  qrisNmid: text("qris_nmid").notNull().default("ID1025424403893"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
