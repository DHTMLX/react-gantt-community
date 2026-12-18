import { describe, it, expect } from "vitest";
import * as core from "dhtmlx-gantt";
import * as wrapper from "../src/index.mit";
describe("MIT entry", () => {
  it("exports the MIT core and component", () => {
    expect(wrapper.Gantt).toBe(core.Gantt);
    expect(typeof core.Gantt.getGanttInstance).toBe("function");
    expect("getDefaultTaskFormSections" in core).toBe(false);
    expect(wrapper.default).toBeTruthy();
  });
});
