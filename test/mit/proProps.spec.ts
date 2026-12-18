import { afterEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createHarness, proWarning, TASKS } from "./harness";
import { PRO_PLUGINS } from "../../src/mit/proFeatureWarning";

// Criteria 1 and 3: the six PRO props on the MIT component, on the real MIT core.

const VALUES: Record<string, [unknown, unknown]> = {
	resources: [[{ id: 10, text: "Resource" }], [{ id: 11, text: "Other resource" }]],
	resourceAssignments: [[{ id: 1, task_id: 1, resource_id: 10, value: 8 }], [{ id: 2, task_id: 2, resource_id: 10, value: 4 }]],
	baselines: [
		[{ id: 1, task_id: 1, start_date: new Date(2026, 0, 5), end_date: new Date(2026, 0, 7) }],
		[{ id: 1, task_id: 1, start_date: new Date(2026, 0, 6), end_date: new Date(2026, 0, 8) }]
	],
	resourceFilter: [() => true, () => false],
	markers: [[{ id: 1, start_date: new Date(2026, 0, 6), text: "Marker" }], [{ id: 2, start_date: new Date(2026, 0, 7), text: "Other marker" }]],
	groupTasks: [{ relation_property: "parent", groups: [{ key: 0, label: "Root" }] }, true]
};

const PRO_STORES = ["resourcesStore", "assignmentsStore", "baselineStore"];

type Harness = Awaited<ReturnType<typeof createHarness>>;
let harness: Harness | null = null;

async function start() {
	harness = await createHarness();
	return harness;
}

afterEach(async () => {
	await harness?.dispose();
	harness = null;
});

// The chart is up with the tasks of the `tasks` prop, and the core has no PRO feature on.
function expectChartWithoutProFeatures(h: Harness) {
	const gantt = h.gantt;
	expect(gantt).toBeTruthy();
	expect(gantt.getTaskCount()).toBe(TASKS.length);
	expect(TASKS.every(task => gantt.isTaskExists(task.id))).toBe(true);
	const plugins = gantt.plugins();
	expect(PRO_PLUGINS.filter(name => plugins[name])).toEqual([]);
	for (const store of PRO_STORES) {
		const data = gantt.$data[store];
		expect(data ? data.count() : 0, store).toBe(0);
	}
	expect(gantt._markers, "markers store").toBeUndefined();
}

describe.each(Object.keys(VALUES))('the PRO prop "%s"', prop => {
	const [value, changed] = VALUES[prop];

	it("writes one warning per page load, has no effect on the core and does not stop the chart", async () => {
		const h = await start();
		await h.render({ [prop]: value });
		expect(h.proWarnings()).toEqual([proWarning(prop)]);
		expectChartWithoutProFeatures(h);

		await h.render({ [prop]: changed });
		await h.render({ [prop]: changed, className: "re-rendered" });
		expectChartWithoutProFeatures(h);

		await h.unmount();
		await h.render({ [prop]: value });
		expectChartWithoutProFeatures(h);

		expect(h.proWarnings()).toEqual([proWarning(prop)]);
		expect(h.errors()).toEqual([]);
	});

	it("does not throw when it is set after mount, changed and removed", async () => {
		const h = await start();
		await h.render({});
		expect(h.proWarnings()).toEqual([]);
		await h.render({ [prop]: value });
		await h.render({ [prop]: changed });
		await h.render({ [prop]: undefined });
		expectChartWithoutProFeatures(h);
		await h.unmount();
		expect(h.proWarnings()).toEqual([proWarning(prop)]);
		expect(h.errors()).toEqual([]);
	});

	it("writes no warning for undefined, null and false", async () => {
		const h = await start();
		await h.render({ [prop]: undefined });
		await h.render({ [prop]: null });
		await h.render({ [prop]: false });
		expect(h.proWarnings()).toEqual([]);
		expect(h.errors()).toEqual([]);
	});
});

it.each(["resources", "resourceAssignments", "baselines", "markers"])('counts an empty array as set: "%s"', async prop => {
	const h = await start();
	await h.render({ [prop]: [] });
	expect(h.proWarnings()).toEqual([proWarning(prop)]);
	expect(h.errors()).toEqual([]);
});

it("writes the warnings from effects: a server render writes none", async () => {
	const h = await start();
	const props = Object.fromEntries(Object.entries(VALUES).map(([prop, [value]]) => [prop, value]));
	const html = renderToString(createElement(h.wrapper.default, { tasks: TASKS, links: [], plugins: { undo: true }, ...props }));
	expect(html).toContain("react-gantt-container");
	// React itself writes an error about useLayoutEffect in a server render; only the
	// warnings of the wrapper count here.
	expect(h.proWarnings()).toEqual([]);
});
