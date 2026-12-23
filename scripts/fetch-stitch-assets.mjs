import fs from "node:fs";
import path from "node:path";

// Reusable fetcher for the Stitch reference assets. The key is read from the
// OpenCode MCP config at runtime; it is never written into this repository.
const CONFIG = "C:/Users/fadjri/.config/opencode/opencode.json";
const cfg = JSON.parse(fs.readFileSync(CONFIG, "utf8"));
const key = cfg.mcp.stitch.headers["X-Goog-Api-Key"];
if (!key) throw new Error("Missing Stitch API key in OpenCode config");

const PROJECT = "5173835347963048259";
const OUT = "docs/design/stitch";
const SCREENS = [
  ["d26ac09a27e545d089d74d64e349e801", "pengaturan-sistem"],
  ["5cda385698154dd2aa8618cca8ff2204", "detail-jadwal-logistik"],
  ["204557936178414390c277fce5b74abd", "detail-paket-budaya"],
  ["f04079254d47490da3a1019cddc73d0a", "detail-verifikasi-bayar"],
  ["4374e5e7ad584e0aa11f0a9fe6a741c8", "jadwal-kuota"],
  ["03c0cbf43d574e9c8e40685e50df79f4", "ringkasan-dashboard"],
  ["1775f8c4574041d4b72fa53aab9e0739", "konfirmasi-pembayaran"],
  ["e9bde7cdccd145b587e9c75011083178", "kelola-paket-budaya"],
  ["4813903210967640260", "style"],
];

const get = async (url) => {
  const res = await fetch(url, { headers: { "X-Goog-Api-Key": key } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
};

const download = async (file) => {
  const url = file.downloadUrl;
  const match = url && url.match(/\/files\/([^:]+):download/);
  const id = match ? match[1] : file.name.split("/").pop();
  const json = await get(
    `https://stitch.googleapis.com/v1/projects/${PROJECT}/files/${id}:download`
  );
  return json.dataString;
};

fs.mkdirSync(OUT, { recursive: true });
const manifest = [];

for (const [id, slug] of SCREENS) {
  const meta = await get(
    `https://stitch.googleapis.com/v1/projects/${PROJECT}/screens/${id}`
  );
  const html = await download(meta.htmlCode);
  const docFile = `${slug}.${slug === "style" ? "md" : "html"}`;
  fs.writeFileSync(path.join(OUT, docFile), html);

  let imageFile = null;
  if (meta.screenshot) {
    imageFile = `${slug}.jpg`;
    fs.writeFileSync(
      path.join(OUT, imageFile),
      Buffer.from(await download(meta.screenshot), "base64")
    );
  }

  manifest.push({
    slug,
    id,
    title: meta.title,
    width: meta.width,
    height: meta.height,
    deviceType: meta.deviceType,
    html: docFile,
    screenshot: imageFile,
  });
  console.log(slug.padEnd(24), meta.title);
}

fs.writeFileSync(
  path.join(OUT, "manifest.json"),
  JSON.stringify({ project: PROJECT, fetchedAt: new Date().toISOString(), screens: manifest }, null, 2) + "\n"
);
console.log("Wrote", manifest.length, "screens to", OUT);
