import { render, screen, within } from "@testing-library/svelte";
import MultiSelect from "carbon-components-svelte/MultiSelect/MultiSelect.svelte";
import { matchWords } from "carbon-components-svelte/utils/match-words";
import type { ComponentProps } from "svelte";
import { user } from "../utils/user";

const items = [
  { id: "all", text: "All servers", isSelectAll: true },
  { id: "0", text: "cache-prod" },
  { id: "1", text: "old-db-prod" },
  { id: "2", text: "db-prod" },
  { id: "3", text: "db-test" },
];

function setup(props: Partial<ComponentProps<MultiSelect>> = {}) {
  render(MultiSelect, {
    props: {
      labelText: "Servers",
      items,
      filterable: true,
      search: matchWords,
      ...props,
    },
  });
  return screen.getByRole("combobox");
}

const optionNames = (root: HTMLElement = document.body) =>
  within(root)
    .queryAllByRole("option")
    .map((option) => option.textContent?.trim());

const checked = () =>
  screen
    .getAllByRole("option", { selected: true })
    .map((option) => option.textContent?.trim());

const highlighted = () =>
  document
    .getElementById(
      screen.getByRole("combobox").getAttribute("aria-activedescendant") ?? "",
    )
    ?.textContent?.trim();

describe("MultiSelect search", () => {
  it("lists the best first, below the select-all row, and picks with Enter", async () => {
    const input = setup();
    await user.type(input, "prod db");

    expect(optionNames()).toEqual(["All servers", "db-prod", "old-db-prod"]);
    expect(highlighted()).toBe("db-prod");

    await user.keyboard("{Enter}");
    expect(checked()).toEqual(["db-prod"]);
  });

  it("leaves the highlight where an option was picked", async () => {
    const input = setup();
    await user.type(input, "prod db{ArrowDown}{Enter}");
    expect(checked()).toEqual(["old-db-prod"]);
    expect(highlighted()).toBe("old-db-prod");
  });

  it("selects only what was found with the select-all row", async () => {
    const input = setup();
    await user.type(input, "prod db");
    await user.click(screen.getByRole("option", { name: "All servers" }));
    await user.clear(input);
    expect(checked()).toEqual(["db-prod", "old-db-prod"]);
  });

  it("offers similar items without the select-all row", async () => {
    const input = setup();
    await user.type(input, "cahce");
    expect(
      optionNames(
        screen.getByRole("group", {
          name: 'No match for "cahce". Similar:',
        }),
      ),
    ).toEqual(["cache-prod"]);
    expect(optionNames()).toHaveLength(1);
  });

  it("follows a search that is swapped while the menu is open", async () => {
    const { rerender } = render(MultiSelect, {
      props: {
        labelText: "Servers",
        items,
        filterable: true,
        search: matchWords,
      },
    });
    await user.type(screen.getByRole("combobox"), "db");
    await rerender({ search: () => ({ items: [items[1]] }) });
    expect(optionNames()).toEqual(["All servers", "cache-prod"]);
  });
});

describe("MultiSelect recentIds", () => {
  it.each([{ filterable: true }, { filterable: false }])(
    "shows the recent items on top with filterable $filterable",
    async ({ filterable }) => {
      const input = setup({ filterable, recentIds: ["3"] });
      await user.click(input);

      expect(
        optionNames(screen.getByRole("group", { name: "Recent" })),
      ).toEqual(["db-test"]);
      expect(optionNames(screen.getByRole("group", { name: "All" }))).toEqual([
        "cache-prod",
        "db-prod",
        "old-db-prod",
      ]);

      // A picked item stays in its place.
      await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      expect(checked()).toEqual(["db-test"]);
      expect(
        optionNames(screen.getByRole("group", { name: "Recent" })),
      ).toEqual(["db-test"]);
    },
  );
});
