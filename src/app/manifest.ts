import type { MetadataRoute } from "next";
import { GYM_NAME, GYM_SHORT_NAME, GYM_TAGLINE } from "@/lib/nav";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: GYM_NAME,
    short_name: GYM_SHORT_NAME,
    description: GYM_TAGLINE,
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // Android crops an icon to its own shape; the maskable one carries
      // enough padding for the star to survive a circle crop.
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
