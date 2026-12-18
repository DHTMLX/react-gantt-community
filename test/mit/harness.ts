import { vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

export const TASKS = [
	{ id: 1, text: "Task 1", start_date: "2026-01-05", duration: 3, parent: 0 },
	{ id: 2, text: "Task 2", start_date: "2026-01-08", duration: 2, parent: 0 }
];

export const PREFIX = "[DHTMLX Gantt]";

export function proWarning(feature: string): string {
	return `[DHTMLX Gantt] "${feature}" is not available in the MIT edition. It needs DHTMLX Gantt PRO: https://docs.dhtmlx.com/gantt/guides/editions-comparison`;
}

/**
 * Mounts the MIT component from a new copy of the wrapper modules, so that each harness starts
 * as a new page load: no warning written yet. React stays the same copy.
 */
export async function createHarness() {
	vi.resetModules();
	const React = await import("react");
	const wrapper = await import("../../src/index.mit");
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	const error = vi.spyOn(console, "error").mockImplementation(() => {});
	const container = document.createElement("div");
	container.style.height = "400px";
	document.body.appendChild(container);
	const ref = React.createRef<any>();
	let root: Root | null = null;

	async function render(props: Record<string, unknown> = {}) {
		if (!root) {
			root = createRoot(container);
		}
		const element = React.createElement(wrapper.default, { ref, tasks: TASKS, links: [], ...props });
		await act(async () => {
			root!.render(element);
		});
	}

	async function unmount() {
		if (root) {
			const mounted = root;
			root = null;
			await act(async () => {
				mounted.unmount();
			});
		}
	}

	async function dispose() {
		await unmount();
		container.remove();
		warn.mockRestore();
		error.mockRestore();
	}

	return {
		wrapper,
		ref,
		render,
		unmount,
		dispose,
		get gantt() {
			return ref.current?.instance;
		},
		/** The warnings of the wrapper, in order. */
		proWarnings: () => warn.mock.calls.map(call => String(call[0])).filter(message => message.startsWith(PREFIX)),
		/** Everything React or the component wrote with console.error. */
		errors: () => error.mock.calls.map(call => call.map(String).join(" "))
	};
}
