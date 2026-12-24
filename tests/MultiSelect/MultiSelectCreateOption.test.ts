import { render, screen } from "@testing-library/svelte";
import { matchWords } from "carbon-components-svelte/utils/match-words.js";
import { user } from "../utils/user";
import MultiSelectCreateOption from "./MultiSelectCreateOption.test.svelte";

const createRow = () => screen.queryByRole("option", { name: /^Create/ });

async function type(text: string, props = {}) {
  const onCreate = vi.fn();
  render(MultiSelectCreateOption, { props: { onCreate, ...props } });
  const input = screen.getByRole("combobox");
  await user.click(input);
  await user.type(input, text);
  return { input, onCreate };
}

describe("MultiSelect create option", () => {
  it("adds the typed item, clears the text and stays open", async () => {
    const { input, onCreate } = await type(" Teams ");

    expect(screen.queryByText("No results")).not.toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: 'Create "Teams"' }));

    expect(onCreate.mock.calls).toEqual([["Teams"]]);
    expect(input).toHaveValue("");
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(input).toHaveFocus();
    expect(screen.getByRole("option", { name: "Teams" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(createRow()).not.toBeInTheDocument();
  });

  it("creates on Enter when no option is highlighted", async () => {
    const { onCreate } = await type("a");

    await user.keyboard("{Enter}");

    expect(onCreate.mock.calls).toEqual([["a"]]);
  });

  it("is the last option that the arrow keys reach", async () => {
    const { input, onCreate } = await type("a");

    await user.keyboard("{ArrowUp}");
    expect(input).toHaveAttribute("aria-activedescendant", createRow()?.id);
    expect(createRow()).toHaveClass("bx--list-box__menu-item--highlighted");

    await user.keyboard("{ArrowDown}");
    expect(input).toHaveAttribute(
      "aria-activedescendant",
      screen.getAllByRole("option")[0].id,
    );

    await user.keyboard("{ArrowUp}{Enter}");
    expect(onCreate.mock.calls).toEqual([["a"]]);
  });

  it.each([
    ["an item has the name", "slack", {}],
    [
      "the limit is reached",
      "Teams",
      { selectedIds: ["0"], maxSelectedItems: 1 },
    ],
    ["it is not allowed", "Teams", { allowCustomValue: false }],
  ])("has no row when %s", async (_, text, props) => {
    const { onCreate } = await type(text, props);

    expect(createRow()).not.toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(onCreate).not.toHaveBeenCalled();
  });

  it("creates on Enter instead of picking a similar item", async () => {
    const { onCreate } = await type("Slakc", { search: matchWords });

    expect(screen.getByRole("option", { name: "Slack" })).toBeVisible();
    await user.keyboard("{Enter}");

    expect(onCreate.mock.calls).toEqual([["Slakc"]]);
  });

  it("counts the row in the set of a virtualized menu", async () => {
    await type("Item", {
      virtualize: true,
      items: Array.from({ length: 500 }, (_, i) => ({
        id: String(i),
        text: `Item ${i + 1}`,
      })),
    });

    expect(createRow()).toHaveAttribute("aria-posinset", "501");
    for (const option of screen.getAllByRole("option")) {
      expect(option).toHaveAttribute("aria-setsize", "501");
    }
  });
});
