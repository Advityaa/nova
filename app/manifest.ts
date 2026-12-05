import type { MetadataRoute } from "next";

// Lets Android use the NOVA "N" icon when the site is added to the home screen.
// display: "browser" keeps the normal browser behaviour (no app-style window).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NOVA Events",
    short_name: "NOVA",
    description: "Shanghai's premier luxury event planner and nightlife events.",
    start_url: "/",
    display: "browser",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
