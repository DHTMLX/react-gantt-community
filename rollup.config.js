import dts from "rollup-plugin-dts";
export default { input: "dist/types/index.mit.d.ts", output: { file: "dist/dhtmlxgantt.react.es.d.ts", format: "es" }, external: ["dhtmlx-gantt", "react", "react-dom"], plugins: [dts({ respectExternal: true })] };
