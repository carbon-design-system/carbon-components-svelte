import { render, screen } from "@testing-library/svelte";
import ChartMarkerSpan from "./ChartMarkerSpan.test.svelte";

const numbers = (node: Element | null, ...names: string[]) =>
  names.map((name) => Math.round(Number(node?.getAttribute(name))));
/** Where the shade starts and ends, and the rules, from left to right. */
const drawn = () => {
  const marker = screen.getByTestId("marker");
  const [x, width] = numbers(marker.querySelector("rect"), "x", "width");
  return {
    shade: [x, x + width],
    rules: [...marker.querySelectorAll("line")].flatMap((line) =>
      numbers(line, "x1"),
    ),
  };
};
const label = () => {
  const node = screen.getByText("Outage");
  return [...numbers(node, "x"), node.getAttribute("text-anchor")];
};
const plot = () => screen.getByRole("slider", { name: "Orders" });

// The plot runs from 50 to 550, a day every 50 px.
describe("ChartMarker with `to`", () => {
  it("shades the span, with a rule at both ends and the label before it", () => {
    render(ChartMarkerSpan);

    expect(drawn()).toEqual({ shade: [250, 350], rules: [250, 350] });
    expect(label()).toEqual([244, "end"]);
  });

  it.each([
    ["starts before", 5, 12, { shade: [50, 150], rules: [150] }, 156],
    ["ends after", 18, 25, { shade: [450, 550], rules: [450] }, 444],
    ["covers", 5, 25, { shade: [50, 550], rules: [] }, 56],
  ])(
    "cuts a span that %s the chart, with no rule there",
    (_, from, to, box, x) => {
      render(ChartMarkerSpan, { from, to });

      expect(drawn()).toEqual(box);
      expect(label()[0]).toBe(x);
    },
  );

  it("draws and says nothing for a span that is not on the chart", () => {
    render(ChartMarkerSpan, { from: 22, to: 25 });

    expect(screen.queryByTestId("marker")).toBeNull();
    expect(plot()).not.toHaveAccessibleDescription(/Outage/);
  });

  it("covers the slots of its days between bars", async () => {
    const { rerender } = render(ChartMarkerSpan, { bars: true });
    const step = 500 / 11;
    const at = (slot: number) => Math.round(50 + slot * step);

    expect(drawn()).toEqual({
      shade: [at(4), at(7)],
      rules: [at(4), at(7)],
    });
    expect(plot()).toHaveAccessibleDescription(/Outage: .*14.* to .*16.*\.$/);

    await rerender({ to: 14 });
    expect(drawn().shade).toEqual([at(4), at(5)]);
    await rerender({ from: 5, to: 11 });
    expect(drawn()).toEqual({ shade: [at(0), at(2)], rules: [at(2)] });
  });

  it("lies across the plot of a horizontal chart", () => {
    render(ChartMarkerSpan, {
      bars: true,
      options: { orientation: "horizontal" },
    });

    const rect = screen.getByTestId("marker").querySelector("rect");
    const [width, height] = numbers(rect, "width", "height");
    expect(width).toBe(500);
    expect(height).toBeLessThan(100);
  });

  it("names the span with both times in the description, while it is there", async () => {
    const { rerender } = render(ChartMarkerSpan);
    expect(plot()).toHaveAccessibleDescription(
      /Outage: Dec 14, 2026 to Dec 16, 2026\.$/,
    );

    await rerender({ marker: null });
    expect(plot()).not.toHaveAccessibleDescription(/Outage/);
  });

  it("without `to`, marks one moment over the plot", () => {
    render(ChartMarkerSpan, { marker: { to: undefined } });

    const marker = screen.getByTestId("marker");
    expect(marker.querySelector("rect")).toBeNull();
    expect(marker.querySelectorAll("line")).toHaveLength(1);
    expect(label()).toEqual([250, "middle"]);
    expect(plot()).not.toHaveAccessibleDescription(/Outage/);
  });
});
