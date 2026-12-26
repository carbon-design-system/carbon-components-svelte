import { render, screen, within } from "@testing-library/svelte";
import type { DataTableFilter } from "carbon-components-svelte/DataTable/column-filters.js";
import { tick } from "svelte";
import { stubViewport } from "../utils/match-media";
import { user } from "../utils/user";
import FilterPanelKeys from "./FilterPanel.keys.test.svelte";
import FilterPanel from "./FilterPanel.test.svelte";

const eq = (key: string, ...values: string[]): DataTableFilter => ({
  key,
  op: "eq",
  values,
});
const group = (name: string) => within(screen.getByRole("group", { name }));
const tags = () =>
  [...document.querySelectorAll("main .bx--tag__label")].map((tag) =>
    tag.textContent?.trim(),
  );
const button = (name: string) => screen.getByRole("button", { name });
const option = (name: string) => screen.getByRole("checkbox", { name });

function setup(props = {}) {
  const onchange = vi.fn();
  render(FilterPanel, { props: { onchange, ...props } });
  return { onchange, last: () => onchange.mock.lastCall?.[0] };
}

describe("FilterPanel", () => {
  beforeEach(() => {
    stubViewport(1200);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("names the group of a facet whose key has a space", () => {
    render(FilterPanelKeys);
    expect(
      screen.getByRole("group", { name: "Service group" }),
    ).toBeInTheDocument();
  });

  it("filters at once, and counts with the other groups only", async () => {
    const { onchange, last } = setup();
    await user.click(option("Baltica 10"));
    await user.click(option("Ardennes 11"));
    expect(last()).toEqual([eq("bank", "Baltica", "Ardennes")]);
    expect(onchange).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("radio", { name: "Rejected 2" })).toBeVisible();

    await user.click(option("Baltica 10"));
    expect(last()).toEqual([eq("bank", "Ardennes")]);
    await user.click(option("Ardennes 11"));
    expect(last()).toEqual([]);
  });

  it("lets people choose an option without results", async () => {
    const { last } = setup();
    await user.click(screen.getByRole("radio", { name: "Held 0" }));
    expect(last()).toEqual([eq("status", "held")]);
    await user.click(screen.getByRole("radio", { name: "Any" }));
    expect(last()).toEqual([]);
  });

  it("shows the first options of a long list, and all of them with the same button", async () => {
    setup({ filters: [eq("bank", "Kaupunki")] });
    const names = () =>
      group("Bank")
        .getAllByRole("checkbox")
        .map((item) => (item as HTMLInputElement).value);
    expect(names()).toHaveLength(7);
    expect(names()).toContain("Kaupunki");

    const showAll = button("Show all 11");
    await user.click(showAll);
    expect(names()).toHaveLength(11);
    expect(showAll).toHaveTextContent("Show fewer");
    expect(showAll).toHaveFocus();

    await user.type(screen.getByRole("searchbox"), "GAR");
    expect(names()).toEqual(["Garda"]);
    await user.type(screen.getByRole("searchbox"), "x");
    expect(screen.getByText("Nothing matches “GARx”.")).toBeInTheDocument();
  });

  it("clears one group, and moves the focus into it", async () => {
    const { last } = setup({
      filters: [eq("bank", "Ardennes"), eq("status", "settled")],
    });
    await user.click(button("Clear Status"));
    expect(last()).toEqual([eq("bank", "Ardennes")]);
    expect(screen.getByRole("radio", { name: "Any" })).toHaveFocus();
  });

  it("keeps a value of an old address in the list, to remove it", async () => {
    const { last } = setup({ filters: [eq("bank", "Old bank")] });
    await user.click(option("Old bank 0"));
    expect(last()).toEqual([]);
  });

  it("shows a filter it can't edit as a tag, and leaves it alone", async () => {
    const negated = { ...eq("bank", "Forli"), negated: true };
    const { last } = setup({ filters: [negated] });
    await user.click(option("Ardennes 11"));
    expect(last()).toEqual([eq("bank", "Ardennes"), negated]);

    await user.click(
      group("Bank").getByRole("button", {
        name: "Remove filter Bank: not Forli",
      }),
    );
    expect(last()).toEqual([eq("bank", "Ardennes")]);
  });

  it("adds a group with the choice it depends on, and keeps it while it filters", async () => {
    setup();
    expect(screen.queryByRole("group", { name: "Reason" })).toBeNull();
    await user.click(screen.getByRole("radio", { name: "Rejected 11" }));
    await user.click(option("Closed account 11"));
    await user.click(screen.getByRole("radio", { name: "Any" }));
    expect(option("Closed account 11")).toBeChecked();
    await user.click(option("Closed account 11"));
    expect(screen.queryByRole("group", { name: "Reason" })).toBeNull();
  });

  it("reads a range from two fields, in either order", async () => {
    const { onchange, last } = setup();
    const amount = group("Amount");
    const from = amount.getByRole("textbox", { name: "From" });
    await user.type(from, "80");
    expect(onchange).not.toHaveBeenCalled();
    await user.tab();
    expect(last()).toEqual([{ key: "amount", op: "gte", values: [80] }]);
    await user.type(amount.getByRole("textbox", { name: "To" }), "20");
    await user.tab();
    expect(last()).toEqual([
      { key: "amount", op: "between", values: [20, 80] },
    ]);
    expect(from).toHaveValue("20");
  });

  it("marks the bars of the range", () => {
    setup({ filters: [{ key: "amount", op: "between", values: [60, 90] }] });
    const chart = screen.getByRole("img", {
      name: "Most results are from 0 to 50",
    });
    expect(
      Array.from(chart.children, (bar) =>
        bar.classList.contains("bx--filter-panel__bar--chosen"),
      ),
    ).toEqual([false, true, false]);
  });

  it("chooses the options below a branch", async () => {
    const { last } = setup();
    await user.click(
      within(screen.getByRole("treeitem", { name: /Euro area/ })).getAllByRole(
        "checkbox",
        { hidden: true },
      )[0],
    );
    expect(last()).toEqual([eq("type", "sepa", "instant")]);
    expect(tags()).toEqual(["Type: Euro area"]);
  });

  it("waits for Apply in batch mode, and takes the choices back with Reset", async () => {
    const { onchange, last } = setup({
      mode: "batch",
      filters: [eq("bank", "Ardennes")],
    });
    await user.click(option("Baltica 10"));
    await user.click(button("Reset"));
    expect(option("Baltica 10")).not.toBeChecked();

    await user.click(option("Baltica 10"));
    expect(onchange).not.toHaveBeenCalled();
    await user.click(button("Apply"));
    expect(last()).toEqual([eq("bank", "Ardennes", "Baltica")]);
  });

  it("follows filters that change elsewhere", async () => {
    setup({ mode: "batch", filters: [eq("bank", "Ardennes")] });
    await user.click(option("Baltica 10"));
    await user.click(button("Remove filter Bank: Ardennes"));
    expect(option("Ardennes 11")).not.toBeChecked();
    expect(option("Baltica 10")).not.toBeChecked();
  });

  it("announces the number of results after the last of several choices", async () => {
    vi.useFakeTimers();
    try {
      setup();
      const status = () =>
        screen
          .getAllByRole("status")
          .map((item) => item.textContent)
          .join("");
      await vi.advanceTimersByTimeAsync(1000);
      expect(status()).toBe("");
      option("Ardennes 11").click();
      await vi.advanceTimersByTimeAsync(500);
      option("Baltica 10").click();
      await vi.advanceTimersByTimeAsync(500);
      expect(status()).toBe("");
      await vi.advanceTimersByTimeAsync(400);
      expect(status()).toBe("21 results");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("FilterPanel dates", () => {
  beforeEach(() => {
    stubViewport(1200);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("waits for the second day, or until the calendar closes", async () => {
    const { onchange, last } = setup();
    const pick = (name: string) =>
      user.click(
        document.querySelector(`[aria-label="${name}"]`) as HTMLElement,
      );
    await user.click(group("Due").getByRole("textbox", { name: "From" }));
    await pick("Monday, December 7, 2026");
    expect(onchange).not.toHaveBeenCalled();
    await pick("Friday, December 11, 2026");
    await tick();
    expect(last()).toEqual([
      { key: "due", op: "between", values: ["2026-12-07", "2026-12-11"] },
    ]);

    await user.click(button("Clear Due"));
    await user.click(group("Due").getByRole("textbox", { name: "From" }));
    await pick("Tuesday, December 8, 2026");
    expect(last()).toEqual([]);
    await user.keyboard("{Escape}");
    await tick();
    expect(last()).toEqual([{ key: "due", op: "gte", values: ["2026-12-08"] }]);
  });
});

describe("AppliedFilters", () => {
  beforeEach(() => {
    stubViewport(1200);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("has a tag for each choice, and one for more than three", async () => {
    const { rerender } = render(FilterPanel, {
      props: { filters: [eq("bank", "Garda", "Elbe", "Forli")] },
    });
    expect(tags()).toEqual(["Bank: Elbe", "Bank: Forli", "Bank: Garda"]);
    await rerender({ filters: [eq("bank", "Garda", "Elbe", "Forli", "Jura")] });
    expect(tags()).toEqual(["Bank: Elbe and 3 more"]);
  });

  it("removes one choice, and moves the focus to the next tag", async () => {
    setup({
      filters: [
        eq("bank", "Ardennes", "Baltica"),
        { key: "amount", op: "between", values: ["", 80] },
      ],
    });
    expect(tags()).toEqual([
      "Bank: Ardennes",
      "Bank: Baltica",
      "Amount: up to 80",
    ]);
    await user.click(button("Remove filter Bank: Baltica"));
    expect(tags()).toEqual(["Bank: Ardennes", "Amount: up to 80"]);
    expect(button("Remove filter Amount: up to 80")).toHaveFocus();
    expect(option("Ardennes 11")).toBeChecked();

    await user.click(button("Remove filter Bank: Ardennes"));
    expect(button("Remove filter Amount: up to 80")).toHaveFocus();
  });

  it("clears all from two tags on, and keeps the focus", async () => {
    setup({ filters: [eq("bank", "Ardennes"), eq("status", "settled")] });
    await user.click(button("Clear all"));
    expect(tags()).toEqual([]);
    const bar = screen.getByRole("group", { name: "Active filters" });
    expect(bar).toHaveFocus();
    expect(bar).toHaveTextContent("No active filters");

    await user.click(option("Ardennes 11"));
    expect(screen.queryByRole("button", { name: "Clear all" })).toBeNull();
  });
});

describe("FilterFlyout", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows how many results wait behind it, and closes", async () => {
    stubViewport(390);
    setup();
    expect(screen.queryByRole("checkbox")).toBeNull();
    await user.click(button("Open"));
    const dialog = within(screen.getByRole("dialog", { name: "Filters" }));
    await user.click(dialog.getByRole("radio", { name: "Held 0" }));
    expect(button("Nothing matches")).toBeEnabled();
    await user.click(dialog.getByRole("radio", { name: "Rejected 11" }));
    await user.click(button("Show 11 results"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button("Open")).toHaveFocus();
    expect(tags()).toEqual(["Status: Rejected"]);
  });

  it("applies what waits with the same button", async () => {
    stubViewport(390);
    const { onchange, last } = setup({ mode: "batch" });
    await user.click(button("Open"));
    await user.click(option("Ardennes 11"));
    expect(onchange).not.toHaveBeenCalled();
    await user.click(button("Show 11 results"));
    expect(last()).toEqual([eq("bank", "Ardennes")]);
  });

  it("keeps the choices that wait for Apply when a tablet turns", async () => {
    const viewport = stubViewport(1100);
    const { last } = setup({ mode: "batch" });
    await user.click(option("Ardennes 11"));
    viewport.setWidth(800);
    await tick();
    await user.click(button("Open"));
    expect(option("Ardennes 11")).toBeChecked();
    await user.click(button("Back"));
    viewport.setWidth(1100);
    await tick();
    await user.click(button("Apply"));
    expect(last()).toEqual([eq("bank", "Ardennes")]);
  });
});
