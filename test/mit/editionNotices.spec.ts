import { afterEach, expect, it } from "vitest";
import { createHarness, proWarning } from "./harness";
import { PRO_PLUGINS } from "../../src/mit/proFeatureWarning";

// Criterion 2: the props that the MIT edition keeps with a warning.

const MIT_PLUGINS = ["click_drag", "drag_timeline", "export_api", "fullscreen", "keyboard_navigation", "quick_info", "tooltip", "toolbar", "context_menu"];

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

it("writes one warning per truthy PRO plugin key per page load, with the key as the feature", async () => {
	const h = await start();
	const plugins = Object.fromEntries(PRO_PLUGINS.map(name => [name, true]));
	await h.render({ plugins });
	await h.render({ plugins: { ...plugins } });
	await h.unmount();
	await h.render({ plugins });
	expect(h.proWarnings().sort()).toEqual(PRO_PLUGINS.map(proWarning).sort());
	expect(h.gantt.getTaskCount()).toBe(2);
	expect(h.errors()).toEqual([]);
});

class Settings {
	static tooltip = true;
	static undo = true;
}

it.each([
	{ kind: "inherited", plugins: Object.create({ tooltip: true, undo: true }) },
	{ kind: "static", plugins: Settings }
])("warns for $kind PRO plugins once, even after an own-key update", async ({ plugins }) => {
	const h = await start();
	await h.render({ plugins });
	expect(h.gantt.plugins()).toEqual({ tooltip: true });
	expect(h.proWarnings()).toEqual([proWarning("undo")]);

	await h.render({ plugins: { undo: true } });
	expect(h.proWarnings()).toEqual([proWarning("undo")]);
	expect(h.errors()).toEqual([]);
});

it("writes no warning for the MIT plugin keys and for PRO keys that are not truthy", async () => {
	const h = await start();
	const plugins = {
		...Object.fromEntries(MIT_PLUGINS.map(name => [name, true])),
		undo: false,
		marker: 0,
		grouping: undefined
	};
	await h.render({ plugins });
	expect(h.proWarnings()).toEqual([]);
	expect(h.gantt.getTaskCount()).toBe(2);
	expect(h.errors()).toEqual([]);
});

const CALENDARS = [{ id: "custom", worktime: { hours: ["8:00-17:00"], days: [0, 1, 1, 1, 1, 1, 0] } }];

it("writes one warning per page load for non-empty calendars and applies the calendars", async () => {
	const h = await start();
	await h.render({ calendars: CALENDARS });
	expect(h.gantt.getCalendar("custom")).toBeTruthy();
	await h.render({ calendars: [...CALENDARS] });
	await h.unmount();
	await h.render({ calendars: CALENDARS });
	expect(h.gantt.getCalendar("custom")).toBeTruthy();
	expect(h.proWarnings()).toEqual([proWarning("calendars")]);
	expect(h.errors()).toEqual([]);
});

it("writes no warning for an empty calendars array", async () => {
	const h = await start();
	await h.render({ calendars: [] });
	expect(h.proWarnings()).toEqual([]);
	expect(h.errors()).toEqual([]);
});
