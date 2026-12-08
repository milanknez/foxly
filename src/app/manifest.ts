import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Foxly - Chytré tabulky pro moderní firmy",
    short_name: "Foxly",
    description:
      "Chytré tabulky pro firmy, které vyrostly z Excelu. Evidence zakázek, AI vytěžování faktur a webové formuláře na jednom místě.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b1220",
    theme_color: "#f2591d",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
