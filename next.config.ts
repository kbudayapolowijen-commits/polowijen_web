import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["tesseract.js", "tesseract.js-core"],
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/api/bookings": [
      "./public/ocr/*",
      "./node_modules/tesseract.js/src/worker-script/node/**/*",
      "./node_modules/tesseract.js-core/tesseract-core*-lstm*",
    ],
  },
};

export default nextConfig;
