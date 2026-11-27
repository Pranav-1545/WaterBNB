
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const projectRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
    root: projectRoot,

    plugins: [react()],

    base: "/assets/waterbnb/login/",

    build: {
        outDir: resolve(projectRoot, "../public/login"),
        emptyOutDir: true,
        cssCodeSplit: false,

        rollupOptions: {
            input: resolve(projectRoot, "src/login.jsx"),

            output: {
                entryFileNames: "assets/login.js",
                chunkFileNames: "assets/[name].js",
                assetFileNames: "assets/login.[ext]"
            }
        }
    }
});
