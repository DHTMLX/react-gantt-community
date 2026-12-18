import { defineConfig } from "vite";
import framework from "@vitejs/plugin-react";
import dts from "vite-plugin-dts";
export default defineConfig({
  plugins: [framework(), dts({ outDir: "dist/types", tsconfigPath: "tsconfig.json" }), {
    name: "core-css", enforce: "pre", resolveId(id) { return id === "dhtmlx-gantt/codebase/dhtmlxgantt.css" ? "\0core-css" : null; },
    load(id) { return id === "\0core-css" ? "export {};" : null; },
    generateBundle() { this.emitFile({ type: "asset", fileName: "react-gantt.css", source: '@import "dhtmlx-gantt/codebase/dhtmlxgantt.css";\n' }); }
  }],
  build: { sourcemap: true, minify: false, lib: { entry: "src/index.mit.tsx", formats: ["es"], fileName: () => "dhtmlxgantt.react.es.js" },
    rollupOptions: { external: id => {
      if (id === "dhtmlx-gantt/codebase/dhtmlxgantt.css") return false;
      if (id.startsWith("dhtmlx-gantt/")) throw new Error("Unsupported core subpath: " + id);
      return /^(?:dhtmlx-gantt|react|react-dom)(?:\/|$)/.test(id);
    }, output: { banner: '"use client";', } } }
});
