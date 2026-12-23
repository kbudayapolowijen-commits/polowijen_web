/** Decode and check a compressed proof image before any OCR or persistence. */
export function decodePaymentImage(dataUri: string): Buffer {
  const match = /^data:image\/(webp|png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUri);
  if (!match) throw new Error("Bukti harus berupa gambar WebP, PNG, JPG, atau JPEG.");
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length < 100 || bytes.length > 700 * 1024) {
    throw new Error("Ukuran bukti harus di bawah 700 KB setelah kompresi.");
  }
  const isPng = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9;
  const isWebp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if ((match[1] === "png" && !isPng) || (match[1] === "jpeg" && !isJpeg) || (match[1] === "webp" && !isWebp)) {
    throw new Error("Isi file tidak cocok dengan format gambarnya.");
  }
  return bytes;
}
