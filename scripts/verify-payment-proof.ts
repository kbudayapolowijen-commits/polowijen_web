import assert from "node:assert/strict";
import sharp from "sharp";
import { decodePaymentImage, inspectPaymentImage, inspectPaymentText } from "../src/application/booking/payment-verification";
import type { SiteSettings } from "../src/core/booking/types";

const settings: SiteSettings = {
  bank_name: "Bank Jatim", bank_account: "004101002938507",
  bank_holder: "Pokdarwis Kampung Budaya Polowijen",
  whatsapp_number: "628155181303", whatsapp_label: "Admin", service_hours: "10.00–17.00",
  address: "Malang", dp_percent: 100, qris_image_webp: "/qris.webp",
  qris_merchant_name: "KAMPUNG BUDAYA POLOWIJEN, BLIMBING", qris_nmid: "ID1025424403893",
};
const total = 1_000_000;
const receipt = `QRIS\n${settings.qris_merchant_name}\nNMID: ${settings.qris_nmid}\nTOTAL PEMBAYARAN Rp1.000.000\nSTATUS: BERHASIL`;

assert.equal(inspectPaymentText(receipt, 90, "QRIS", settings, total).verdict, "cocok");
assert.equal(inspectPaymentText(receipt.replace(settings.qris_nmid, "ID9999999999999"), 90, "QRIS", settings, total).verdict, "tidak cocok");
assert.equal(inspectPaymentText(receipt.replace(/NMID: [A-Z0-9]+/, ""), 90, "QRIS", settings, total).verdict, "unggah ulang");
assert.equal(inspectPaymentText(receipt.replace(settings.qris_merchant_name, "PEMBAYARAN QRIS"), 90, "QRIS", settings, total).verdict, "unggah ulang");
assert.equal(inspectPaymentText(receipt.replace("Rp1.000.000", "Rp100.000"), 90, "QRIS", settings, total).detectedAmount, 100_000);
assert.equal(inspectPaymentText(receipt.replace("Rp1.000.000", "Rp1.200.000"), 90, "QRIS", settings, total).verdict, "unggah ulang");
assert.equal(inspectPaymentText(receipt.replace("BERHASIL", "GAGAL"), 90, "QRIS", settings, total).verdict, "unggah ulang");
assert.equal(inspectPaymentText(receipt, 30, "QRIS", settings, total).verdict, "perlu ditinjau");
const bankReceipt = `TRANSFER BERHASIL\n${settings.bank_holder}\nREKENING: ****8507\nTOTAL Rp1.000.000`;
assert.equal(inspectPaymentText(bankReceipt, 90, "BANK_TRANSFER", settings, total).verdict, "perlu ditinjau");
assert.equal(inspectPaymentText(bankReceipt.replace("****8507", settings.bank_account), 90,
  "BANK_TRANSFER", settings, total).verdict, "cocok");

const svg = `<svg width="1300" height="750" xmlns="http://www.w3.org/2000/svg">
<rect width="100%" height="100%" fill="white"/>
${receipt.split("\n").map((line, index) => `<text x="60" y="${110 + index * 95}" font-size="48" fill="black" font-family="Arial">${line}</text>`).join("")}
</svg>`;
async function main() {
  const image = await sharp(Buffer.from(svg)).png().toBuffer();
  const dataUri = `data:image/png;base64,${image.toString("base64")}`;
  assert.deepEqual(decodePaymentImage(dataUri), image);
  const jpeg = await sharp(image).jpeg().toBuffer();
  assert.deepEqual(decodePaymentImage(`data:image/jpeg;base64,${jpeg.toString("base64")}`), jpeg);
  const webp = await sharp(image).webp().toBuffer();
  assert.deepEqual(decodePaymentImage(`data:image/webp;base64,${webp.toString("base64")}`), webp);
  const corrupt = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(100)]);
  await assert.rejects(() => inspectPaymentImage(`data:image/png;base64,${corrupt.toString("base64")}`, "QRIS", settings, total));
  const inspected = await inspectPaymentImage(dataUri, "QRIS", settings, total);
  assert.equal(inspected.verdict, "perlu ditinjau", JSON.stringify(inspected));
  assert.match(inspected.extractedText, /NMID/);
  console.log("Pemeriksaan teks, format gambar, dan OCR lokal berhasil.");
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
