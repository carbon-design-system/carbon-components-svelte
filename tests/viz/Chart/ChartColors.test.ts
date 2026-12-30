import { render, screen } from "@testing-library/svelte";
import ChartColors from "./ChartColors.test.svelte";

const TOKEN = /--cds-viz-(?:distinct|group|cat)-[\d-]+|--cds-viz-neutral/g;

/** The colors a chart draws with, Tablet's first. */
const colorsOf = (id: string) => [
  ...new Set(screen.getByTestId(id).outerHTML.match(TOKEN)),
];

describe("ChartColors", () => {
  it.each(["line", "donut", "bar", "micro"])(
    "gives each name its color in the %s, whatever it leaves out",
    (id) => {
      render(ChartColors);

      expect(colorsOf(id)).toEqual([
        "--cds-viz-distinct-03",
        "--cds-viz-distinct-02",
      ]);
    },
  );

  it("puts `colors` over `names`, and the chart's own over both", () => {
    render(ChartColors, {
      options: {
        names: ["Desktop", "Mobile", "Tablet"],
        colors: { Mobile: "neutral", Tablet: "cat-05" },
      },
      own: { Tablet: "cat-09" },
    });

    expect(colorsOf("donut")).toEqual([
      "--cds-viz-cat-05",
      "--cds-viz-neutral",
    ]);
    expect(colorsOf("line")).toEqual(["--cds-viz-cat-09", "--cds-viz-neutral"]);
  });

  it("takes other names later", async () => {
    const { rerender } = render(ChartColors);

    await rerender({ options: { names: ["Mobile", "Tablet"], palette: 1 } });
    expect(colorsOf("donut")).toEqual([
      "--cds-viz-group-2-1-2",
      "--cds-viz-group-2-1-1",
    ]);
  });
});
