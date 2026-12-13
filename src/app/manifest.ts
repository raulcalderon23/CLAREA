import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Clarea · Mantenimiento de piscinas",
    short_name: "Clarea",
    description: "Rutas, visitas, mediciones e informes para empresas de piscinas.",
    lang: "es",
    start_url: "/programa/hoy",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f4f8fa",
    theme_color: "#0e7490",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
