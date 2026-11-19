import { NextResponse } from "next/server";
import { sql } from "@/db";
import { getSessionUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Akses ditolak. Khusus Admin Pengelola." }, { status: 403 });
    }

    const body = await request.json();
    const { action } = body;

    // 1. Update Booking Status (Approve -> CONFIRMED, Reject -> CANCELLED opens date)
    if (action === "update_booking_status") {
      const bookingId = Number(body.bookingId);
      const status = String(body.status || "");
      if (
        !bookingId ||
        !["PENDING_PAYMENT", "WAITING_VERIFICATION", "CONFIRMED", "CANCELLED"].includes(status)
      ) {
        return NextResponse.json({ error: "Data status pesanan tidak valid." }, { status: 400 });
      }

      const updated = await sql`
        UPDATE bookings
        SET status = ${status}
        WHERE id = ${bookingId}
        RETURNING id, booking_code, status, visit_date::text AS visit_date
      `;
      return NextResponse.json({ booking: updated[0] });
    }

    // 2. CRUD Paket Layanan Budaya (Mixed Pricing: PER_PERSON | PER_GROUP)
    if (action === "upsert_package") {
      const id = body.id ? Number(body.id) : null;
      const name = String(body.name || "").trim();
      const slug =
        String(body.slug || name)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") || `paket-${Date.now()}`;
      const tagline = String(body.tagline || "").trim();
      const description = String(body.description || "").trim();
      const priceType = body.priceType === "PER_GROUP" ? "PER_GROUP" : "PER_PERSON";
      const price = Number(body.price || 0);
      const minPax = Number(body.minPax || 10);
      const maxPax = Number(body.maxPax || 30);
      const facilities = Array.isArray(body.facilities)
        ? body.facilities.map((f: unknown) => String(f).trim()).filter(Boolean)
        : String(body.facilities || "")
            .split("\n")
            .map((f) => f.trim())
            .filter(Boolean);
      const imageWebp =
        String(body.imageWebp || "").trim() ||
        "https://images.unsplash.com/photo-1584810359583-96fc3448beaa?auto=format&fit=crop&w=1000&q=80";

      if (!name || !tagline || !description || price <= 0) {
        return NextResponse.json(
          { error: "Nama, tagline, deskripsi, dan harga paket wajib diisi." },
          { status: 400 }
        );
      }

      if (id) {
        const updated = await sql`
          UPDATE packages
          SET
            name = ${name},
            slug = ${slug},
            tagline = ${tagline},
            description = ${description},
            facilities = ${facilities},
            price_type = ${priceType},
            price = ${price},
            min_pax = ${minPax},
            max_pax = ${maxPax},
            image_webp = ${imageWebp}
          WHERE id = ${id}
          RETURNING *
        `;
        return NextResponse.json({ package: updated[0] });
      } else {
        const inserted = await sql`
          INSERT INTO packages (slug, name, tagline, description, facilities, price_type, price, min_pax, max_pax, image_webp)
          VALUES (${slug}, ${name}, ${tagline}, ${description}, ${facilities}, ${priceType}, ${price}, ${minPax}, ${maxPax}, ${imageWebp})
          RETURNING *
        `;
        return NextResponse.json({ package: inserted[0] });
      }
    }

    if (action === "toggle_package") {
      const id = Number(body.id);
      const isActive = Boolean(body.isActive);
      const updated = await sql`
        UPDATE packages SET is_active = ${isActive} WHERE id = ${id} RETURNING id, is_active
      `;
      return NextResponse.json({ package: updated[0] });
    }

    if (action === "delete_package") {
      const id = Number(body.id);
      await sql`DELETE FROM packages WHERE id = ${id}`;
      return NextResponse.json({ ok: true });
    }

    // 3. CRUD Berita Budaya, Event, & Galeri Kegiatan
    if (action === "upsert_post") {
      const id = body.id ? Number(body.id) : null;
      const category = ["NEWS", "EVENT", "GALLERY"].includes(body.category)
        ? body.category
        : "NEWS";
      const title = String(body.title || "").trim();
      const slug =
        String(body.slug || title)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") + (id ? "" : `-${Date.now().toString(36)}`);
      const content = String(body.content || "").trim();
      const eventDate = body.eventDate ? String(body.eventDate).trim() : null;
      const imageWebp =
        String(body.imageWebp || "").trim() ||
        "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1000&q=80";

      if (!title || !content) {
        return NextResponse.json(
          { error: "Judul dan isi konten budaya wajib diisi." },
          { status: 400 }
        );
      }

      if (id) {
        const updated = await sql`
          UPDATE posts
          SET
            category = ${category},
            title = ${title},
            content = ${content},
            event_date = ${eventDate},
            image_webp = ${imageWebp}
          WHERE id = ${id}
          RETURNING *
        `;
        return NextResponse.json({ post: updated[0] });
      } else {
        const inserted = await sql`
          INSERT INTO posts (category, title, slug, content, event_date, image_webp)
          VALUES (${category}, ${title}, ${slug}, ${content}, ${eventDate}, ${imageWebp})
          RETURNING *
        `;
        return NextResponse.json({ post: inserted[0] });
      }
    }

    if (action === "delete_post") {
      const id = Number(body.id);
      await sql`DELETE FROM posts WHERE id = ${id}`;
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Aksi admin tidak valid." }, { status: 400 });
  } catch (error) {
    console.error("Admin API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal memproses aksi admin." },
      { status: 500 }
    );
  }
}
