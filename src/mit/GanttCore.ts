// The core re-exports of the MIT edition: the list of src/GanttCore.ts without
// getDefaultTaskFormSections, which the MIT core does not export. Add a core export here
// only if the MIT core provides it.
// Named, not `export *`: the bundle is a "use client" module, and Next.js rejects
// `export *` in a client boundary once the core is an external package.
export {
	Gantt,
	Toolbar,
	gantt,
	escapeHTML,
	allowRawHTML,
	basicSanitizeHTML,
	applyTemplatePolicy
} from "dhtmlx-gantt";
import "dhtmlx-gantt/codebase/dhtmlxgantt.css";
export type *  from "dhtmlx-gantt";
