import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { flushMacrotask } from "../utils/flush-macrotask";
import { user } from "../utils/user";
import BoundObject from "./BoundObject.test.svelte";

/**
 * In Svelte 5, a write to `bind:value={state.a}` reruns whatever reads any
 * key of `state`. A component that writes a prop it didn't change never
 * settles, and freezes the page when the writes are asynchronous, so the
 * state stops accepting them.
 */
function limitWrites(state: Record<string, unknown>) {
  let writes = 0;
  return new Proxy(state, {
    set(target, key, value) {
      writes++;
      if (writes > 200) throw new Error(`"${String(key)}" never settles`);
      return Reflect.set(target, key, value);
    },
  });
}

async function renderBound(component: string, state: Record<string, unknown>) {
  render(BoundObject, { props: { component, state: limitWrites(state) } });
  await tick();
  await flushMacrotask();
  return state;
}

describe("components bound to one object", () => {
  it.each<[string, Record<string, unknown>, Record<string, unknown>?]>([
    [
      "AILabel",
      { a: true, aEdited: true, b: false, bEdited: true },
      { a: false, b: false },
    ],
    ["Breakpoint", {}],
    ["Checkbox", { group: ["a"], a: false, b: true }, { a: true, b: false }],
    [
      "CidrInput",
      { a: "10.0.0.0/24", b: "10.0.0.5/24" },
      { aValid: true, bValid: false },
    ],
    ["ComboBox", { a: "", b: "" }],
    ["ContextMenuGroup", { a: false, b: false }, { a: true, b: false }],
    [
      "DataTable",
      { a: false, b: false, aIds: [], bIds: [] },
      { a: true, b: true },
    ],
    ["DurationInput", { a: 60_000, b: null }],
    [
      "DateRangePicker",
      { a: "May", aValue: { preset: "may" }, b: "May", bValue: null },
      { aDates: { from: new Date(2026, 4, 1), to: new Date(2026, 4, 31) } },
    ],
    [
      "FileUploaderButton",
      { a: "Add file", b: "Upload", aFiles: [], bFiles: [] },
    ],
    ["ImageLoader", {}, { a: true, b: true }],
    ["MultiSelect", { a: "", b: "" }, { aId: null, bId: null }],
    ["MultiSelect sortedItems", {}],
    ["PeoplePicker", { a: [{ id: 1, name: "Ada" }], b: [] }],
    [
      "PinCodeInput",
      { aCode: ["1", "2", "3", "4"], bCode: ["1"] },
      { a: "1234", aComplete: true, b: "1", bComplete: false },
    ],
    [
      "ProgressStep",
      { a1Complete: true, a2Complete: false },
      { a1: true, a2: false, b1: true, b2: false },
    ],
    [
      "RangeSlider",
      { a: 4, aUpper: 40, b: 7, bUpper: 9 },
      { a: 4, aUpper: 30, b: 7, bUpper: 9 },
    ],
    ["RecurrencePicker", { a: "FREQ=DAILY", b: "" }, { bRule: null }],
    ["SelectableTile", { a: false, b: false }, { a: true, b: false }],
    ["Slider", { a: 24, b: 40 }, { a: 24, b: 30 }],
    [
      "TimeRangePicker",
      {
        a: "Last hour",
        aValue: { from: "now-1h", to: "now" },
        b: "Past hour",
        bValue: { from: "now-1h", to: "now" },
      },
      { aEvery: 0, bEvery: 0, aOpen: false, bOpen: false },
    ],
    ["TokenSearch", { a: "", b: "printer" }, { bQuery: "printer" }],
    [
      "TreeSelect",
      { a: "fr", bIds: ["fr"], aText: "Europe", bText: "Europe" },
      { aPath: ["eu", "fr"], bIds: ["eu", "fr"] },
    ],
    [
      "ToolbarSearch",
      { a: "", b: "database" },
      { aIds: ["a", "b"], bIds: ["b"] },
    ],
    ["Tooltip", { a: true, b: false }],
  ])("%s settles", async (component, initial, expected = initial) => {
    const state = await renderBound(component, { ...initial });

    expect(state).toMatchObject(expected);
  });

  it.each([
    ["ContentSwitcher", "tab"],
    ["ProgressIndicator", "button"],
    ["Tabs", "tab"],
    ["TabsVertical", "tab"],
  ])("%s settles after a click", async (component, role) => {
    const state = await renderBound(component, { a: "a1", b: "b2" });

    await user.click(screen.getAllByRole(role, { name: /^2/ })[0]);
    await flushMacrotask();

    expect(state).toEqual({ a: "a2", b: "b2" });
  });

  it("opens an empty ToolbarSearch", async () => {
    const state = await renderBound("ToolbarSearch", { a: "", b: "" });

    await user.click(screen.getAllByRole("searchbox")[0]);
    await flushMacrotask();

    expect(state).toMatchObject({ aExpanded: true, bExpanded: false });
  });

  it("keeps the focus in the Search that opened last", async () => {
    const state = await renderBound("Search", {
      a: false,
      aValue: "",
      b: true,
      bValue: "printer",
    });

    await user.click(screen.getByRole("button", { name: "a" }));
    await flushMacrotask();

    expect(state).toMatchObject({ a: true, b: true });
    expect(screen.getAllByRole("searchbox")[0]).toHaveFocus();
  });
});
