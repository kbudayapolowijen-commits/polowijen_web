import { createHash } from "node:crypto";
import { join } from "node:path";
import sharp from "sharp";
import { createWorker } from "tesseract.js";
import type { PaymentMethod, SiteSettings } from "@/core/booking/types";
import { decodePaymentImage } from "@/shared/payment-image";
export { decodePaymentImage } from "@/shared/payment-image";

export type ProofVerdict = "cocok" | "perlu ditinjau" | "tidak cocok" | "unggah ulang";

export interface ProofInspection {
  verdict: ProofVerdict;
  reason: string;
  detectedAmount: number | null;
  confidence: number;
  extractedText: string;
  imageSha256: string;
}

function normalize(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function looksLikeOcrConfusion(read: string, expected: string): boolean {
  if (read.length !== expected.length) return false;
  const groups = ["I1L", "O0", "S5", "B8", "Z2"];
  let differences = 0;
  for (let i = 0; i < read.length; i++) {
    if (read[i] === expected[i]) continue;
    if (!groups.some((group) => group.includes(read[i]) && group.includes(expected[i]))) return false;
    differences++;
  }
  return differences > 0 && differences <= 2;
}

function amountFromText(text: string): number | null {
  const candidates = [...text.matchAll(/(?:TOTAL(?:\s+PEMBAYARAN)?|NOMINAL|JUMLAH|AMOUNT|DIBAYAR|RP\.?)[ \t:]*R?P?\.?[ \t]*([0-9][0-9., ]{2,})/gi)]
    .map((match) => Number(match[1].replace(/\D/g, "")))
    .filter((amount) => Number.isSafeInteger(amount) && amount > 0);
  return candidates.length ? Math.max(...candidates) : null;
}

export function inspectPaymentText(
  text: string,
  confidence: number,
  method: PaymentMethod,
  settings: SiteSettings,
  totalPrice: number
): Omit<ProofInspection, "extractedText" | "imageSha256"> {
  const upper = text.toUpperCase();
  const compact = normalize(text);
  const detectedAmount = amountFromText(text);
  const result = (verdict: ProofVerdict, reason: string) => ({ verdict, reason, detectedAmount, confidence });

  if (/\b(GAGAL|FAILED|FAILURE|DIBATALKAN|CANCELLED)\b/i.test(upper)) {
    return result("unggah ulang", "Bukti menunjukkan transaksi gagal atau dibatalkan.");
  }
  if (confidence < 45 || compact.length < 25) {
    return result("perlu ditinjau", "Teks foto belum terbaca cukup yakin; admin perlu melihat gambar asli.");
  }
  if (method === "QRIS") {
    const nmid = upper.match(/\bNMID\s*[:#-]?\s*([A-Z0-9]{10,30})\b/)?.[1];
    if (!nmid) {
      return result("unggah ulang", "Nama merchant dan NMID harus tampak pada bukti QRIS.");
    }
    if (looksLikeOcrConfusion(normalize(nmid), normalize(settings.qris_nmid))) {
      return result("perlu ditinjau", "NMID tampak mirip, tetapi ada karakter yang mungkin keliru dibaca OCR.");
    }
    if (normalize(nmid) !== normalize(settings.qris_nmid)) {
      return result("tidak cocok", "NMID pada bukti berbeda dari NMID QRIS resmi.");
    }
    if (!compact.includes(normalize(settings.qris_merchant_name))) {
      const meaningfulWords = settings.qris_merchant_name.toUpperCase().match(/[A-Z]{5,}/g) ?? [];
      if (!meaningfulWords.some((word) => compact.includes(word))) {
        return result("unggah ulang", "Nama merchant tidak tampak pada bukti QRIS.");
      }
      return result("perlu ditinjau", "NMID cocok, tetapi nama merchant belum terbaca utuh.");
    }
  } else {
    if (!compact.includes(normalize(settings.bank_holder))) {
      return result("perlu ditinjau", "Nama penerima transfer belum terbaca jelas.");
    }
    const account = normalize(settings.bank_account);
    if (!compact.includes(account)) {
      return result("perlu ditinjau", "Nomor rekening tujuan tidak lengkap atau disamarkan.");
    }
  }

  if (!/\b(BERHASIL|SUKSES|SUCCESS|SUCCESSFUL|SELESAI|COMPLETED)\b/i.test(upper)) {
    return result("perlu ditinjau", "Status berhasil belum terbaca jelas.");
  }
  if (detectedAmount === null) return result("perlu ditinjau", "Nominal belum terbaca jelas.");
  if (detectedAmount < totalPrice) return result("perlu ditinjau", "Nominal kurang dari tagihan; tawarkan pelunasan atau pengembalian dana setelah admin memastikan dana masuk.");
  if (detectedAmount > totalPrice) return result("unggah ulang", "Nominal pada bukti melebihi tagihan yang harus dibayar.");
  return result("cocok", "Identitas penerima, nominal, dan status berhasil terbaca sesuai.");
}

export async function inspectPaymentImage(
  dataUri: string,
  method: PaymentMethod,
  settings: SiteSettings,
  totalPrice: number
): Promise<ProofInspection> {
  const image = decodePaymentImage(dataUri);
  const imageSha256 = createHash("sha256").update(image).digest("hex");
  let ocrImage: Buffer;
  try {
    const metadata = await sharp(image, { limitInputPixels: 20_000_000 }).metadata();
    if (!metadata.width || !metadata.height || metadata.width > 8000 || metadata.height > 8000) {
      throw new Error("Dimensi gambar tidak valid.");
    }
    ocrImage = await sharp(image, { limitInputPixels: 20_000_000 })
      .rotate().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
      .png().toBuffer();
  } catch {
    throw new Error("Foto bukti rusak atau dimensinya terlalu besar. Unggah foto lain.");
  }
  let worker: Awaited<ReturnType<typeof createWorker>> | undefined;
  try {
    // Language files are packaged with this deployment; no runtime CDN request.
    worker = await createWorker(["eng", "ind"], 1, {
      langPath: join(process.cwd(), "public", "ocr"),
      cacheMethod: "none",
    });
    const recognized = await worker.recognize(ocrImage);
    const extractedText = recognized.data.text.slice(0, 12_000);
    const confidence = recognized.data.confidence;
    return {
      ...inspectPaymentText(extractedText, confidence, method, settings, totalPrice),
      extractedText,
      imageSha256,
    };
  } catch (error) {
    console.error("Local payment OCR failed:", error);
    return {
      verdict: "perlu ditinjau",
      reason: "OCR lokal gagal memproses foto; admin perlu memeriksa bukti.",
      detectedAmount: null,
      confidence: 0,
      extractedText: "",
      imageSha256,
    };
  } finally {
    await worker?.terminate();
  }
}
