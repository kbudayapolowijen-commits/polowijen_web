"use client";

const ACCEPTED_TYPES = new Set(["image/webp", "image/png", "image/jpeg"]);

/** Preserve receipt text while keeping the JSON upload below the server limit. */
export async function compressImageToWebp(
  file: File,
  maxDimension = 1800,
  targetMaxBytes = 700 * 1024
): Promise<string> {
  if (!ACCEPTED_TYPES.has(file.type) && !(file.type === "" && /\.(webp|png|jpe?g)$/i.test(file.name))) {
    throw new Error("Pilih gambar WebP, PNG, JPG, atau JPEG.");
  }
  if (file.size > 12 * 1024 * 1024) throw new Error("Foto maksimal 12 MB.");

  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    if (!image.width || !image.height || image.width * image.height > 40_000_000) {
      throw new Error("Dimensi foto bukti tidak valid atau terlalu besar.");
    }
    const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Gagal memproses gambar bukti.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const compactMode = targetMaxBytes <= 80 * 1024;
    let output = canvas.toDataURL("image/webp", compactMode ? 0.78 : 0.9);
    for (const quality of compactMode ? [0.68, 0.58, 0.48, 0.38, 0.32] : [0.84, 0.78, 0.72]) {
      if (Math.ceil(output.split(",")[1].length * 3 / 4) <= targetMaxBytes) break;
      output = canvas.toDataURL("image/webp", quality);
    }
    if (!output.startsWith("data:image/webp;base64,")) {
      throw new Error("Browser tidak mendukung kompresi WebP.");
    }
    if (!compactMode && Math.ceil(output.split(",")[1].length * 3 / 4) > targetMaxBytes) {
      throw new Error("Foto terlalu rumit untuk dikompresi tanpa mengaburkan tulisan. Ambil ulang dari jarak lebih dekat.");
    }
    return output;
  } finally {
    URL.revokeObjectURL(source);
  }
}
