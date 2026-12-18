import { defineConfig } from "vite";
import framework from "@vitejs/plugin-react";
export default defineConfig({ root: "demo", base: "./", plugins: [framework()], build: { outDir: "../demo-dist", emptyOutDir: true } });
