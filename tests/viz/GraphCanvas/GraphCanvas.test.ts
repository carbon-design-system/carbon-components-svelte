import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../../utils/user";
import GraphCanvas from "./GraphCanvas.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Order" });
const said = () => slider().getAttribute("aria-valuetext");
const names = () =>
  Array.from(document.querySelectorAll(".bx--viz-canvas__name")).map(
    (name) => name.textContent,
  );
const stage = () =>
  document.querySelector<HTMLElement>(".bx--viz-canvas") ??
  expect.unreachable();
const world = () =>
  document.querySelector<HTMLElement>(".bx--viz-canvas__world")?.style
    .transform;
/** The middle of a node on the stage, which is at 0, 0 without a layout. */
function placeOf(name: string) {
  const node = Array.from(
    document.querySelectorAll<HTMLElement>(".bx--viz-canvas__node"),
  ).find((each) => each.textContent?.includes(name));
  const { left, top, width, height } = node?.style ?? expect.unreachable();
  const [tx, ty, k] = (world() ?? "").match(/-?[\d.]+/g)?.map(Number) ?? [];
  return {
    clientX: (Number.parseFloat(left) + Number.parseFloat(width) / 2) * k + tx,
    clientY: (Number.parseFloat(top) + Number.parseFloat(height) / 2) * k + ty,
  };
}

