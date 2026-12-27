import { render, screen, within } from "@testing-library/svelte";
import ColumnProfile from "carbon-components-svelte/viz/ColumnProfile/ColumnProfile.svelte";
import { user } from "../../utils/user";
import ColumnProfileTest from "./ColumnProfile.test.svelte";

const barsOf = (name: string) =>
  within(screen.getByRole("group", { name: `${name}, values` }))
    .getAllByRole("button")
    .map((bar) => bar.getAttribute("aria-label"));

const orders = () =>
  screen.getAllByText(/^PO-\d$/).map((cell) => cell.textContent?.trim());

describe("ColumnProfile", () => {
  it("filters the table by a bar, and removes the filter on the next pick", async () => {
    const onselect = vi.fn();
    render(ColumnProfileTest, { props: { onselect } });

    const delivered = screen.getByRole("button", {
      name: "Delivered, 3 of 3 rows",
    });
    await user.click(delivered);
    expect(orders()).toEqual(["PO-1", "PO-3", "PO-4"]);
    expect(delivered).toHaveAttribute("aria-pressed", "true");
    expect(onselect).toHaveBeenLastCalledWith({
      key: "status",
      op: "eq",
      values: ["Delivered"],
    });

    await user.click(delivered);
    expect(orders()).toHaveLength(4);
    expect(onselect).toHaveBeenLastCalledWith(null);
  });

  it("shows what a filter leaves in the other columns, not in its own", () => {
    render(ColumnProfileTest, {
      props: { filters: [{ key: "status", op: "eq", values: ["Draft"] }] },
    });
    expect(barsOf("Status")).toEqual([
      "Delivered, 3 of 3 rows",
      "Draft, 1 of 1 rows",
    ]);
    expect(barsOf("Cost center")).toEqual([
      "CC-1, 0 of 1 rows",
      "CC-2, 0 of 1 rows",
      "Missing, 1 of 2 rows",
    ]);
  });

  it("filters by the rows without a value", async () => {
    render(ColumnProfileTest);
    await user.click(
      screen.getByRole("button", { name: "Missing, 2 of 2 rows" }),
    );
    expect(orders()).toEqual(["PO-2", "PO-4"]);
  });

  it("leaves the table alone when its filter event is canceled", async () => {
    render(ColumnProfileTest, {
      props: { onfilter: (event: Event) => event.preventDefault() },
    });
    await user.click(
      screen.getByRole("button", { name: "Delivered, 3 of 3 rows" }),
    );
    expect(orders()).toHaveLength(4);
  });

  it("has one tab stop for each column, and arrow keys between its bars", async () => {
    render(ColumnProfileTest);
    screen.getByRole("button", { name: /^PO-4/ }).focus();
    await user.tab();
    expect(screen.getByRole("button", { name: /^Delivered/ })).toHaveFocus();
    expect(screen.getByText("Delivered: 3")).toBeInTheDocument();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: /^Draft/ })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: /^CC-1/ })).toHaveFocus();
    await user.keyboard("{End}{Enter}");
    expect(orders()).toEqual(["PO-2", "PO-4"]);
  });

  it("shows counts from a server", async () => {
    const onselect = vi.fn();
    render(ColumnProfileTest, {
      props: {
        onselect,
        headers: [{ key: "amount", value: "Amount", kind: "number" }],
        rows: [{ id: "PO-1", amount: 20 }],
        profiles: {
          amount: {
            type: "number",
            total: 48_000,
            missing: 0,
            distinct: 31_204,
            extent: [12, 19_990],
            bars: [
              {
                filter: { key: "amount", op: "between", values: [0, 9_999] },
                range: [0, 10_000],
                total: 40_000,
                count: 1_200,
              },
              {
                filter: {
                  key: "amount",
                  op: "between",
                  values: [10_000, 20_000],
                },
                total: 8_000,
              },
            ],
          },
        },
      },
    });
    expect(barsOf("Amount")).toEqual([
      "0 to 10,000, 1,200 of 40,000 rows",
      "10,000 to 20,000, 8,000 of 8,000 rows",
    ]);
    expect(screen.getByText("12 to 19,990")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^10,000/ }));
    expect(onselect).toHaveBeenCalledWith({
      key: "amount",
      op: "between",
      values: [10_000, 20_000],
    });
  });

  it.each([
    [
      [{ v: null }, { v: "" }],
      ["All missing", ""],
    ],
    [
      Array.from({ length: 9 }, (_, i) => ({ v: `A-${i}` })),
      ["All different", "None missing"],
    ],
    [
      [{ v: true }, { v: true }],
      ["true, 100%", "1 value"],
    ],
    [
      [{ v: "2026-02-03" }, { v: "2026-12-09" }],
      ["Feb 2026 to Dec 2026", "None missing"],
    ],
    [
      [{ v: "2024-02-03" }, { v: "2025-02-09" }, { v: null }],
      ["Feb 2024 to Feb 2025", "1 missing"],
    ],
  ])("sums up %j", (rows, facts) => {
    const { container } = render(ColumnProfile, {
      props: { header: { key: "v", value: "Value" }, rows, locale: "en-US" },
    });
    expect(
      [...container.querySelectorAll("[dir=auto]")].map((fact) =>
        fact.textContent?.trim(),
      ),
    ).toEqual(facts);
  });
});
