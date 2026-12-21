export type BookingStatus =
  | "PENDING_PAYMENT"
  | "WAITING_VERIFICATION"
  | "PAYMENT_REVIEW"
  | "PARTIAL_PAYMENT"
  | "PARTIAL_HOLD"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED";

export type BookingSource = "WEB" | "ADMIN";

export type PaymentMethod = "BANK_TRANSFER" | "QRIS";

/** Status yang menahan kuota satu grup per hari. */
export const ACTIVE_STATUSES: string[] = [
  "PENDING_PAYMENT",
  "WAITING_VERIFICATION",
  "PARTIAL_HOLD",
  "CONFIRMED",
  "COMPLETED",
];

/** Reservasi lengkap dengan data paket, dipakai layar admin. */
export interface AdminBooking {
  id: number;
  booking_code: string;
  visit_date: string;
  visit_time: string;
  institution_name: string;
  coordinator_name: string;
  coordinator_email: string;
  whatsapp_number: string;
  pax_count: number;
  total_price: number;
  dp_amount: number;
  payment_method: string;
  notes: string | null;
  admin_notes: string | null;
  guide_name: string | null;
  source: string;
  has_payment_proof: boolean;
  payment_hold_expires_at?: string | null;
  refund_requested_at?: string | null;
  refund_resolved_at?: string | null;
  refund_amount?: number | null;
  refund_note?: string | null;
  status: string;
  created_at: string;
  package_name: string;
  package_slug: string;
  price_type: string;
  unit_price: number;
  min_pax: number;
  max_pax: number;
  facilities: string[];
}

/** Ringkasan reservasi milik satu pengunjung. */
export interface UserBooking {
  id: number;
  booking_code: string;
  visit_date: string;
  visit_time: string;
  institution_name: string;
  pax_count: number;
  total_price: number;
  dp_amount: number;
  payment_method: string;
  status: string;
  package_name: string;
  package_slug: string;
  price_type: string;
  guide_name: string | null;
  has_payment_proof: boolean;
  payment_hold_expires_at?: string | null;
  refund_requested_at?: string | null;
  refund_resolved_at?: string | null;
  notes: string | null;
  whatsapp_number: string;
  created_at: string;
}

/** Detail satu reservasi untuk halaman e-ticket dan API publik. */
export interface BookingDetail {
  id: number;
  user_id: number | null;
  booking_code: string;
  visit_date: string;
  visit_time: string;
  institution_name: string;
  coordinator_name: string;
  coordinator_email: string;
  whatsapp_number: string;
  pax_count: number;
  total_price: number;
  dp_amount: number;
  payment_method: string;
  notes: string | null;
  guide_name: string | null;
  payment_proof_webp: string | null;
  payment_hold_expires_at?: string | null;
  refund_requested_at?: string | null;
  refund_resolved_at?: string | null;
  status: string;
  created_at: string;
  package_name: string;
  package_slug: string;
  price_type: string;
  unit_price: number;
}

export interface BookingCounts {
  bookings: number;
  pending: number;
  packages: number;
  posts: number;
}

export interface NewBookingInput {
  bookingCode: string;
  userId: number | null;
  packageId: number;
  visitDate: string;
  visitTime?: string;
  institutionName: string;
  coordinatorName: string;
  coordinatorEmail: string;
  whatsappNumber: string;
  paxCount: number;
  totalPrice: number;
  dpAmount?: number;
  paymentMethod?: PaymentMethod;
  paymentProofWebp?: string | null;
  notes: string | null;
  adminNotes?: string | null;
  guideName?: string | null;
  source?: BookingSource;
  status?: BookingStatus;
}

export interface BlockedDateItem {
  id: number;
  blocked_date: string;
  reason: string;
  created_by: string | null;
  created_at: string;
}

export interface SiteSettings {
  bank_name: string;
  bank_account: string;
  bank_holder: string;
  whatsapp_number: string;
  whatsapp_label: string;
  service_hours: string;
  address: string;
  dp_percent: number;
  qris_image_webp: string | null;
  qris_merchant_name: string;
  qris_nmid: string;
}

export interface PaymentProofRecord {
  id: number;
  booking_id: number;
  detected_amount: number | null;
  ocr_confidence: number | null;
  confirmed_amount: number | null;
  verification_status: string;
  verification_reason: string;
  created_at: string;
  confirmed_at: string | null;
}
