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
  async redirects() {
    // Direcciones antiguas (por si alguien instaló la app antes del cambio).
    return [
      { source: "/hoy", destination: "/programa/hoy", permanent: false },
      { source: "/semana", destination: "/programa/semana", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        // El service worker no debe quedarse en caché, para que las
        // actualizaciones de la app lleguen enseguida a los móviles.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
};

export default nextConfig;
