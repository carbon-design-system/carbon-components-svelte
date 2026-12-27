import { cleanup, render } from "@testing-library/svelte";
import { userEvent } from "@testing-library/user-event";
import ComboBox from "carbon-components-svelte/ComboBox/ComboBox.svelte";
import { task } from "ostia";
import { buildItems } from "./fixtures/items";

// A closed menu mounts no options, so every case opens it.
const items100 = buildItems(100);
const items1000 = buildItems(1000);

// Reused across iterations so the benchmark measures ComboBox, not the cost
// of setting up userEvent.
const user = userEvent.setup();

// 100 items is at the auto-virtualization cutoff (virtualize kicks in
// above 100), so this mounts every menu item.
task("mount open ComboBox, 100 items", () => {
  render(ComboBox, {
    props: { items: items100, placeholder: "Options", open: true },
  });
  cleanup();
});

task("mount open ComboBox, 1000 items (virtualized default)", () => {
  render(ComboBox, {
    props: { items: items1000, placeholder: "Options", open: true },
  });
  cleanup();
});

task("mount open ComboBox, 1000 items, virtualize disabled", () => {
  render(ComboBox, {
    props: {
      items: items1000,
      placeholder: "Options",
      open: true,
      virtualize: false,
    },
  });
  cleanup();
});

task("mount + click-open ComboBox, 1000 items", async () => {
  const { getByRole } = render(ComboBox, {
    props: { items: items1000, placeholder: "Options" },
  });

  await user.click(getByRole("combobox"));

  cleanup();
});
