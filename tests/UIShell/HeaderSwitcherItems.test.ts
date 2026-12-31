import { render, screen, within } from "@testing-library/svelte";
import { matchWords } from "carbon-components-svelte/utils/match-words.js";
import { type ComponentProps, tick } from "svelte";
import { user } from "../utils/user";
import HeaderSwitcherItems from "./HeaderSwitcherItems.test.svelte";

const names = [
  "Finance Europe",
  "Finance Germany",
  "Finance France",
  "Retail Europe",
  "Retail Germany",
  "Retail France",
  "Logistics Europe",
  "Logistics Germany",
  "Logistics France",
  "Research Europe",
];
const many = names.map((text, i) => ({
  id: `a${i}`,
  text,
  description: `${2041177 + 7919 * i}, Editor`,
}));
type Item = (typeof many)[number] & { group?: string; href?: string };
const few = many.slice(0, 3);

type Props = Partial<ComponentProps<HeaderSwitcherItems>>;

function setup({
  items = many,
  selectedId = "a0",
  ...rest
}: Props & { items?: Item[] } = {}) {
  const { switcher, ...own } = rest;
  return render(HeaderSwitcherItems, {
    selectedId,
    ...own,
    switcher: { items, search: matchWords, ...switcher },
  });
}

const trigger = () => screen.getByRole("button", { expanded: false });
const optionNames = () =>
  screen
    .getAllByRole("option")
    .map((option) => option.querySelector("bdi")?.textContent);
const highlighted = () => {
  const id = document.activeElement?.getAttribute("aria-activedescendant");
  return id
    ? document.getElementById(id)?.querySelector("bdi")?.textContent
    : null;
};

