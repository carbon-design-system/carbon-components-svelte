import { fireEvent, render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import BarChartBrush from "./BarChartBrush.test.svelte";

const handle = (name: "First week" | "Last week") =>
  screen.getByRole("slider", { name });
const values = () =>
  (["First week", "Last week"] as const).map((name) =>
    Number(handle(name).getAttribute("aria-valuenow")),
  );

describe("BarChart brush handles", () => {
  it("stand at both ends without a range, and name their bar", () => {
    render(BarChartBrush);

    expect(values()).toEqual([0, 5]);
    expect(handle("First week")).toHaveAttribute("aria-valuetext", "Sep 7");
  });

  it("move one bar at a time, and push the other one along", async () => {
    const onbrush = vi.fn();
    render(BarChartBrush, { onbrush });

    handle("Last week").focus();
    await user.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}");
    expect(values()).toEqual([0, 2]);
    expect(onbrush).toHaveBeenLastCalledWith([0, 2]);

    handle("First week").focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(values()).toEqual([3, 3]);
  });

  it("move the whole range with Shift, and stop at the last bar", async () => {
    render(BarChartBrush, { brush: [1, 2] });

    handle("First week").focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(values()).toEqual([2, 3]);
    await user.keyboard("{Shift>}{End}{/Shift}");
    expect(values()).toEqual([4, 5]);
  });

  it("go as far as the other one with Home and End", async () => {
    render(BarChartBrush, { brush: [1, 3] });

    handle("First week").focus();
    await user.keyboard("{End}");
    expect(values()).toEqual([3, 3]);
    await user.keyboard("{Home}");
    expect(values()).toEqual([0, 3]);
  });

  it("clear the range with Escape and keep the focus", async () => {
    const onbrush = vi.fn();
    render(BarChartBrush, { brush: [1, 3], onbrush });

    handle("Last week").focus();
    await user.keyboard("{Escape}");
    expect(onbrush).toHaveBeenCalledExactlyOnceWith(null);
    expect(values()).toEqual([0, 5]);
    expect(handle("Last week")).toHaveFocus();
  });

  it("have no range once it holds every bar", async () => {
    const onbrush = vi.fn();
    render(BarChartBrush, { brush: [0, 4], onbrush });

    handle("Last week").focus();
    await user.keyboard("{ArrowRight}");
    expect(onbrush).toHaveBeenLastCalledWith(null);
    // Nothing changes at the end, so nothing is told.
    await user.keyboard("{ArrowRight}");
    expect(onbrush).toHaveBeenCalledTimes(1);
  });

  it("move one bar at a time among hundreds", async () => {
    render(BarChartBrush, { count: 365 });

    handle("First week").focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(values()).toEqual([3, 364]);
  });

  it("take whole bars from a zoom that ends inside one", async () => {
    render(BarChartBrush, { count: 60, zoom: [30.4, 51.7] });

    expect(values()).toEqual([31, 51]);
    handle("First week").focus();
    await user.keyboard("{ArrowRight}");
    expect(values()).toEqual([32, 51]);
  });

  it("keep the focus past the edge of a zoomed plot", async () => {
    render(BarChartBrush, { count: 60, zoom: [30, 50] });

    const first = handle("First week");
    first.focus();
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(first).toHaveFocus();
    expect(values()).toEqual([28, 50]);

    await user.tab();
    expect(handle("Last week")).toHaveFocus();
    expect(screen.queryByRole("slider", { name: "First week" })).toBeNull();
  });

  it("end a drag past the edge of a zoomed plot", async () => {
    const onbrush = vi.fn();
    render(BarChartBrush, { count: 60, zoom: [30, 50], onbrush });

    const first = handle("First week");
    const plot = first.parentElement as HTMLElement;
    plot.getBoundingClientRect = () => new DOMRect(0, 0, 600, 300);
    const drag = (type: string, clientX: number) =>
      fireEvent(first, new PointerEvent(type, { bubbles: true, clientX }));
    const at = (Number.parseFloat(first.style.left) / 100) * 600;
    await drag("pointerdown", at);
    await drag("pointermove", at - 40);
    expect(first).toBeInTheDocument();
    await drag("pointerup", at - 40);

    expect(onbrush).toHaveBeenCalledOnce();
    const [start, end] = onbrush.mock.calls[0][0];
    expect(start).toBeLessThan(30);
    expect(end).toBe(50);
    expect(first).not.toBeInTheDocument();
  });
});
