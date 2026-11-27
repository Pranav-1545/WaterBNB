import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    base: "/assets/waterbnb/properties/",
    build: {
        outDir: "../public/properties",
        emptyOutDir: true,
        rollupOptions: {
            input: "src/properties-main.jsx",
            output: {
                entryFileNames: "assets/properties.js",
                chunkFileNames: "assets/[name].js",
                assetFileNames: "assets/properties.[ext]"
            }
        }
    }
});
