import { fireEvent, render, within } from "@testing-library/svelte";
import Dropdown from "carbon-components-svelte/Dropdown/Dropdown.svelte";
import { task } from "ostia";
import { buildItems } from "./fixtures/items";

const items1000 = buildItems(1000);

// Two Dropdowns share the document, so each query is scoped to its container.
const notVirtualized = render(Dropdown, {
  props: {
    items: items1000,
    selectedId: "0",
    labelText: "Contact",
    virtualize: false,
    open: true,
  },
});
const notVirtualizedCombobox = within(notVirtualized.container).getByRole(
  "combobox",
);

const virtualized = render(Dropdown, {
  props: {
    items: items1000,
    selectedId: "0",
    labelText: "Contact",
    open: true,
  },
});
const virtualizedCombobox = within(virtualized.container).getByRole("combobox");

task("ArrowDown highlight, Dropdown 1000 items (not virtualized)", () => {
  fireEvent.keyDown(notVirtualizedCombobox, { key: "ArrowDown" });
});

task("ArrowDown highlight, Dropdown 1000 items (virtualized)", () => {
  fireEvent.keyDown(virtualizedCombobox, { key: "ArrowDown" });
});
