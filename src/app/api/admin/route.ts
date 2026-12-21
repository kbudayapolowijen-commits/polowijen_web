import { NextResponse } from "next/server";
import { getSessionUser } from "@/infrastructure/auth/session";
import type { SessionUser } from "@/core/user/types";
import {
  addBlockedDateAction,
  createManualBooking,
  createStaffAction,
  removeBlockedDateAction,
  removePackage,
  removePost,
  resetUserPasswordAction,
  saveSiteSettingsAction,
  togglePackage,
  togglePost,
  updateBookingOps,
  updateBookingStatus,
  updateUserRoleAction,
  confirmPaymentProofAction,
  resolvePaymentRefundAction,
  upsertPackage,
  upsertPost,
} from "@/application/admin/manage-content";
import type { Result } from "@/shared/result";

type Handler = (body: Record<string, any>, actor: SessionUser) => Promise<Result<unknown>>;

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Akses ditolak. Khusus Admin Pengelola." }, { status: 403 });
    }

    const body = await request.json();
    const handlers: Record<string, Handler> = {
      update_booking_status: (b) => updateBookingStatus(b),
      update_booking_ops: (b) => updateBookingOps(b),
      confirm_payment_proof: (b) => confirmPaymentProofAction(b),
      resolve_payment_refund: (b) => resolvePaymentRefundAction(b),
      create_manual_booking: (b) => createManualBooking(b),
      add_blocked_date: addBlockedDateAction,
      remove_blocked_date: (b) => removeBlockedDateAction(b),
      upsert_package: (b) => upsertPackage(b),
      toggle_package: (b) => togglePackage(b),
      delete_package: (b) => removePackage(b),
      upsert_post: (b) => upsertPost(b),
      toggle_post: (b) => togglePost(b),
      delete_post: (b) => removePost(b),
      save_settings: (b) => saveSiteSettingsAction(b),
      create_staff: (b) => createStaffAction(b),
      update_user_role: updateUserRoleAction,
      reset_user_password: (b) => resetUserPasswordAction(b),
    };

    const handler = handlers[String(body.action)];
    if (!handler) {
      return NextResponse.json({ error: "Aksi admin tidak valid." }, { status: 400 });
    }

    const result = await handler(body, user);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.data);
  } catch (error) {
    console.error("Admin API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memproses aksi admin." },
      { status: 500 }
    );
  }
}
