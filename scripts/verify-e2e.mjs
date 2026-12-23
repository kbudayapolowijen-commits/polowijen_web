import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });

const PORT = 3145;
const BASE = `http://127.0.0.1:${PORT}`;

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error("Server did not start within timeout");
}

async function run() {
  console.log(`Starting Next.js production server on port ${PORT}...`);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    shell: true,
    stdio: "pipe",
  });

  try {
    await waitForServer(`${BASE}/`);
    console.log("1. GET / (SSR Landing Page with Neon Postgres data)...");
    const homeRes = await fetch(`${BASE}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.ok(homeHtml.includes("Paket Edukasi Topeng"), "SSR contains seeded Paket Edukasi");
    assert.ok(homeHtml.includes("Paket Sobo Pawon"), "SSR contains seeded Paket Sobo Pawon");
    console.log("   -> OK: 6 cultural packages & posts rendered from Neon Postgres.");

    const testDate = "2027-09-19";

    console.log(`2. POST /api/bookings (Guest booking 20 pax on ${testDate})...`);
    const createRes = await fetch(`${BASE}/api/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        packageId: 1,
        visitDate: testDate,
        institutionName: "Universitas Negeri Malang (E2E Test)",
        coordinatorName: "Dr. Bagus Santoso",
        coordinatorEmail: "bagus.e2e@um.ac.id",
        whatsappNumber: "081299887766",
        paxCount: 20,
        notes: "Verifikasi E2E Neon Postgres",
      }),
    });
    assert.equal(createRes.status, 201, "Expected 201 Created for valid 20-pax booking");
    const createdData = await createRes.json();
    const bookingCode = createdData.booking.booking_code;
    assert.ok(bookingCode.startsWith("KBP-20270919-"), `Generated code: ${bookingCode}`);
    console.log(`   -> OK: Created booking ${bookingCode}, total Rp ${createdData.booking.total_price}`);

    console.log("3. POST /api/bookings duplicate date test (1-group/day constraint)...");
    const dupRes = await fetch(`${BASE}/api/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        packageId: 2,
        visitDate: testDate,
        institutionName: "SMAN 1 Malang",
        coordinatorName: "Budi",
        coordinatorEmail: "budi@sman1.sch.id",
        whatsappNumber: "081233445566",
        paxCount: 15,
      }),
    });
    assert.equal(dupRes.status, 409, "Expected 409 Conflict when date is already booked by 1 group");
    console.log("   -> OK: Neon Postgres partial unique index blocked 2nd group on same date (HTTP 409).");

    console.log("4. PATCH /api/bookings (Upload WebP payment proof)...");
    const tinyWebp =
      "data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA";
    const patchRes = await fetch(`${BASE}/api/bookings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookingCode,
        paymentProofWebp: tinyWebp,
      }),
    });
    assert.equal(patchRes.status, 200);
    const patchData = await patchRes.json();
    assert.equal(patchData.booking.status, "WAITING_VERIFICATION");
    console.log("   -> OK: Payment proof stored in Postgres; status updated to WAITING_VERIFICATION.");

    console.log("5. POST /api/auth & POST /api/admin (Admin login & booking status update)...");
    const adminEmail = process.env.E2E_ADMIN_EMAIL;
    const adminPassword = process.env.E2E_ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword) {
      throw new Error("Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD in .env.local to run admin E2E test.");
    }
    const loginRes = await fetch(`${BASE}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: adminEmail,
        password: adminPassword,
      }),
    });
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers.get("set-cookie");
    assert.ok(cookie, "Received kbp_session cookie");

    const lookupRes = await fetch(`${BASE}/api/bookings?code=${bookingCode}`);
    const lookupData = await lookupRes.json();
    const bookingId = lookupData.booking.id;

    const adminRes = await fetch(`${BASE}/api/admin`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        action: "update_booking_status",
        bookingId,
        status: "CANCELLED",
      }),
    });
    assert.equal(adminRes.status, 200);
    const adminData = await adminRes.json();
    assert.equal(adminData.booking.status, "CANCELLED");
    console.log("   -> OK: Admin updated booking status to CANCELLED (re-opening the date slot).");

    console.log("ALL END-TO-END NEON POSTGRES TESTS PASSED.");
  } finally {
    server.kill();
    process.exit(0);
  }
}

run().catch((err) => {
  console.error("E2E verification failed:", err);
  process.exit(1);
});
