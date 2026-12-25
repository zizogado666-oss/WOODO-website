import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Every page sits under /[lang], so unknown addresses need a 404 page outside that layout.
  experimental: { globalNotFound: true },
  images: { formats: ["image/avif", "image/webp"] },
  async redirects() {
    return [{ source: "/", destination: "/en", permanent: false }];
  },
  // The desktop program carries the pages as plain files, without a server to shrink images or redirect.
  ...(process.env.DESKTOP && { output: "export", images: { unoptimized: true }, redirects: undefined }),
};

export default nextConfig;
