
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const projectRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
    root: projectRoot,
    plugins: [react()],

    base: "/assets/waterbnb/booking/",

    build: {
        outDir: resolve(projectRoot, "../public/booking"),
        emptyOutDir: true,
        cssCodeSplit: false,

        rollupOptions: {
            input: resolve(projectRoot, "src/booking-main.jsx"),

            output: {
                entryFileNames: "assets/booking.js",
                chunkFileNames: "assets/[name].js",
                assetFileNames: "assets/booking.[ext]"
            }
        }
    }
});
