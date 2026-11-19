import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = "public/images";
fs.mkdirSync(OUT, { recursive: true });

// name: [Commons file title, target width]
const MAP = {
  hero: ["File:Sanggar Seni Asmorobangun Malang.jpg", 1600],
  "paket-edukasi": [
    "File:WikiSeKal oleh KlubWiki Universitas Brawijaya - Visitasi 1 di Sanggar Seni Topeng Malang Asmorobangun 3.jpg",
    900,
  ],
  "sobo-pawon": ["File:Gula aren menambah kemanisnya cenil dan lupis.jpg", 1200],
  "sambung-kampung": ["File:Monumen Topeng Sanggar Asmorobangun.jpg", 1200],
  medoyoh: ["File:Seniman Topeng Malangan Pak Handoyo.png", 700],
  "selamatan-metri": ["File:Selamatan Ngunduh Patirtan.jpg", 1200],
  "hasta-karya": ["File:Perlengkapan Melukis Gantungan Topeng Malang.jpg", 900],
  "arsip-topeng": ["File:Topeng Malangan.jpg", 1200],
  "arsip-tari": ["File:Menari Topeng Malang.jpg", 1200],
  "arsip-galeri": ["File:Tari Topeng Malangan 2.jpg", 1200],
  "arsip-wayang": ["File:Wayang Topeng Malangan.jpg", 1200],
  "cta-pendopo": ["File:Hall of topeng malang.jpg", 1600],
};

const UA = { "user-agent": "KBP-site-build/1.0 (local dev; contact: dev@localhost)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// libvips chokes on malformed XMP in some Commons files; drop metadata segments.
function stripJpeg(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return buf;
  const parts = [buf.subarray(0, 2)];
  let i = 2;
  while (i + 3 < buf.length) {
    if (buf[i] !== 0xff) return buf;
    const marker = buf[i + 1];
    if (marker === 0xda) { parts.push(buf.subarray(i)); break; }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(buf.subarray(i, i + 2));
      i += 2;
      continue;
    }
    const len = buf.readUInt16BE(i + 2);
    const isApp = marker >= 0xe1 && marker <= 0xef;
    if (!isApp) parts.push(buf.subarray(i, i + 2 + len));
    i += 2 + len;
  }
  return Buffer.concat(parts);
}

function stripPng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) return buf;
  const parts = [buf.subarray(0, 8)];
  let i = 8;
  while (i + 8 <= buf.length) {
    const len = buf.readUInt32BE(i);
    const type = buf.toString("ascii", i + 4, i + 8);
    const end = i + 12 + len;
    if (!["tEXt", "iTXt", "zTXt", "eXIf"].includes(type)) parts.push(buf.subarray(i, end));
    i = end;
  }
  return Buffer.concat(parts);
}

async function fetchWithRetry(url, tries = 5) {
  for (let n = 0; n < tries; n++) {
    const res = await fetch(url, { headers: UA });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    console.error("  http", res.status, url.slice(0, 80));
    await sleep(3000 * (n + 1));
  }
  throw new Error("fetch failed after retries");
}

const only = process.argv.slice(2);

for (const [name, [title, width]] of Object.entries(MAP)) {
  if (only.length && !only.includes(name)) continue;
  try {
    const apiUrl = (w) =>
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=url|size&iiurlwidth=${w}`;

    const meta = JSON.parse((await fetchWithRetry(apiUrl(width * 2))).toString("utf8"));
    let info = Object.values(meta.query.pages)[0]?.imageinfo?.[0];
    if (!info) { console.error("MISS", name); continue; }

    // Originals on upload.wikimedia.org are rate-limited harder than generated thumbs.
    if (info.thumburl.includes("upload.wikimedia.org")) {
      const retry = JSON.parse((await fetchWithRetry(apiUrl(Math.min(800, info.width)))).toString("utf8"));
      info = Object.values(retry.query.pages)[0]?.imageinfo?.[0] ?? info;
    }

    const raw = await fetchWithRetry(info.thumburl);
    const buf = raw[0] === 0xff ? stripJpeg(raw) : stripPng(raw);

    let best = null;
    for (const quality of [68, 60, 52, 44, 36, 30, 24]) {
      best = await sharp(buf, { failOn: "none" })
        .resize({ width, withoutEnlargement: true })
        .webp({ quality, effort: 6 })
        .toBuffer();
      if (best.length <= 80 * 1024) break;
    }
    fs.writeFileSync(path.join(OUT, `${name}.webp`), best);
    console.log(name.padEnd(18), `${(best.length / 1024).toFixed(1)}KB`);
    await sleep(400);
  } catch (e) {
    console.error("FAIL", name, e.message.slice(0, 100));
  }
}
