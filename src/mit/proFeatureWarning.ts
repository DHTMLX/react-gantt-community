// The console warning of the MIT edition for a PRO feature. The MIT modules call it from
// effects, never from render, so a server render writes no warning.

export const EDITIONS_COMPARISON_URL = "https://docs.dhtmlx.com/gantt/guides/editions-comparison";

/**
 * The keys of `plugins` that need the PRO edition: the extensions of the full build that the
 * MIT build does not have.
 */
export const PRO_PLUGINS: readonly string[] = [
	"auto_scheduling",
	"critical_path",
	"grouping",
	"marker",
	"multiselect",
	"overlay",
	"task_form",
	"undo",
	"wbs"
];

// Once per page load: once for each loaded copy of this module.
const warned = new Set<string>();

/** A prop counts as set when it is not `undefined`, `null` or `false`. An empty array is set. */
export function isSet(value: unknown): boolean {
	return value !== undefined && value !== null && value !== false;
}

/** Writes the warning for a PRO feature, once per page load for each feature. */
export function warnProFeature(feature: string): void {
	if (warned.has(feature)) {
		return;
	}
	warned.add(feature);
	console.warn(`[DHTMLX Gantt] "${feature}" is not available in the MIT edition. It needs DHTMLX Gantt PRO: ${EDITIONS_COMPARISON_URL}`);
}

/** Writes the warning for a PRO prop when the prop is set. */
export function warnIfSet(prop: string, value: unknown): void {
	if (isSet(value)) {
		warnProFeature(prop);
	}
}
