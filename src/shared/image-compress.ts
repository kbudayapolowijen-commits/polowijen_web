"use client";

/**
 * Compresses any user-selected image in the browser using HTML5 Canvas into a WebP data URI (< 80 KB)
 * so it can be stored directly in Neon Postgres at $0 cost without S3/Cloudinary.
 */
export async function compressImageToWebp(
  file: File,
  maxDimension = 960,
  targetMaxBytes = 80 * 1024
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format gambar tidak didukung."));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas context tidak tersedia."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.78;
        let dataUrl = canvas.toDataURL("image/webp", quality);

        while (dataUrl.length * 0.75 > targetMaxBytes && quality > 0.32) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL("image/webp", quality);
        }

        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
