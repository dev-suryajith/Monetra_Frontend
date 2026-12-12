import type { MetadataRoute } from "next";

// Lets phones install Monetra to the home screen and open it like an app
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Monetra",
    short_name: "Monetra",
    description: "Track your expenses and split costs with others",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f0ec",
    theme_color: "#f4f0ec",
    icons: [
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
      { src: "/icon", sizes: "512x512", type: "image/png" },
    ],
  };
}
