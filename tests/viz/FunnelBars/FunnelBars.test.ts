import { render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import FunnelBars from "./FunnelBars.test.svelte";

const rows = () =>
  Array.from(screen.getByTestId("funnel").querySelectorAll("tbody tr"));
const pct = (row: Element) =>
  (row as HTMLElement).style.getPropertyValue("--bx-viz-pct");

describe("FunnelBars", () => {
  it("renders a captioned table with one row per stage", () => {
    render(FunnelBars);

    expect(
      screen.getByRole("table", {
        name: "Signup funnel. Overall conversion 9%",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("rowheader").map((cell) => cell.textContent?.trim()),
    ).toEqual(["Visitors", "Signup", "Activated", "Paid"]);
  });

  it("sizes bars relative to the largest stage", () => {
    render(FunnelBars);

    expect(rows().map(pct)).toEqual(["100", "60", "30", "9"]);
  });

  it("hides the bar column from assistive technology", () => {
    render(FunnelBars);

    for (const row of rows()) {
      expect(
        row.querySelector(".bx--viz-funnel-bars__track-cell"),
      ).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("keeps its caption and has no stages to read while it loads", () => {
    render(FunnelBars, { loading: true });

    const table = screen.getByRole("table", { name: "Signup funnel" });
    expect(table).toHaveAttribute("aria-busy", "true");
    expect(within(table).getAllByRole("row")).toHaveLength(1);
  });

  it.each([
    ["error", { error: true }, "Could not load this chart"],
    ["empty", { stages: [] }, "No data"],
  ])("says so in place of the stages: %s", (_, props, text) => {
    render(FunnelBars, props);

    const table = screen.getByRole("table", { name: "Signup funnel" });
    expect(within(table).getByRole("cell", { name: text })).toBeInTheDocument();
    expect(within(table).queryAllByRole("rowheader")).toHaveLength(0);
  });

  it.each([
    ["none", 0, []],
    ["step", 1, ["", "60%", "50%", "30%"]],
    ["overall", 1, ["100%", "60%", "30%", "9%"]],
    ["both", 2, ["", "60%", "50%", "30%"]],
  ] as const)("rate=%s renders %i rate column(s)", (rate, columns, first) => {
    render(FunnelBars, { rate });

    const cells = rows().map((row) =>
      Array.from(row.querySelectorAll(".bx--viz-funnel-bars__rate")),
    );
    expect(cells.every((list) => list.length === columns)).toBe(true);
    expect(cells.map((list) => list[0]?.textContent?.trim() ?? "")).toEqual(
      columns === 0 ? ["", "", "", ""] : first,
    );
  });

  it("shows what each stage lost and flags the largest drop with an icon", () => {
    render(FunnelBars, { showDrop: true, highlight: "largest-drop" });

    const [first, signup, activated] = rows();
    expect(first.querySelector(".bx--viz-funnel-bars__drop")).toBeNull();
    expect(signup.querySelector(".bx--viz-funnel-bars__drop")).not.toBeNull();
    expect(
      (signup as HTMLElement).style.getPropertyValue("--bx-viz-previous-pct"),
    ).toBe("100");
    expect(signup).toHaveClass("bx--viz-funnel-bars__row--highlight");
    expect(signup.querySelector("svg")).not.toBeNull();
    const table = screen.getByRole("table");
    expect(
      within(table).getByRole("columnheader", {
        name: "Change from previous stage",
      }),
    ).toBeInTheDocument();
    expect(
      within(signup as HTMLElement).getByRole("cell", {
        name: "Largest drop -40%",
      }),
    ).toBeInTheDocument();
    expect(activated).not.toHaveClass("bx--viz-funnel-bars__row--highlight");
    expect(activated).toHaveTextContent("-50%");
  });

  it("shows the median time each stage took, blank for the first", () => {
    const DAY = 86_400_000;
    render(FunnelBars, {
      showDuration: true,
      rate: "none",
      stages: [
        { id: "lead", label: "Lead", value: 100 },
        { id: "demo", label: "Demo", value: 60, medianDurationMs: 4 * DAY },
        { id: "won", label: "Won", value: 20, medianDurationMs: 12.5 * DAY },
      ],
    });

    const table = screen.getByRole("table", { name: /Signup funnel/ });
    expect(
      within(table).getByRole("columnheader", {
        name: "Time from previous stage",
      }),
    ).toBeInTheDocument();
    const cells = Array.from(
      table.querySelectorAll(".bx--viz-funnel-bars__duration"),
    ).map((cell) => cell.textContent?.trim());
    expect(cells).toEqual(["", "4d", "12d 12h"]);
  });

  it("highlights a stage by id", () => {
    render(FunnelBars, { highlight: "paid" });

    expect(rows()[3]).toHaveClass("bx--viz-funnel-bars__row--highlight");
    expect(rows()[3]).toHaveTextContent("Highlighted");
  });

  it("always notes a non-linear scale, visibly and in the caption", () => {
    render(FunnelBars, { scale: "sqrt" });

    expect(screen.getByText("Not to scale")).toBeVisible();
    expect(
      screen.getByRole("table").querySelector("caption"),
    ).toHaveTextContent("Signup funnel. Overall conversion 9%. Not to scale");
    expect(pct(rows()[3])).toBe("30");
  });

  it("takes its words from translations", () => {
    render(FunnelBars, {
      highlight: "largest-drop",
      translations: {
        stage: "Schritt",
        conversion: "Gesamt",
        largestDrop: "Größter Verlust",
      },
    });

    const table = screen.getByRole("table", {
      name: "Signup funnel. Gesamt 9%",
    });
    expect(
      within(table).getByRole("columnheader", { name: "Schritt" }),
    ).toBeInTheDocument();
    expect(rows()[1]).toHaveTextContent("Größter Verlust");
  });

  it("routes colors through --bx-viz-color, per funnel and per stage", () => {
    render(FunnelBars, {
      color: 3,
      stages: [
        { id: "a", label: "A", value: 10 },
        { id: "b", label: "B", value: 5, color: "success" },
      ],
    });

    expect(
      screen.getByTestId("funnel").style.getPropertyValue("--bx-viz-color"),
    ).toBe("var(--cds-viz-cat-03)");
    expect(
      (rows()[1] as HTMLElement).style.getPropertyValue("--bx-viz-color"),
    ).toBe("var(--cds-viz-success)");
    expect(
      (rows()[0] as HTMLElement).style.getPropertyValue("--bx-viz-color"),
    ).toBe("");
  });

  it("renders a stage with href as a link", () => {
    render(FunnelBars, {
      stages: [{ id: "a", label: "Visitors", value: 10, href: "#visitors" }],
    });

    expect(screen.getByRole("link", { name: "Visitors" })).toHaveAttribute(
      "href",
      "#visitors",
    );
  });

  it("passes stage, stats, index, and formatted value to the slots", () => {
    render(FunnelBars, { withSlots: true });

    const [first, second] = rows();
    expect(first).toHaveTextContent("1. Visitors");
    expect(first).toHaveTextContent("[10K]");
    expect(first).toHaveTextContent("step:n/a");
    expect(second).toHaveTextContent("step:0.6");
  });

  it("keeps row nodes and updates only the geometry when stages are reassigned", async () => {
    const { rerender } = render(FunnelBars);
    const before = rows();

    await rerender({
      stages: [
        { id: "visit", label: "Visitors", value: 10000 },
        { id: "signup", label: "Signup", value: 8000 },
        { id: "activate", label: "Activated", value: 3000 },
        { id: "paid", label: "Paid", value: 900 },
      ],
    });

    const after = rows();
    expect(after.every((row, i) => row === before[i])).toBe(true);
    expect(after.map(pct)).toEqual(["100", "80", "30", "9"]);
  });

  describe("selectable", () => {
    it("renders no buttons when off", () => {
      render(FunnelBars);

      expect(screen.queryAllByRole("button")).toHaveLength(0);
    });

    it("exposes one tab stop, on the selected stage", () => {
      render(FunnelBars, { selectable: true, selected: "activate" });

      const buttons = screen.getAllByRole("button");
      expect(buttons.map((button) => button.tabIndex)).toEqual([-1, -1, 0, -1]);
      expect(buttons.map((b) => b.getAttribute("aria-pressed"))).toEqual([
        "false",
        "false",
        "true",
        "false",
      ]);
    });

    it("moves focus with the arrow keys without selecting, and wraps", async () => {
      const onselect = vi.fn();
      render(FunnelBars, { selectable: true, selected: "paid", onselect });

      screen.getByRole("button", { name: "Paid" }).focus();
      await user.keyboard("{ArrowDown}");
      expect(screen.getByRole("button", { name: "Visitors" })).toHaveFocus();
      await user.keyboard("{ArrowUp}");
      expect(screen.getByRole("button", { name: "Paid" })).toHaveFocus();
      expect(onselect).not.toHaveBeenCalled();
      expect(screen.getByTestId("selected")).toHaveTextContent("paid");
    });

    it("selects with Enter and by clicking anywhere on the row", async () => {
      const onselect = vi.fn();
      render(FunnelBars, { selectable: true, onselect });

      screen.getByRole("button", { name: "Signup" }).focus();
      await user.keyboard("{Enter}");
      expect(screen.getByTestId("selected")).toHaveTextContent("signup");
      expect(onselect).toHaveBeenCalledTimes(1);
      expect(onselect.mock.calls[0][0]).toMatchObject({
        index: 1,
        stage: { id: "signup" },
        stats: { stepRate: 0.6 },
        originalEvent: expect.any(Event),
      });

      const value = within(rows()[3] as HTMLElement).getByText("900");
      await user.click(value);
      expect(screen.getByTestId("selected")).toHaveTextContent("paid");
      expect(onselect).toHaveBeenCalledTimes(2);
      expect(onselect.mock.calls[1][0].originalEvent).toBeInstanceOf(Event);
    });

    it("does not dispatch select when selected is set from outside", async () => {
      const onselect = vi.fn();
      const { rerender } = render(FunnelBars, { selectable: true, onselect });

      await rerender({ selected: "paid" });
      expect(screen.getByRole("button", { name: "Paid" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(onselect).not.toHaveBeenCalled();
    });

    it("reports hover on pointer and focus, and null on leave", async () => {
      const onhover = vi.fn();
      render(FunnelBars, { selectable: true, onhover });

      await user.hover(rows()[1]);
      expect(onhover).toHaveBeenLastCalledWith(
        expect.objectContaining({ index: 1 }),
      );
      await user.unhover(rows()[1]);
      expect(onhover).toHaveBeenLastCalledWith(null);
    });
  });
});
