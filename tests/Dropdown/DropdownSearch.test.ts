import { render, screen, waitFor, within } from "@testing-library/svelte";
import type Dropdown from "carbon-components-svelte/Dropdown/Dropdown.svelte";
import { matchWords } from "carbon-components-svelte/utils/match-words";
import type { ComponentProps } from "svelte";
import { user } from "../utils/user";
import DropdownSearch from "./DropdownSearch.test.svelte";

const items = [
  { id: "norvik", text: "Norvik Fasteners", group: "With a contract" },
  { id: "kessler", text: "Kessler Dichtungen", group: "With a contract" },
  { id: "ostsee", text: "Ostsee Guss", group: "On request", disabled: true },
  { id: "weser", text: "Weserflug Guss", group: "On request" },
];

function setup(props: Partial<ComponentProps<Dropdown>> = {}) {
  const onSelect = vi.fn();
  const onClose = vi.fn();
  const { rerender } = render(DropdownSearch, {
    labelText: "Supplier",
    items,
    selectedId: "norvik",
    search: matchWords,
    searchLabelText: "Find a supplier",
    ...props,
    onselect: onSelect,
    onclose: onClose,
  });
  return {
    field: screen.getByRole("combobox", { name: "Supplier" }),
    onSelect,
    onClose,
    rerender,
  };
}

const search = () => screen.getByRole("combobox", { name: "Find a supplier" });

const optionTexts = () =>
  screen.queryAllByRole("option").map((option) => option.textContent?.trim());

const highlighted = () =>
  document
    .getElementById(search().getAttribute("aria-activedescendant") ?? "")
    ?.textContent?.trim();

describe("Dropdown search", () => {
  it("opens a dialog with the search focused and the choice highlighted", async () => {
    const { field } = setup();
    expect(field).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(field);

    const dialog = screen.getByRole("dialog", { name: "Supplier" });
    expect(field).toHaveAttribute("aria-controls", dialog.id);
    expect(search()).toHaveFocus();
    expect(within(dialog).getByRole("listbox")).not.toContainElement(search());
    expect(highlighted()).toBe("Norvik Fasteners");
  });

  it("starts the search with what is typed on the closed field", async () => {
    const { field, onSelect } = setup();
    field.focus();
    await user.keyboard("guss");

    expect(search()).toHaveValue("guss");
    expect(optionTexts()).toEqual(["Ostsee Guss", "Weserflug Guss"]);
    expect(screen.getAllByRole("group")).toHaveLength(1);
    // The first one that can be chosen.
    expect(highlighted()).toBe("Weserflug Guss");
    expect(field).toHaveTextContent("Norvik Fasteners");

    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(field).toHaveTextContent("Weserflug Guss");
    expect(field).toHaveFocus();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("moves through the options from the search", async () => {
    const { field } = setup();
    await user.click(field);
    await user.keyboard("{ArrowDown}");
    expect(highlighted()).toBe("Kessler Dichtungen");
    await user.keyboard("{PageDown}");
    expect(highlighted()).toBe("Weserflug Guss");
    expect(search()).toHaveFocus();
  });

  it.each(["{Escape}", "{Tab}"])(
    "%s closes the menu and keeps the choice",
    async (key) => {
      const { field, onSelect, onClose } = setup();
      await user.click(field);
      await user.keyboard(`kess${key}`);

      expect(onClose.mock.lastCall?.[0]).toEqual({
        trigger: "escape-key",
      });
      expect(onSelect).not.toHaveBeenCalled();
      expect(field).toHaveTextContent("Norvik Fasteners");
      if (key === "{Escape}") expect(field).toHaveFocus();

      await user.click(field);
      expect(search()).toHaveValue("");
      expect(optionTexts()).toHaveLength(4);
    },
  );

  it("offers similar names under a line that says so", async () => {
    const { field } = setup();
    await user.click(field);
    await user.keyboard("kesler");

    expect(
      screen.getByRole("group", { name: 'No match for "kesler". Similar:' }),
    ).toBeInTheDocument();
    expect(optionTexts()).toEqual(["Kessler Dichtungen"]);
  });

  it("says that nothing was found, and clears the search", async () => {
    const { field } = setup({ noResultsText: "No supplier" });
    await user.click(field);
    await user.keyboard("dalian");

    expect(screen.getByText("No supplier")).toBeInTheDocument();
    expect(search()).not.toHaveAttribute("aria-activedescendant");
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("No results"),
    );

    await user.click(
      screen.getByRole("button", { name: "Clear search input" }),
    );
    expect(search()).toHaveFocus();
    expect(optionTexts()).toHaveLength(4);
    expect(highlighted()).toBe("Norvik Fasteners");
  });

  it("keeps the highlight when the items load again", async () => {
    const { field, rerender } = setup();
    await user.click(field);
    await user.keyboard("{ArrowDown}");
    await rerender({ items: items.map((item) => ({ ...item })) });
    expect(highlighted()).toBe("Kessler Dichtungen");

    await user.keyboard("guss");
    await rerender({ items: items.slice(0, 2) });
    expect(search()).not.toHaveAttribute("aria-activedescendant");
    await rerender({ items });
    expect(highlighted()).toBe("Weserflug Guss");
  });

  it("keeps the highlight on its item when others come before it or go", async () => {
    const { field, rerender } = setup();
    await user.click(field);
    await user.keyboard("{ArrowDown}");
    const added = {
      id: "arden",
      text: "Arden Lager",
      group: "With a contract",
    };
    await rerender({ items: [added, ...items] });
    expect(highlighted()).toBe("Kessler Dichtungen");

    await rerender({ items: items.slice(1, 2) });
    expect(highlighted()).toBe("Kessler Dichtungen");
  });

  it("returns the focus after a press on an option", async () => {
    const { field } = setup();
    await user.click(field);
    await user.click(screen.getByRole("option", { name: "Norvik Fasteners" }));
    expect(field).toHaveFocus();
    await user.click(field);
    await user.click(
      screen.getByRole("option", { name: "Kessler Dichtungen" }),
    );
    expect(field).toHaveFocus();
    expect(field).toHaveTextContent("Kessler Dichtungen");
  });
});
