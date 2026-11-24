export type BookingStatus =
  | "PENDING_PAYMENT"
  | "WAITING_VERIFICATION"
  | "CONFIRMED"
  | "CANCELLED";

/** Status yang menahan kuota satu grup per hari. */
export const ACTIVE_STATUSES: string[] = [
  "PENDING_PAYMENT",
  "WAITING_VERIFICATION",
  "CONFIRMED",
];

/** Reservasi lengkap dengan data paket, dipakai layar admin. */
export interface AdminBooking {
  id: number;
  booking_code: string;
  visit_date: string;
  institution_name: string;
  coordinator_name: string;
  coordinator_email: string;
  whatsapp_number: string;
  pax_count: number;
  total_price: number;
  notes: string | null;
  payment_proof_webp: string | null;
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
  institution_name: string;
  pax_count: number;
  total_price: number;
  status: string;
  package_name: string;
}

/** Detail satu reservasi untuk halaman e-ticket dan API publik. */
export interface BookingDetail {
  id: number;
  booking_code: string;
  visit_date: string;
  institution_name: string;
  coordinator_name: string;
  coordinator_email: string;
  whatsapp_number: string;
  pax_count: number;
  total_price: number;
  notes: string | null;
  payment_proof_webp: string | null;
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
  institutionName: string;
  coordinatorName: string;
  coordinatorEmail: string;
  whatsappNumber: string;
  paxCount: number;
  totalPrice: number;
  notes: string | null;
}
