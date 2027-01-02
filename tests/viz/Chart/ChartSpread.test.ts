import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import ChartSpread from "./ChartSpread.test.svelte";

const all = (part: string) => [
  ...document.querySelectorAll<SVGElement>(`.bx--viz-${part}`),
];
const highestTick = () =>
  Math.max(
    ...all("axis__label").map((label) =>
      Number(label.textContent?.replace("−", "-")),
    ),
  );
const texts = () =>
  all("labels__label").map((text) => text.textContent?.trim());

describe("the marks of a spread", () => {
  it("counts the points of a cell, and says what its colors mean", () => {
    render(ChartSpread, { kind: "hexbin" });

    const cells = all("hexbin__cell");
    expect(cells).toHaveLength(2);
    expect(cells[0].style.getPropertyValue("--bx-viz-color")).toBe(
      "var(--cds-viz-seq-blue-11)",
    );
    expect(texts()).toEqual(["1", "3"]);
  });

  it("marks the cell of the point that the keys are on", async () => {
    render(ChartSpread, { kind: "hexbin" });

    screen.getByRole("slider").focus();
    await user.keyboard("{End}");
    expect(
      all("hexbin__cell").map((cell) =>
        cell.classList.contains("bx--viz-hexbin__cell--active"),
      ),
    ).toEqual([false, true]);
  });

  it("steps the keys through each point of a hexbin, from left to right", async () => {
    render(ChartSpread, {
      kind: "hexbin",
      data: [
        { x: 50, y: 5 },
        { x: 10, y: 1 },
        { x: 50, y: 9 },
      ],
    });
    const slider = screen.getByRole("slider");
    expect(slider).toHaveAttribute("max", "2");

    slider.focus();
    await user.keyboard("{Home}");
    expect(slider).toHaveAttribute("aria-valuetext", "10: 1");
    await user.keyboard("{End}");
    expect(slider).toHaveAttribute("aria-valuetext", "50: 5");
  });

  it("draws a contour for each level", () => {
    render(ChartSpread, { kind: "contours", options: { levels: 4 } });

    expect(all("contours__line")).toHaveLength(4);
  });

  it("keeps an error bar and a violin on the axis", () => {
    const { unmount } = render(ChartSpread, {
      kind: "errors",
      options: { error: () => 100 },
    });
    expect(all("errors__bar")).toHaveLength(4);
    expect(highestTick()).toBeGreaterThanOrEqual(180);
    unmount();

    render(ChartSpread, { kind: "violins" });
    expect(highestTick()).toBeGreaterThanOrEqual(300);
  });

  it("says the range of an error bar wherever it says the value", async () => {
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    const data = [
      { x: 20, y: 388 },
      { x: 80, y: 400 },
    ];
    const options = {
      lo: (row: { x: number }) => (row.x === 20 ? 371 : null),
      hi: () => 402,
    };
    const { rerender } = render(ChartSpread, { kind: "errors", data, options });

    screen.getByRole("slider").focus();
    await user.keyboard("{Home}");
    expect(document.querySelector(".bx--viz-chart-tooltip")).toHaveTextContent(
      /388\s*Range\s*371 to 402/,
    );
    expect(screen.getByRole("slider")).toHaveAttribute(
      "aria-valuetext",
      expect.stringContaining("388, 371 to 402"),
    );

    await user.click(screen.getByRole("button", { name: "Copy data" }));
    expect(writeText).toHaveBeenCalledWith(
      "x\tseries\ty\tlow\thigh\r\n20\tSpread\t388\t371\t402\r\n80\tSpread\t400\t\t\r\n",
    );

    await rerender({ view: "table" });
    expect(
      screen.getAllByRole("cell").map((cell) => cell.textContent?.trim()),
    ).toEqual(["388 (371 to 402)", "400"]);
  });

  it("runs an error bar without a cap off a log axis, where its low end is not above zero", () => {
    render(ChartSpread, {
      kind: "errors",
      yScale: "log",
      options: { lo: (row: { x: number }) => (row.x > 50 ? 5 : 0), hi: "y" },
    });

    const caps = all("errors__bar").map(
      (bar) => (bar.getAttribute("d")?.match(/M/g)?.length ?? 0) - 1,
    );
    expect(caps).toEqual([1, 1, 1, 2]);
    expect(
      all("errors__bar").filter((bar) =>
        bar.getAttribute("d")?.includes("NaN"),
      ),
    ).toEqual([]);
  });

  it("draws no error bar without both ends", () => {
    render(ChartSpread, {
      kind: "errors",
      options: {
        lo: "x",
        hi: (row: { x: number }) => (row.x > 50 ? 90 : null),
      },
    });

    expect(all("errors__bar")).toHaveLength(1);
  });

  it("leaves out a line that explains too little", async () => {
    const label = ({ r2 }: { r2: number }) => `R² ${r2.toFixed(1)}`;
    const { rerender } = render(ChartSpread, {
      kind: "trend",
      options: { label, minFit: 0.5 },
    });
    expect(texts()).toEqual(["R² 1.0"]);

    await rerender({
      data: [1, 9, 9, 1].map((y, x) => ({ x, y })),
    });
    expect(all("trend__line")).toHaveLength(0);
    expect(texts()).toEqual([]);
  });

  it("keeps the labels of points clear of the names of quadrants", async () => {
    // A point whose label would be where the name of its quadrant is.
    const data = [
      { x: 1, y: 100 },
      { x: 100, y: 1 },
    ];
    const at = (text: string) =>
      all("labels__label")
        .filter((label) => label.textContent?.trim() === text)
        .map(
          (label) => `${label.getAttribute("x")},${label.getAttribute("y")}`,
        );
    const { rerender } = render(ChartSpread, { kind: "quadrants", data });
    const before = at("Point");

    await rerender({ options: { names: ["A long name for few", "", "", ""] } });
    expect(at("A long name for few")).toHaveLength(1);
    expect(at("Point")).not.toEqual(before);
  });

  it.each([
    { axis: "x", options: { x: 0 }, line: /^M[\d.]+,[\d.]+H[\d.]+$/ },
    { axis: "y", options: { y: 0 }, line: /^M[\d.]+,[\d.]+V[\d.]+$/ },
  ])(
    "draws one line and all names when $axis is zero on a log axis",
    ({ axis, options, line }) => {
      const names = ["Few", "Many", "Low", "High"];
      render(ChartSpread, {
        kind: "quadrants",
        [`${axis}Scale`]: "log",
        options: { ...options, names },
      });

      expect(all("quadrants__line")[0].getAttribute("d")).toMatch(line);
      const placed = all("labels__label--strong");
      expect(placed.map((name) => name.textContent?.trim())).toEqual(names);
      for (const name of placed) {
        expect(Number(name.getAttribute("x"))).toBeGreaterThan(0);
        expect(Number(name.getAttribute("y"))).toBeGreaterThan(0);
      }
    },
  );
});
