import type { ReactGanttTemplates } from "./react-gantt-templates";
import type { BatchChanges } from "./types";

// The narrowed types of the MIT edition. index.mit.tsx exports them under the names of the
// full types, explicitly, so that no wildcard export can bring the full types back.

/** The templates of PRO features: baselines, the resource panels, markers and unscheduled tasks. */
type ProTemplateName =
	| "baseline_text"
	| "histogram_cell_allocated"
	| "histogram_cell_capacity"
	| "histogram_cell_class"
	| "histogram_cell_label"
	| "resource_cell_class"
	| "resource_cell_value"
	| "marker_class"
	| "task_unscheduled_time";

// The named keys of a type that has an index signature. `Omit` on such a type keeps only the
// index signature, so the named templates would lose their types.
type NamedKeys<T> = keyof { [K in keyof T as string extends K ? never : number extends K ? never : K]: T[K] };

/**
 * The templates of the MIT edition: the templates of the PRO edition without those of PRO
 * features, which do not type-check. Custom template names stay allowed, as in the PRO edition.
 */
export type MitGanttTemplates =
	{ [K in Exclude<NamedKeys<ReactGanttTemplates>, ProTemplateName>]?: ReactGanttTemplates[K] } &
	{ [K in ProTemplateName]?: never } &
	{ [customTemplate: string]: any };

/** The changes that `data.batchSave` gets in the MIT edition: tasks and links only. */
export type MitBatchChanges = Pick<BatchChanges, "tasks" | "links">;
