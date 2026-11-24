import { NextResponse } from "next/server";
import { getSessionUser } from "@/infrastructure/auth/session";
import {
  removePackage,
  removePost,
  togglePackage,
  updateBookingStatus,
  upsertPackage,
  upsertPost,
} from "@/application/admin/manage-content";
import type { Result } from "@/shared/result";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Akses ditolak. Khusus Admin Pengelola." }, { status: 403 });
    }

    const body = await request.json();
    const handlers: Record<string, (body: Record<string, any>) => Promise<Result<unknown>>> = {
      update_booking_status: updateBookingStatus,
      upsert_package: upsertPackage,
      toggle_package: togglePackage,
      delete_package: removePackage,
      upsert_post: upsertPost,
      delete_post: removePost,
    };

    const handler = handlers[String(body.action)];
    if (!handler) {
      return NextResponse.json({ error: "Aksi admin tidak valid." }, { status: 400 });
    }

    const result = await handler(body);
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
