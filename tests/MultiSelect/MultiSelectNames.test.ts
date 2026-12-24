import { render, screen } from "@testing-library/svelte";
import { countFittingNames } from "../../src/MultiSelect/fit-names.js";
import { user } from "../utils/user";
import MultiSelectNames from "./MultiSelectNames.test.svelte";

const items = Array.from({ length: 12 }, (_, i) => ({
  id: `${i}`,
  text: `Server ${String(i + 1).padStart(2, "0")}`,
}));
const all = items.map((item) => item.id);
const field = () => screen.getByRole("combobox");
const shownNames = (container: HTMLElement) =>
  container.querySelector(".bx--multi-select__names")?.textContent?.trim();
const summary = (container: HTMLElement) =>
  container.querySelector(".bx--list-box__menu-summary");
const clearInMenu = (container: HTMLElement) =>
  summary(container)?.querySelector("button") ?? null;

describe("countFittingNames", () => {
  // 10px a letter
  const measure = (text: string) => text.length * 10;

  it.each([
    { room: 120, count: 2, why: "both fit without a count" },
    { room: 119, count: 1, why: "the second is 1px too wide" },
    { room: 77, count: 0, why: "+1 takes the room of the first" },
  ])("returns $count of 2 in $room px: $why", ({ room, count }) => {
    expect(countFittingNames(["Tokyo", "Osaka"], room, measure)).toBe(count);
  });

  it("keeps room for the count of the names left out", () => {
    const names = ["Tokyo", "Osaka", "Paris"];
    expect(countFittingNames(names, 147, measure)).toBe(1);
    expect(countFittingNames(names, 148, measure)).toBe(2);
  });
});

describe("MultiSelect selectionDisplay=names", () => {
  it.each([true, false])(
    "shows the names in place of the count, filterable: %s",
    (filterable) => {
      const { container } = render(MultiSelectNames, {
        props: { items, filterable, selectedIds: ["2", "1"] },
      });

      // Nothing has a width here, so only the first name is shown.
      expect(shownNames(container)).toBe("Server 02 +1");
      expect(
        screen.queryByRole("button", { name: "Clear all selected items" }),
      ).not.toBeInTheDocument();
      expect(field()).toHaveAccessibleDescription(
        /^2 selected: Server 02, Server 03\. To clear/,
      );
    },
  );

  it("reads up to ten names", () => {
    render(MultiSelectNames, { props: { items, selectedIds: all } });

    expect(field()).toHaveAccessibleDescription(
      /^12 selected: Server 01, .*Server 10\. /,
    );
  });

  it("gives the field to the typed text while the menu is open", async () => {
    const { container } = render(MultiSelectNames, {
      props: { items, filterable: true, selectedIds: ["1"] },
    });
    expect(field()).not.toHaveAttribute("placeholder");

    await user.click(field());

    expect(shownNames(container)).toBeUndefined();
    expect(field()).toHaveAttribute("placeholder", "Search servers");
  });

  it("clears at the end of the menu, and keeps it open", async () => {
    const onClear = vi.fn();
    const { container } = render(MultiSelectNames, {
      props: { items, selectedIds: ["0", "1"], onClear },
    });
    await user.click(field());
    expect(summary(container)).toHaveTextContent("2 selected");

    const clear = clearInMenu(container);
    assert(clear);
    await user.click(clear);

    expect(onClear).toHaveBeenCalledTimes(1);
    expect(screen.queryAllByRole("option", { selected: true })).toEqual([]);
    expect(field()).toHaveAttribute("aria-expanded", "true");
    expect(field()).toHaveFocus();
    expect(summary(container)).toHaveTextContent("0 selected");
    expect(clearInMenu(container)).toBeNull();
  });

  it("clears with a button that a touch screen reader finds", async () => {
    const onClear = vi.fn();
    const { container } = render(MultiSelectNames, {
      props: { items, selectedIds: ["0", "1"], onClear },
    });

    await user.click(screen.getByRole("button", { name: "Clear" }));

    expect(onClear).toHaveBeenCalledTimes(1);
    expect(shownNames(container)).toBeUndefined();
  });

  it("says what the limit is, and how to go on once it is reached", async () => {
    const { container } = render(MultiSelectNames, {
      props: { items, selectedIds: ["0"], maxSelectedItems: 2 },
    });
    await user.click(field());
    expect(summary(container)).toHaveTextContent("1 of 2 selected");

    await user.click(screen.getByRole("option", { name: "Server 02" }));
    expect(summary(container)).toHaveTextContent(
      "2 of 2. Remove one to select another",
    );
  });

  it("does not offer to clear when it is read-only", async () => {
    const { container } = render(MultiSelectNames, {
      props: { items, selectedIds: ["0"], readonly: true },
    });
    expect(field()).toHaveAccessibleDescription(
      "Read-only, 1 selected: Server 01",
    );
    await user.click(field());
    expect(clearInMenu(container)).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Clear" }),
    ).not.toBeInTheDocument();
  });
});

describe("MultiSelect selectAllText", () => {
  it("says how many items the row selects, and that they match", async () => {
    render(MultiSelectNames, {
      props: {
        items: [
          { id: "all", text: "All", isSelectAll: true },
          ...items,
          { id: "x", text: "Server 13", disabled: true },
        ],
        filterable: true,
        selectAllText: (count: number, query: string) =>
          query ? `All ${count} with ${query}` : `All ${count} servers`,
      },
    });
    await user.click(field());
    expect(
      screen.getByRole("option", { name: "All 12 servers" }),
    ).toBeVisible();

    await user.type(field(), "Server 1");
    expect(
      screen.getByRole("option", { name: "All 3 with Server 1" }),
    ).toBeVisible();
  });
});
