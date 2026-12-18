import React, { useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import ReactGantt from "../src/index.mit";
import "dhtmlx-gantt/codebase/dhtmlxgantt.css";
import { chartConfig, tasks, links, templates } from "./schedule";

const phone = window.matchMedia("(max-width: 640px)");

function subscribe(update: () => void) {
  phone.addEventListener("change", update);
  return () => phone.removeEventListener("change", update);
}

function App() {
  const compact = useSyncExternalStore(subscribe, () => phone.matches);
  return <ReactGantt tasks={tasks} links={links} config={chartConfig(compact)} templates={templates} />;
}

createRoot(document.getElementById("root")!).render(<App />);
