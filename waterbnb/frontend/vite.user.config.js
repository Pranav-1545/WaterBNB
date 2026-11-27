import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const projectRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
    root: projectRoot,
    plugins: [react()],

    base: "/assets/waterbnb/user/",

    build: {
        outDir: resolve(projectRoot, "../public/user"),
        emptyOutDir: true,
        cssCodeSplit: false,

        rollupOptions: {
            input: resolve(projectRoot, "src/user-main.jsx"),

            output: {
                entryFileNames: "assets/user.js",
                chunkFileNames: "assets/[name].js",
                assetFileNames: "assets/user.[ext]"
            }
        }
    }
});
