import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import SpanWaterfall from "./SpanWaterfall.test.svelte";

const table = () => screen.getByRole("table", { name: "Checkout trace" });
const names = () =>
  within(table())
    .queryAllByRole("rowheader")
    .map((th) => th.textContent?.replace(/\s+/g, " ").trim());
const cells = (name: string) =>
  within(within(table()).getByRole("row", { name: new RegExp(`^${name}`) }))
    .getAllByRole("cell")
    .map((cell) =>
      Array.from(cell.children)
        .filter((child) => child.getAttribute("aria-hidden") !== "true")
        .map((child) => child.textContent?.trim())
        .join(" "),
    );
/** jsdom has no layout: a toggle is left of its name, a row under the last. */
function placeButtons() {
  const rows = within(table()).getAllByRole("row");
  for (const button of within(table()).getAllByRole("button")) {
    const y = rows.findIndex((row) => row.contains(button)) * 20;
    const x = button.hasAttribute("aria-expanded") ? 0 : 20;
    button.getBoundingClientRect = () => new DOMRect(x, y, 16, 16);
  }
}

describe("SpanWaterfall", () => {
  it("lists spans depth first and says where each one lies", () => {
    render(SpanWaterfall);

    expect(names()).toEqual(["route", "GET", "query", "login", "html"]);
    expect(cells("route")).toEqual([
      "web, 160ms, starts at 0ms, on the critical path",
    ]);
    expect(cells("query")).toEqual(["db, 40ms, starts at 35ms"]);
    expect(
      Array.from(
        table().querySelectorAll<HTMLElement>(".bx--viz-spans__row"),
        (row) => row.style.getPropertyValue("--bx-viz-depth"),
      ),
    ).toEqual(["0", "1", "2", "1", "1"]);
    expect(
      within(screen.getByRole("list", { name: "Groups" }))
        .getAllByRole("listitem")
        .map((item) => item.textContent?.trim()),
    ).toEqual(["web", "api", "db", "auth"]);
  });

  it("can draw the critical path like any other span", () => {
    render(SpanWaterfall, { options: { criticalPath: false } });

    expect(cells("route")).toEqual(["web, 160ms, starts at 0ms"]);
    expect(table().querySelector(".bx--viz-spans__row--critical")).toBeNull();
  });

  it("marks a span that failed by its name, its bar and its color", () => {
    render(SpanWaterfall, { options: { failed: "broken" } });

    expect(names()).toContain("query Failed");
    const failed = table().querySelectorAll<HTMLElement>(
      ".bx--viz-spans__bar--failed",
    );
    expect(failed).toHaveLength(1);
    expect(failed[0].style.getPropertyValue("--bx-viz-color")).toBe(
      "var(--cds-viz-error)",
    );
  });

  it("draws the parts of a span on one row, and reads them", () => {
    render(SpanWaterfall, {
      options: {
        data: [{ id: "call", parent: null, start: 0, ms: 5000 }],
        label: "id",
        parts: () => [
          { start: 0, duration: 2000, group: "model" },
          { start: 2500, duration: 2500, group: "tool", failed: true },
        ],
      },
    });

    expect(table().querySelectorAll(".bx--viz-spans__bar")).toHaveLength(2);
    expect(table().querySelectorAll(".bx--viz-spans__line")).toHaveLength(1);
    expect(cells("call")).toEqual([
      "5s, starts at 0ms, on the critical path, model 2s, tool 2.5s Failed",
    ]);
  });

  it("writes columns beside the time, under headers that show", () => {
    render(SpanWaterfall, {
      options: {
        columns: [
          { key: "service", header: "Service" },
          { key: "rows", header: "Rows", align: "end" },
          { key: "ms", header: "Cost", format: (ms: number) => `$${ms}` },
        ],
      },
    });

    expect(
      within(table())
        .getAllByRole("columnheader")
        .map((th) => th.textContent?.trim()),
    ).toEqual(["Span", "Time", "Service", "Rows", "Cost"]);
    expect(table().querySelector("thead")).not.toHaveClass(
      "bx--visually-hidden",
    );
    expect(cells("html").slice(1)).toEqual(["api", "4,500", "$45"]);
  });

  it("reads the marks inside the time range that have a label, in order", () => {
    render(SpanWaterfall, {
      options: {
        markers: [
          { x: 150, label: "Deadline", kind: "error" },
          { x: 100, label: "Now" },
          { x: 50 },
          { x: 400, label: "Too late" },
        ],
      },
    });

    const marks = within(screen.getAllByRole("list")[0]).getAllByRole(
      "listitem",
    );
    expect(marks.map((mark) => mark.textContent)).toEqual(["Now", "Deadline"]);
    expect(screen.queryByText("Too late")).toBeNull();
  });

  it("folds the children of a span away", async () => {
    const ontoggle = vi.fn();
    render(SpanWaterfall, { ontoggle });

    const toggle = screen.getByRole("button", { name: "Collapse GET" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await user.click(toggle);
    expect(ontoggle).toHaveBeenCalledWith({ id: "api", collapsed: true });
    expect(screen.getByTestId("collapsed")).toHaveTextContent("api");
    expect(names()).toEqual(["route", "GET", "login", "html"]);

    await user.click(screen.getByRole("button", { name: "Expand GET" }));
    expect(screen.getByTestId("collapsed")).toHaveTextContent("");
    expect(names()).toHaveLength(5);
  });

  it("is one tab stop, and the arrow keys go through toggles and names", async () => {
    const onselect = vi.fn();
    render(SpanWaterfall, { onselect, options: { selectable: true } });
    placeButtons();
    const button = (name: string) => screen.getByRole("button", { name });
    const stops = () =>
      within(table())
        .getAllByRole("button")
        .filter((node) => node.tabIndex === 0);

    expect(stops()).toEqual([button("Collapse route")]);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(button("route")).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(button("query")).toHaveFocus();
    expect(stops()).toEqual([button("query")]);
    expect(onselect).toHaveBeenCalledWith({
      span: expect.objectContaining({ id: "db", depth: 2, offset: 35 }),
      originalEvent: expect.any(Event),
    });
    expect(screen.getByTestId("selected")).toHaveTextContent("db");
    expect(button("query")).toHaveAttribute("aria-pressed", "true");
  });

  it("selects from anywhere on a row, and not from its toggle", async () => {
    const onselect = vi.fn();
    render(SpanWaterfall, { onselect, options: { selectable: true } });

    await user.click(screen.getByRole("button", { name: "Collapse GET" }));
    expect(onselect).not.toHaveBeenCalled();
    await user.click(within(table()).getByText("28ms"));
    expect(screen.getByTestId("selected")).toHaveTextContent("auth");
  });

  it("reports the row under the pointer", async () => {
    const onhover = vi.fn();
    render(SpanWaterfall, { onhover });

    const row = within(table()).getAllByRole("row")[2];
    await fireEvent.mouseEnter(row);
    expect(onhover).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "api" }),
    );
    await fireEvent.mouseLeave(row);
    expect(onhover).toHaveBeenLastCalledWith(null);
  });

  it("keeps its caption and has no spans to read while it loads", () => {
    render(SpanWaterfall, { options: { loading: true } });

    expect(table().closest("figure")).toHaveAttribute("aria-busy", "true");
    expect(names()).toEqual([]);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it.each([
    ["error", { error: true }, "Could not load this chart"],
    ["empty", { data: [] }, "No data"],
  ])("says so in place of the spans: %s", (_, options, text) => {
    render(SpanWaterfall, { options });

    expect(
      within(table()).getByRole("cell", { name: text }),
    ).toBeInTheDocument();
    expect(names()).toEqual([]);
  });
});
