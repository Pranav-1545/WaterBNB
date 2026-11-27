import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],

    base: "/assets/waterbnb/becomehost/",

    build: {
        outDir: "../public/becomehost",
        emptyOutDir: true,

        rollupOptions: {
            input: "src/becomehost-main.jsx",

            output: {
                entryFileNames: "assets/becomehost.js",
                chunkFileNames: "assets/[name].js",
                assetFileNames: "assets/becomehost.[ext]"
            }
        }
    }
});
