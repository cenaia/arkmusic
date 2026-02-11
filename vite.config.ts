import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["assets/default-cover.svg", "assets/icon-192.png", "assets/icon-512.png"],
      manifest: {
        name: "ArkMusic",
        short_name: "ArkMusic",
        description: "Local-folder-first desktop web music player",
        display: "standalone",
        orientation: "landscape",
        start_url: "/",
        theme_color: "#06101d",
        background_color: "#06101d",
        icons: [
          {
            src: "/assets/icon-192.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "/assets/icon-512.png",
            sizes: "512x512",
            type: "image/png"
          }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        runtimeCaching: []
      }
    })
  ]
});
