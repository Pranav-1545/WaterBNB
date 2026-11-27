import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command }) => ({
    plugins: [react()],

    // Standalone playground during development.
    // Frappe asset path during production builds.
    base: command === "serve" ? "/" : "/assets/waterbnb/host/",

    server: {
        proxy: {
            "/api": {
                target: "http://localhost:8000",
                changeOrigin: true,
                headers: {
                    Host: "water.bnb"
                }
            }
        }
    },

    build: {
        outDir: "../public/host",
        emptyOutDir: true,

        rollupOptions: {
            output: {
                entryFileNames: "assets/host.js",
                chunkFileNames: "assets/[name].js",
                assetFileNames: "assets/host.[ext]"
            }
        }
    }
}));
