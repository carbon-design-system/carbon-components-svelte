import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { tick } from "svelte";
import { nextFrame } from "../../utils/next-frame";
import { stubResizeObserver } from "../../utils/stub-resize-observer";
import { user } from "../../utils/user";
import CirclePackChart from "./CirclePackChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Cloud" });
const circles = () =>
  Array.from(document.querySelectorAll<SVGGElement>(".bx--viz-pack__circle"));
const textsOf = () =>
  circles().map((circle) =>
    Array.from(circle.querySelectorAll("tspan"), (part) => part.textContent),
  );

afterEach(() => vi.unstubAllGlobals());

describe("CirclePackChart", () => {
  it("writes a value below a whole name, and draws a ring per group", () => {
    render(CirclePackChart);

    expect(textsOf()).toEqual([
      ["Compute", "4K"],
      ["Storage", "2K"],
      ["Warehouse", "4K"],
      [],
    ]);
    expect(document.querySelectorAll(".bx--viz-pack__ring")).toHaveLength(3);
  });

  it("gets smaller in a narrow place, and leaves out text without room", async () => {
    const { report } = stubResizeObserver();
    render(CirclePackChart);
    await nextFrame();
    report(() => 120, 120);
    await nextFrame();
    await tick();

    expect(document.querySelector("svg.bx--viz-chart__svg")).toHaveAttribute(
      "viewBox",
      "0 0 120 120",
    );
    expect(textsOf().flat()).not.toContain("4K");
  });

  it("goes through the circles with the keys, and selects one", async () => {
    const onselect = vi.fn();
    render(CirclePackChart, { options: { selectable: true }, onselect });

    slider().focus();
    await user.keyboard("{End}{ArrowLeft}{Enter}");
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Warehouse: 4K, 40%, Data, selected",
    );
    expect(onselect).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "Data/Warehouse", value: 3950 }),
    );
    expect(screen.getByTestId("selected")).toHaveTextContent("Data/Warehouse");
  });

  it("names the group in the tooltip", async () => {
    const onhover = vi.fn();
    render(CirclePackChart, { onhover });

    await fireEvent.mouseEnter(circles()[1]);
    expect(onhover).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "Platform/Storage", share: 0.2 }),
    );
    await waitFor(() =>
      expect(
        document.querySelector(".bx--viz-chart-tooltip"),
      ).toHaveTextContent(/Platform\s*Storage\s*2K \(20%\)/),
    );
    await fireEvent.mouseLeave(circles()[1]);
    expect(onhover).toHaveBeenLastCalledWith(null);
  });

  it("hides a group from the legend", async () => {
    render(CirclePackChart);

    await user.click(screen.getByRole("button", { name: "Platform" }));
    expect(screen.getByTestId("hidden")).toHaveTextContent("Platform");
    expect(textsOf()[0]).toEqual(["Warehouse", "4K"]);
  });
});
