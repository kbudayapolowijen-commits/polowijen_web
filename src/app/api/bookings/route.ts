import { NextResponse } from "next/server";
import { sql } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { calculateTotalPrice, generateBookingCode, validatePaxCount } from "@/lib/booking-rules";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim().toUpperCase();

  if (code) {
    const rows = await sql`
      SELECT
        b.id,
        b.booking_code,
        b.visit_date::text AS visit_date,
        b.institution_name,
        b.coordinator_name,
        b.coordinator_email,
        b.whatsapp_number,
        b.pax_count,
        b.total_price,
        b.notes,
        b.payment_proof_webp,
        b.status,
        b.created_at,
        p.name AS package_name,
        p.slug AS package_slug,
        p.price_type,
        p.price AS unit_price
      FROM bookings b
      JOIN packages p ON p.id = b.package_id
      WHERE UPPER(b.booking_code) = ${code}
      LIMIT 1
    `;
    if (rows.length === 0) {
      return NextResponse.json({ error: "Kode booking tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ booking: rows[0] });
  }

  // Egress optimization: return only locked visit_date strings for availability calendar
  const lockedRows = await sql`
    SELECT visit_date::text AS visit_date, status
    FROM bookings
    WHERE status IN ('PENDING_PAYMENT', 'WAITING_VERIFICATION', 'CONFIRMED')
      AND visit_date >= CURRENT_DATE
    ORDER BY visit_date ASC
    LIMIT 365
  `;

  return NextResponse.json({
    bookedDates: lockedRows.map((r) => r.visit_date),
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const sessionUser = await getSessionUser();

    const packageId = Number(body.packageId);
    const visitDate = String(body.visitDate || "").trim();
    const institutionName = String(body.institutionName || "").trim();
    const coordinatorName = String(body.coordinatorName || sessionUser?.name || "").trim();
    const coordinatorEmail = String(body.coordinatorEmail || sessionUser?.email || "")
      .trim()
      .toLowerCase();
    const whatsappNumber = String(body.whatsappNumber || sessionUser?.phone || "").trim();
    const paxCount = Number(body.paxCount);
    const notes = body.notes ? String(body.notes).trim() : null;

    if (
      !packageId ||
      !/^\d{4}-\d{2}-\d{2}$/.test(visitDate) ||
      !institutionName ||
      !coordinatorName ||
      !coordinatorEmail ||
      !whatsappNumber
    ) {
      return NextResponse.json(
        { error: "Mohon lengkapi seluruh data rombongan, tanggal kunjungan, dan kontak koordinator." },
        { status: 400 }
      );
    }

    const pkgRows = await sql`
      SELECT id, name, price_type, price, min_pax, max_pax, is_active
      FROM packages
      WHERE id = ${packageId}
      LIMIT 1
    `;
    const pkg = pkgRows[0];
    if (!pkg || !pkg.is_active) {
      return NextResponse.json({ error: "Paket layanan budaya tidak tersedia." }, { status: 404 });
    }

    try {
      validatePaxCount(paxCount, Number(pkg.min_pax), Number(pkg.max_pax));
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Jumlah peserta harus 10-30 orang." },
        { status: 400 }
      );
    }

    const totalPrice = calculateTotalPrice(
      pkg.price_type,
      Number(pkg.price),
      paxCount,
      Number(pkg.min_pax),
      Number(pkg.max_pax)
    );

    const bookingCode = generateBookingCode(visitDate);

    try {
      const inserted = await sql`
        INSERT INTO bookings (
          booking_code,
          user_id,
          package_id,
          visit_date,
          institution_name,
          coordinator_name,
          coordinator_email,
          whatsapp_number,
          pax_count,
          total_price,
          notes,
          status
        ) VALUES (
          ${bookingCode},
          ${sessionUser?.id ?? null},
          ${packageId},
          ${visitDate},
          ${institutionName},
          ${coordinatorName},
          ${coordinatorEmail},
          ${whatsappNumber},
          ${paxCount},
          ${totalPrice},
          ${notes},
          'PENDING_PAYMENT'
        )
        RETURNING booking_code, visit_date::text AS visit_date, total_price, status
      `;

      return NextResponse.json({ booking: inserted[0] }, { status: 201 });
    } catch (dbErr: unknown) {
      const msg = dbErr instanceof Error ? dbErr.message : String(dbErr);
      if (msg.includes("uniq_active_visit_date") || msg.includes("23505")) {
        return NextResponse.json(
          {
            error:
              "Tanggal tersebut sudah dibooking grup lain. Kampung Budaya Polowijen hanya menerima 1 grup (10-30 orang) per hari demi kualitas kunjungan.",
          },
          { status: 409 }
        );
      }
      throw dbErr;
    }
  } catch (error) {
    console.error("Create booking error:", error);
    return NextResponse.json({ error: "Gagal memproses pemesanan kunjungan." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const bookingCode = String(body.bookingCode || "").trim().toUpperCase();
    const paymentProofWebp = String(body.paymentProofWebp || "");

    if (!bookingCode || !paymentProofWebp.startsWith("data:image/")) {
      return NextResponse.json(
        { error: "Kode booking dan gambar bukti pembayaran (WebP) wajib valid." },
        { status: 400 }
      );
    }

    if (paymentProofWebp.length > 250 * 1024) {
      return NextResponse.json(
        { error: "Ukuran bukti pembayaran terlalu besar. Gunakan kompresi otomatis di halaman." },
        { status: 413 }
      );
    }

    const updated = await sql`
      UPDATE bookings
      SET
        payment_proof_webp = ${paymentProofWebp},
        status = CASE WHEN status = 'CONFIRMED' THEN 'CONFIRMED' ELSE 'WAITING_VERIFICATION' END
      WHERE UPPER(booking_code) = ${bookingCode}
      RETURNING booking_code, status
    `;

    if (updated.length === 0) {
      return NextResponse.json({ error: "Kode booking tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ booking: updated[0] });
  } catch (error) {
    console.error("Upload payment proof error:", error);
    return NextResponse.json({ error: "Gagal mengunggah bukti pembayaran." }, { status: 500 });
  }
}
