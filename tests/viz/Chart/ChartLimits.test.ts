import { render, screen } from "@testing-library/svelte";
import ChartLimits from "./ChartLimits.test.svelte";

const top = (id: string) => {
  const labels = Array.from(
    screen.getByTestId(id).querySelectorAll(".bx--viz-axis__label"),
  ).map((node) => Number(node.textContent));
  return Math.max(...labels);
};
const rule = () => {
  const line = screen.getByTestId("threshold").querySelector("line");
  return Number(line?.getAttribute("y1"));
};
const label = () => screen.getByText("Target");
const plot = () => screen.getByRole("slider", { name: "Demand" });

describe("ChartThreshold", () => {
  it("stays inside the y domain for as long as it is there", async () => {
    const { rerender } = render(ChartLimits);
    expect(top("first")).toBe(50);

    await rerender({ threshold: { y: 200 } });
    expect(top("first")).toBe(200);

    await rerender({ threshold: { y: 30, to: 90 } });
    expect(top("first")).toBe(100);
    const range = screen.getByTestId("threshold").querySelector("rect");
    expect(
      Number(range?.getAttribute("y")) + Number(range?.getAttribute("height")),
    ).toBeCloseTo(rule());

    await rerender({ threshold: null });
    expect(top("first")).toBe(50);
  });

  it("marks the secondary axis, and goes while no series is on it", async () => {
    const { rerender } = render(ChartLimits, {
      threshold: { y: 8, axis: "y2" },
    });
    expect(top("first")).toBe(50);
    expect(top("second")).toBeGreaterThanOrEqual(8);

    await rerender({ hidden: ["b"] });
    expect(screen.queryByTestId("threshold")).toBeNull();
  });

  it("puts the label where it is asked for, and on the other side without room", async () => {
    const { rerender } = render(ChartLimits, { threshold: { y: 40 } });
    expect(label()).toHaveAttribute("text-anchor", "end");
    expect(Number(label().getAttribute("y"))).toBeLessThan(rule());

    await rerender({
      threshold: { y: 40, labelPosition: "below", labelAlign: "start" },
    });
    expect(label()).toHaveAttribute("text-anchor", "start");
    expect(Number(label().getAttribute("y"))).toBeGreaterThan(rule());

    // On the last tick, 8 px from the top, and on the axis.
    await rerender({ threshold: { y: 50 } });
    expect(Number(label().getAttribute("y"))).toBeGreaterThan(rule());
    await rerender({ threshold: { y: 0, labelPosition: "below" } });
    expect(Number(label().getAttribute("y"))).toBeLessThan(rule());
  });

  it("tells a screen reader the value or the range by its label", async () => {
    const { rerender } = render(ChartLimits, { threshold: { y: 1250 } });
    expect(plot()).toHaveAccessibleDescription(/Target: 1,250\.$/);

    await rerender({ threshold: { y: 30, to: 45, label: "Normal" } });
    expect(plot()).toHaveAccessibleDescription(/Normal: 30 to 45\.$/);
    expect(plot()).not.toHaveAccessibleDescription(/Target/);

    await rerender({ threshold: { y: 30, label: "" } });
    expect(plot()).not.toHaveAccessibleDescription(/30/);
  });

  it("draws nothing for a value the log axis has no place for", () => {
    render(ChartLimits, { yScale: "log", threshold: { y: 0 } });
    expect(screen.queryByTestId("threshold")).toBeNull();
  });

  it("keeps the label of a horizontal chart inside the drawing", () => {
    render(ChartLimits, {
      orientation: "horizontal",
      threshold: { y: 100, label: "A target with a long name" },
    });
    const text = screen.getByText("A target with a long name");
    expect(text).toHaveAttribute("text-anchor", "middle");
    expect(Number(text.getAttribute("x"))).toBeLessThan(
      Number(
        screen
          .getByTestId("threshold")
          .querySelector("line")
          ?.getAttribute("x1"),
      ),
    );
  });
});

describe("ChartBand", () => {
  const paths = () => screen.getByTestId("band").querySelectorAll("path");

  it("fills between the bounds, from the first row that has both", () => {
    render(ChartLimits, { band: ["a"] });
    expect(paths()).toHaveLength(1);
    // Two rows with bounds: two corners at the top, two at the bottom.
    expect(paths()[0].getAttribute("d")?.match(/[ML]/g)).toHaveLength(4);
    expect(top("first")).toBe(100);
  });

  it("grows the axis its series is on", () => {
    render(ChartLimits, {
      band: ["b"],
      data: [
        { day: 0, metric: "a", value: 10, lo: null, hi: null },
        { day: 1, metric: "a", value: 50, lo: null, hi: null },
        { day: 0, metric: "b", value: 1, lo: 0, hi: 7 },
        { day: 1, metric: "b", value: 2, lo: 1, hi: 8 },
      ],
    });
    expect(top("first")).toBe(50);
    expect(top("second")).toBeGreaterThanOrEqual(8);
  });

  it("runs down to the start of a log axis when the lower bound has no place on it", () => {
    render(ChartLimits, {
      yScale: "log",
      band: ["a"],
      data: [
        { day: 0, metric: "a", value: 10, lo: 0, hi: 20 },
        { day: 1, metric: "a", value: 50, lo: 0, hi: 90 },
      ],
    });
    const d = paths()[0].getAttribute("d") ?? "";
    expect(d).not.toMatch(/NaN|Infinity/);
    expect(d).not.toBe("");
  });
});
