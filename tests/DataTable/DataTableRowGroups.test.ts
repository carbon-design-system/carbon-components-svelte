import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import DataTableRowGroups from "./DataTableRowGroups.test.svelte";
import { clickHeader } from "./helpers";

/** Each body row's cells that have text, joined. */
const body = () =>
  [...document.querySelectorAll("tbody tr")].map((row) =>
    [...row.querySelectorAll("th, td")]
      .map((cell) => cell.textContent?.replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .join(" | "),
  );

const names = () => body().map((row) => row.split(" | ")[0]);

const toggle = (name: string) =>
  user.click(screen.getByRole("button", { name }));

describe("DataTable groupBy", () => {
  it("puts rows under a heading with a count and totals", () => {
    render(DataTableRowGroups);
    expect(body()).toEqual([
      "Americas 3 | $90",
      "United States | Americas | $30",
      "Canada | Americas | $10",
      "Brazil | Americas | $50",
      "EMEA 2 | $60",
      "Germany | EMEA | $20",
      "Ireland | EMEA | $40",
    ]);
    const heading = document.querySelector("tbody th");
    const total = document.querySelector(
      "tbody .bx--table-row-group td:last-child",
    );
    expect(total?.getAttribute("headers")?.split(" ")).toEqual([
      screen.getByRole("columnheader", { name: /^Plan/ }).id,
      heading?.id,
    ]);
    // Headings don't count.
    expect(document.querySelector("[data-row='de']")).toHaveClass("index-3");
  });

  it.each([
    ["average", "$30", "$30"],
    ["min", "$10", "$20"],
    ["max", "$50", "$40"],
    [(rows: ReadonlyArray<unknown>) => rows.length * 2, "$6", "$4"],
  ] as const)("totals a column by %s", (summary, americas, emea) => {
    render(DataTableRowGroups, {
      summary,
      collapsedGroups: ["Americas", "EMEA"],
    });
    expect(body()).toEqual([`Americas 3 | ${americas}`, `EMEA 2 | ${emea}`]);
  });

  it("collapses one group, and all of them", async () => {
    const onGroup = vi.fn();
    const { component } = render(DataTableRowGroups, { onGroup });
    await toggle("Americas 3");
    expect(names()).toEqual(["Americas 3", "EMEA 2", "Germany", "Ireland"]);
    expect(component.collapsedGroups).toEqual(["Americas"]);
    expect(onGroup).toHaveBeenCalledTimes(1);
    expect(onGroup).toHaveBeenCalledWith({
      group: "Americas",
      collapsed: true,
    });
    expect(screen.getByRole("button", { name: "Americas 3" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    // Anywhere on the heading works too.
    await user.click(screen.getByText("Americas"));
    expect(component.collapsedGroups).toEqual([]);

    await toggle("Collapse all groups");
    expect(names()).toEqual(["Americas 3", "EMEA 2"]);
    await toggle("Expand all groups");
    expect(names()).toHaveLength(7);
  });

  it("sorts rows inside their group, and the groups by their own column", async () => {
    render(DataTableRowGroups);
    await clickHeader("Name");
    expect(names()).toEqual([
      "Americas 3",
      "Brazil",
      "Canada",
      "United States",
      "EMEA 2",
      "Germany",
      "Ireland",
    ]);
    await clickHeader("Region");
    const emea = screen.getByRole("button", { name: "EMEA 2" });
    emea.focus();
    await clickHeader("Region");
    expect(names()[0]).toBe("EMEA 2");
    expect(screen.getByRole("button", { name: "EMEA 2" })).toBe(emea);
  });

  it.each(["remove", "hide"] as const)(
    "counts and totals the rows a search finds (%s)",
    async (filterMode) => {
      render(DataTableRowGroups, { filterMode });
      await user.type(screen.getByRole("searchbox"), "an");
      expect(body()).toEqual([
        "Americas 1 | $10",
        "Canada | Americas | $10",
        "EMEA 2 | $60",
        "Germany | EMEA | $20",
        "Ireland | EMEA | $40",
      ]);
    },
  );

  it("finds the rows of a group by the name on its heading", async () => {
    const { component } = render(DataTableRowGroups, {
      hideRegion: true,
      rows: [
        { id: "us", region: "Americas", name: "United States", plan: 30 },
        { id: "de", region: "EMEA", name: "Germany", plan: 20 },
        { id: "ie", region: "EMEA", name: "Ireland", plan: 40 },
        { id: "aq", region: undefined, name: "Antarctica", plan: 1 },
      ],
    });
    const search = screen.getByRole("searchbox");
    await user.type(search, "emea");
    expect(names()).toEqual(["EMEA 2", "Germany", "Ireland"]);

    component.groupBy = ({ plan }) => (plan > 25 ? "Large" : "Small");
    await tick();
    expect(screen.queryByText("Ireland")).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "large");
    expect(names()).toEqual(["Large 2", "United States", "Ireland"]);
    component.groupBy = ({ plan }) => (plan > 35 ? "Large" : "Small");
    await tick();
    expect(names()).toEqual(["Large 1", "Ireland"]);

    component.groupBy = "region";
    await user.clear(search);
    await user.type(search, "no group");
    expect(names()).toEqual(["No group 1", "Antarctica"]);
  });

  it("selects the rows of a group", async () => {
    const { component } = render(DataTableRowGroups, {
      batchSelection: true,
      nonSelectableRowIds: ["br"],
      selectedRowIds: ["de"],
      collapsedGroups: ["Americas"],
    });
    const americas = screen.getByRole("checkbox", {
      name: "Select all rows Americas 3",
    });
    await user.click(americas);
    expect(component.selectedRowIds).toEqual(["de", "us", "ca"]);
    expect(americas).toBeChecked();

    // Partly selected, it clears.
    const emea = screen.getByRole<HTMLInputElement>("checkbox", {
      name: "Select all rows EMEA 2",
    });
    expect(emea.indeterminate).toBe(true);
    await user.click(emea);
    expect(component.selectedRowIds).toEqual(["us", "ca"]);
    expect(emea).not.toBeChecked();
    expect(component.collapsedGroups).toEqual(["Americas"]);
  });

  it("extends a selection over a heading", async () => {
    const { component } = render(DataTableRowGroups, { batchSelection: true });
    const [canada, germany] = ["ca", "de"].map((id) => {
      const input = document.querySelector(`[data-row='${id}'] input`);
      assert(input instanceof HTMLElement);
      return input;
    });
    await user.click(canada);
    await user.keyboard("{Shift>}");
    await user.click(germany);
    await user.keyboard("{/Shift}");
    expect(component.selectedRowIds).toEqual(["ca", "br", "de"]);
  });

  it("repeats the heading of a group that goes on, and doesn't collapse a page", () => {
    render(DataTableRowGroups, {
      page: 2,
      pageSize: 2,
      collapsedGroups: ["Americas"],
    });
    expect(names()).toEqual(["Americas 3", "Brazil", "EMEA 2", "Germany"]);
    expect(screen.queryByRole("button", { name: "Americas 3" })).toBeNull();
  });

  it("paints only the rows and headings in view with virtualize", async () => {
    const rows = Array.from({ length: 400 }, (_, i) => ({
      id: `r-${i}`,
      region: `Region ${i % 4}`,
      name: `Row ${i}`,
      plan: 1,
    }));
    const { component } = render(DataTableRowGroups, {
      rows,
      virtualize: true,
      collapsedGroups: ["Region 0"],
    });
    const painted = () => names().filter(Boolean);
    expect(painted().slice(0, 3)).toEqual([
      "Region 0 100",
      "Region 1 100",
      "Row 1",
    ]);
    expect(painted().length).toBeLessThan(20);
    component.collapsedGroups = [0, 1, 2, 3].map((n) => `Region ${n}`);
    await tick();
    expect(painted()).toHaveLength(4);
  });

  it("names rows without a value, and groups by a function", async () => {
    const { component } = render(DataTableRowGroups, {
      rows: [
        { id: "a", region: undefined, name: "Unknown", plan: 1 },
        { id: "b", region: "EMEA", name: "Germany", plan: 80 },
      ],
    });
    expect(names()).toEqual(["No group 1", "Unknown", "EMEA 1", "Germany"]);

    component.groupBy = ({ plan }) => (plan > 50 ? "Large" : "Small");
    await tick();
    expect(names()).toEqual(["Small 1", "Unknown", "Large 1", "Germany"]);
  });

  it("updates a total after refreshRow", async () => {
    const { component } = render(DataTableRowGroups);
    component.rows[1].plan = 200;
    component.refreshRow("de");
    await tick();
    expect(body()[4]).toBe("EMEA 2 | $240");
  });

  it("starts the stripes again after each heading", () => {
    render(DataTableRowGroups, { zebra: true });
    expect(
      [...document.querySelectorAll("[data-zebra-even]")].map((row) =>
        row.getAttribute("data-row"),
      ),
    ).toEqual(["ca", "ie"]);
  });
});
