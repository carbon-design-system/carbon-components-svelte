import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import ScatterChart from "./ScatterChart.test.svelte";

const slider = () =>
  screen.getByRole("slider", { name: "Latency against CPU" });
const points = () =>
  Array.from(document.querySelectorAll(".bx--viz-points__point"));
const tooltip = () => document.querySelector(".bx--viz-chart-tooltip");

describe("ScatterChart", () => {
  it("steps through the points from left to right, whatever their order in the data", async () => {
    render(ScatterChart);
    expect(points()).toHaveLength(4);
    // The row without a value is no stop.
    expect(slider()).toHaveAttribute("max", "3");
    expect(slider()).toHaveAttribute("aria-valuetext", "4 points, 10 to 90.");

    slider().focus();
    const read: Array<string | null> = [];
    const step = async (left: number): Promise<void> => {
      if (left === 0) return;
      await user.keyboard("{ArrowRight}");
      read.push(slider().getAttribute("aria-valuetext"));
      await step(left - 1);
    };
    await step(4);
    expect(read).toEqual(["10: a 100", "30: b 250", "50: a 300", "90: b 200"]);
    expect(
      points().filter((point) =>
        point.classList.contains("bx--viz-points__point--dimmed"),
      ),
    ).toHaveLength(3);
  });

  it("names both measures in the tooltip by their title or their field", async () => {
    render(ScatterChart, { options: { yTitle: "Latency (ms)" } });
    slider().focus();
    await user.keyboard("{End}");
    expect(tooltip()).toHaveTextContent(/Cpu\s*90/);
    expect(tooltip()).toHaveTextContent(/Latency \(ms\)\s*200/);
  });

  it("selects the focused point", async () => {
    const onselect = vi.fn();
    render(ScatterChart, { onselect });
    slider().focus();
    await user.keyboard("{Home}{Enter}");
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({
        series: "a",
        datum: { cpu: 10, latency: 100, tier: "a", cost: 5 },
      }),
    );
    expect(
      points().filter((point) =>
        point.classList.contains("bx--viz-points__point--selected"),
      ),
    ).toHaveLength(1);
  });

  it("writes the size of a bubble in the tooltip", async () => {
    render(ScatterChart, { options: { size: "cost", sizeLabel: "Cost" } });
    expect(Number(points()[0].getAttribute("r"))).toBeCloseTo(24);
    slider().focus();
    await user.keyboard("{End}");
    expect(tooltip()).toHaveTextContent(/Cost\s*80/);
  });

  it("labels the points it has room for, and all of them when asked", async () => {
    const data = Array.from({ length: 30 }, (_, i) => ({
      cpu: 50 + i / 100,
      latency: 100,
      tier: "a",
      cost: i,
    })).concat({ cpu: 0, latency: 0, tier: "a", cost: 99 });
    const { rerender } = render(ScatterChart, {
      data,
      options: { label: "cost", labels: "auto" },
    });
    const texts = () => document.querySelectorAll(".bx--viz-labels__label");
    expect(screen.getByText("99")).toBeInTheDocument();
    expect(texts().length).toBeLessThan(10);

    await rerender({ options: { label: "cost", labels: "all" } });
    expect(texts()).toHaveLength(31);
  });

  it("paints on a canvas past the threshold, and keeps the selected and the hovered point as elements", async () => {
    render(ScatterChart, {
      options: { canvasThreshold: 3 },
      selected: { series: "b", index: 0 },
    });
    expect(document.querySelector("canvas")).toBeInTheDocument();
    expect(points()).toHaveLength(1);
    slider().focus();
    await user.keyboard("{Home}");
    expect(points()).toHaveLength(2);
  });

  it("describes how far the points reach, by the names of the axes", async () => {
    const description = () =>
      document.querySelector("figure .bx--visually-hidden[id]")?.textContent;
    const { rerender } = render(ScatterChart);
    expect(description()).toBe(
      "2 series, 4 points. Cpu: 10 to 90. Latency: 100 to 300.",
    );

    await rerender({ options: { xTitle: "CPU (%)", yTitle: "Latency (ms)" } });
    expect(description()).toBe(
      "2 series, 4 points. CPU (%): 10 to 90. Latency (ms): 100 to 300.",
    );
  });
});
