/* eslint-disable no-await-in-loop -- each click waits for the tab before the next */
import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import TabsAwaitLabel from "./TabsAwaitLabel.async.svelte5.test.svelte";

async function addAndSelectTabs(awaitLabel: boolean) {
  render(TabsAwaitLabel, { awaitLabel });
  const add = await screen.findByRole("button", { name: "Add" });

  for (const id of ["f1", "f2", "f3"]) {
    await user.click(add);
    expect(
      await screen.findByRole("tab", { name: id, selected: true }),
    ).toBeInTheDocument();
  }

  for (const id of ["f0", "f2", "f3"]) {
    await user.click(screen.getByRole("tab", { name: id }));
    expect(
      await screen.findByRole("tab", { name: id, selected: true }),
    ).toBeInTheDocument();
  }
}

describe("Tabs added after mount under experimental.async", () => {
  it("selects each added tab", async () => {
    await addAndSelectTabs(false);
  });

  // Svelte before 5.62.0 never rendered items added to a keyed `each`
  // whose direct child component has an awaited prop.
  // https://github.com/carbon-design-system/carbon-components-svelte/discussions/6032
  it("selects each added tab with an awaited label", async () => {
    await addAndSelectTabs(true);
  });
});