describe("GraphCanvas", () => {
  it("goes through the nodes, with what each is linked to", async () => {
    const onhover = vi.fn();
    render(GraphCanvas, { onhover });
    expect(said()).toBe("5 names, 4 links.");

    slider().focus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(said()).toBe(
      "Orders, Sales, 3 links. From Web shop. To Plan, Credit check. Expanded",
    );
    expect(onhover).toHaveBeenLastCalledWith({
      id: "orders",
      label: "Orders",
      group: "Sales",
      lane: undefined,
      row: { id: "orders", name: "Orders", team: "Sales" },
      hidden: 0,
      links: [
        {
          source: "shop",
          target: "orders",
          rows: [{ from: "shop", to: "orders" }],
        },
        {
          source: "orders",
          target: "plan",
          rows: [{ from: "orders", to: "plan" }],
        },
        {
          source: "orders",
          target: "credit",
          rows: [{ from: "orders", to: "credit" }],
        },
      ],
    });
    expect(
      document.querySelectorAll(
        ".bx--viz-canvas__links--active .bx--viz-canvas__line",
      ),
    ).toHaveLength(3);
    await user.tab();
    expect(onhover).toHaveBeenLastCalledWith(null);
  });

  it("goes along the links, and folds what only a node leads to", async () => {
    const ontoggle = vi.fn();
    render(GraphCanvas, { ontoggle });
    slider().focus();
    await user.keyboard("{Home}{ArrowRight}{ArrowRight}");
    expect(said()).toMatch(/^Plan,/);

    await user.keyboard("{ArrowLeft}");
    expect(said()).toMatch(/^Plan,.* Collapsed, 1 hidden$/);
    expect(names()).not.toContain("Line control");
    expect(ontoggle).toHaveBeenLastCalledWith({ id: "plan", collapsed: true });
    expect(screen.getByTestId("collapsed")).toHaveTextContent("plan");
    await user.keyboard("{ArrowLeft}");
    expect(said()).toMatch(/^Orders,/);

    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(names()).toContain("Line control");
    expect(screen.getByTestId("collapsed").textContent).toBe("");
  });

  it("folds with a double click, and opens with one on the count", async () => {
    render(GraphCanvas);
    const before = placeOf("Orders");
    await fireEvent.dblClick(stage(), before);
    await tick();
    const after = placeOf("Orders");
    expect(after.clientX).toBeCloseTo(before.clientX);
    expect(after.clientY).toBeCloseTo(before.clientY);
    await fireEvent.dblClick(stage(), after);
    await tick();

    await fireEvent.dblClick(stage(), placeOf("Plan"));
    await tick();
    const count = screen.getByText("+1");
    expect(names()).not.toContain("Line control");

    const { clientX, clientY } = placeOf("Plan");
    await fireEvent.click(count, {
      clientX: clientX + 160 / 2,
      clientY: clientY - 48 / 2,
    });
    expect(screen.queryByText("+1")).not.toBeInTheDocument();
    expect(names()).toContain("Line control");
  });

  it("selects a node when `selectable`", async () => {
    const onselect = vi.fn();
    const { rerender } = render(GraphCanvas, { onselect });
    await fireEvent.click(stage(), placeOf("Orders"));
    expect(onselect).not.toHaveBeenCalled();

    await rerender({ options: { selectable: true } });
    await fireEvent.click(stage(), placeOf("Orders"));
    expect(onselect.mock.lastCall?.[0]).toMatchObject({
      id: "orders",
      originalEvent: expect.any(MouseEvent),
    });
    expect(screen.getByTestId("selected")).toHaveTextContent("orders");
    slider().focus();
    await user.keyboard("{Home}{Enter}");
    expect(screen.getByTestId("selected")).toHaveTextContent("shop");
    expect(said()).toMatch(/^Web shop, Sales, 1 link, selected\./);
    await user.keyboard(" ");
    expect(screen.getByTestId("selected").textContent).toBe("");
  });

  it("zooms with keys and buttons, and shows all again", async () => {
    const ontransform = vi.fn();
    render(GraphCanvas, {
      ontransform,
      options: { controls: { fit: "Show all" } },
    });
    slider().focus();
    await user.keyboard("+");
    expect(ontransform).toHaveBeenLastCalledWith(
      expect.objectContaining({ k: expect.closeTo(0.85 * 1.25) }),
    );
    expect(world()).toMatch(/scale\(1\.0625\)$/);
    await user.keyboard("-");
    expect(ontransform.mock.lastCall?.[0].k).toBeCloseTo(0.85);

    await user.click(screen.getByRole("button", { name: "Show all" }));
    // All of it is smaller than what it starts with.
    expect(ontransform.mock.lastCall?.[0].k).toBeLessThan(0.85);
    // The page's own zoom.
    ontransform.mockClear();
    expect(
      fireEvent.keyDown(slider(), { key: "+", ctrlKey: true }),
    ).toBeTruthy();
    expect(ontransform).not.toHaveBeenCalled();
  });

  it.each([{ loading: true }, { error: true }])(
    "has no buttons without a graph: %o",
    async (state) => {
      const { rerender } = render(GraphCanvas);
      expect(
        screen.getByRole("button", { name: "Zoom in" }),
      ).toBeInTheDocument();
      await rerender({ options: state });
      expect(
        screen.queryByRole("button", { name: "Zoom in" }),
      ).not.toBeInTheDocument();
    },
  );

  it("moves with a drag, which doesn't select", async () => {
    const onselect = vi.fn();
    const ontransform = vi.fn();
    render(GraphCanvas, {
      onselect,
      ontransform,
      options: { selectable: true },
    });
    const from = placeOf("Orders");
    await fireEvent.pointerDown(stage(), { ...from, button: 0, pointerId: 1 });
    await fireEvent.pointerMove(stage(), {
      ...from,
      clientX: from.clientX - 40,
      pointerId: 1,
    });
    await fireEvent.pointerUp(stage(), { ...from, pointerId: 1 });
    await fireEvent.click(stage(), from);
    expect(ontransform).toHaveBeenCalled();
    expect(onselect).not.toHaveBeenCalled();
  });

  it("scrolls the page with the wheel at the end of the graph", () => {
    render(GraphCanvas);
    const wheel = (deltaX: number, ctrlKey = false) => {
      const event = new WheelEvent("wheel", {
        deltaX,
        ctrlKey,
        bubbles: true,
        cancelable: true,
      });
      stage().dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(wheel(-50)).toBe(false);
    expect(wheel(50)).toBe(true);
    expect(wheel(0, true)).toBe(true);
  });

  it("names the lanes, in place of the legend's groups", async () => {
    render(GraphCanvas, {
      options: { group: undefined, lane: "team", lanes: ["Finance", "Sales"] },
    });
    expect(
      Array.from(
        document.querySelectorAll(".bx--viz-canvas__lane-name"),
        (name) => name.textContent,
      ),
    ).toEqual(["Finance", "Sales"]);
    expect(said()).toBe("5 names, 4 links.");
    slider().focus();
    await user.keyboard("{Home}");
    expect(said()).toMatch(/^Web shop, Sales, /);
    expect(document.querySelector(".bx--viz-chart__legend")).toBeNull();
  });

  it("shows own content in the nodes", () => {
    render(GraphCanvas, { hasSlot: true });
    expect(screen.getByText("Operations!")).toBeInTheDocument();
    expect(names()).toEqual([]);
  });

  it("lists the links in the table", () => {
    render(GraphCanvas, { options: { view: "table" } });
    expect(
      screen
        .getAllByRole("row")
        .map((row) =>
          Array.from(row.children, (cell) => cell.textContent?.trim()),
        ),
    ).toEqual([
      ["From", "To"],
      ["Web shop", "Orders"],
      ["Orders", "Plan"],
      ["Orders", "Credit check"],
      ["Plan", "Line control"],
    ]);
    expect(
      screen.queryByRole("button", { name: "Zoom in" }),
    ).not.toBeInTheDocument();
  });
});