describe("HeaderSwitcher with items", () => {
  it("names the trigger after the selected item, unless text does", async () => {
    const { rerender } = setup();
    expect(trigger()).toHaveTextContent("Finance Europe");

    await rerender({ selectedId: "a1" });
    expect(trigger()).toHaveTextContent("Finance Germany");

    await rerender({
      switcher: { items: many, search: matchWords, text: "Mine" },
    });
    expect(trigger()).toHaveTextContent("Mine");
  });

  it("puts the focus on a short list, with the current item highlighted", async () => {
    setup({ items: few, selectedId: "a1" });
    await user.click(trigger());

    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.getByRole("listbox")).toHaveFocus();
    expect(highlighted()).toBe("Finance Germany");
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent(
      "Finance Germany",
    );

    await user.keyboard("{ArrowDown}");
    expect(highlighted()).toBe("Finance France");
    await user.keyboard("f");
    expect(highlighted()).toBe("Finance Europe");
  });

  it("shows the field from searchThreshold on, and only with search", async () => {
    const { rerender } = setup({ switcher: { searchThreshold: 11 } });
    await user.click(trigger());
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

    await rerender({
      switcher: { items: many, search: matchWords, searchThreshold: 10 },
    });
    expect(screen.getByRole("combobox")).toHaveFocus();

    await rerender({ switcher: { items: many, search: undefined } });
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("finds by name and number, and picks the first one with Enter", async () => {
    const onSelect = vi.fn();
    setup({ onSelect });
    await user.click(trigger());
    expect(highlighted()).toBeNull();

    await user.keyboard("ger");
    expect(optionNames()).toEqual([
      "Finance Germany",
      "Retail Germany",
      "Logistics Germany",
    ]);
    await user.keyboard("{Escape}");
    expect(screen.getAllByRole("option")).toHaveLength(10);

    await user.keyboard("2064934");
    expect(optionNames()).toEqual(["Retail Europe"]);
    await user.keyboard("{Enter}");

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0].detail).toEqual({
      selectedId: "a3",
      selectedItem: many[3],
    });
    expect(screen.getByTestId("selected")).toHaveTextContent("a3");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("closes with the second Escape", async () => {
    setup();
    await user.click(trigger());
    await user.keyboard("ger{Escape}");
    expect(screen.getByRole("combobox")).toHaveValue("");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("shows three recent items without the current one", async () => {
    setup({ recentIds: ["gone", "a4", "a0", "a7", "a2", "a5"] });
    await user.click(trigger());

    const recent = screen.getByRole("group", { name: "Last used" });
    expect(within(recent).getAllByRole("option")).toHaveLength(3);
    expect(optionNames().slice(0, 3)).toEqual([
      "Retail Germany",
      "Logistics Germany",
      "Finance France",
    ]);
    const all = screen.getByRole("group", { name: "All 10" });
    expect(within(all).getAllByRole("option")).toHaveLength(10);

    await user.keyboard("{ArrowDown}{Enter}");
    expect(screen.getByTestId("selected")).toHaveTextContent("a4");
  });

  it("remembers the choice and the item before it", async () => {
    setup({ recentIds: ["gone", "a4", "a5", "a6", "a7"] });
    await user.click(trigger());
    await user.click(screen.getAllByRole("option", { name: /Retail Eur/ })[0]);
    expect(screen.getByTestId("recent")).toHaveTextContent("a3,a0,gone,a4,a5");
  });

  it("keeps everything when select is canceled", async () => {
    setup({
      items: few,
      recentIds: ["a2"],
      onSelect: (event: CustomEvent) => event.preventDefault(),
    });
    await user.click(trigger());
    await user.click(screen.getByRole("option", { name: /Germany/ }));

    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(screen.getByTestId("selected")).toHaveTextContent("a0");
    expect(screen.getByTestId("recent")).toHaveTextContent("a2");
  });

  it("closes without select on the current item", async () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    setup({ items: few, onSelect, onClose });
    await user.click(trigger());
    await user.keyboard("{Enter}");
    expect(onSelect).not.toHaveBeenCalled();
    expect(onClose.mock.calls[0][0].detail).toEqual({ trigger: "select" });
  });

  it("leaves a click that opens a link in a new tab alone", async () => {
    const onSelect = vi.fn();
    setup({
      items: few.map((item) => ({ ...item, href: `#${item.id}` })),
      onSelect,
    });
    await user.click(trigger());
    const link = screen.getByRole("option", { name: /Germany/ });
    expect(link).toHaveAttribute("href", "#a1");

    await user.keyboard("{Meta>}");
    await user.click(link);
    await user.keyboard("{ArrowDown}{Enter}{/Meta}");
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("stops the link when select is canceled", async () => {
    setup({
      items: few.map((item) => ({ ...item, href: `#${item.id}` })),
      onSelect: (event: CustomEvent) => event.preventDefault(),
    });
    await user.click(trigger());
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    screen.getByRole("option", { name: /Germany/ }).dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
  });

  it("reaches the slot with Tab", async () => {
    setup({ footer: true });
    await user.click(trigger());
    await user.keyboard("{Tab}");
    expect(
      screen.getByRole("button", { name: "Create account" }),
    ).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(
      screen.getByRole("button", { name: "Manage accounts" }),
    ).toHaveFocus();
  });

  it("moves from placeholder rows to the items", async () => {
    const { rerender } = setup({ items: [], switcher: { status: "loading" } });
    await user.click(trigger());
    const list = screen.getByRole("listbox");
    expect(list).toHaveFocus();
    expect(list).toHaveAttribute("aria-busy", "true");

    await rerender({ switcher: { items: many, search: matchWords } });
    expect(screen.getByRole("combobox")).toHaveFocus();
    expect(screen.getAllByRole("option")).toHaveLength(10);
  });

  it("keeps the items with an error, and the focus after a retry", async () => {
    const onRetry = vi.fn();
    const { rerender } = setup({
      items: few,
      onRetry,
      switcher: { status: "error" },
    });
    await user.click(trigger());
    expect(screen.getAllByRole("option")).toHaveLength(3);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    await rerender({ switcher: { items: few, status: "loading" } });
    expect(screen.getAllByRole("option")).toHaveLength(3);
    expect(screen.getByRole("listbox")).toHaveFocus();
  });

  it("groups the items, and drops the groups while searching", async () => {
    const items = many.map((item) => ({
      ...item,
      group: item.text.split(" ")[0],
    }));
    setup({ items });
    await user.click(trigger());
    expect(
      screen.getAllByRole("group", { name: /^(Fin|Ret|Log|Res)/ }),
    ).toHaveLength(4);
    await user.keyboard("ger");
    expect(
      screen.queryByRole("group", { name: "Retail" }),
    ).not.toBeInTheDocument();
  });

  it("says when nothing matches", async () => {
    setup();
    await user.click(trigger());
    await user.keyboard("oslo");
    await tick();
    expect(screen.getByText('No results for "oslo"')).toBeInTheDocument();
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });
});
