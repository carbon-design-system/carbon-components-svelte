import { render, screen } from "@testing-library/svelte";
import { CONTEXT_COLOR } from "../../../src/viz/utils/page-colors.js";
import { user } from "../../utils/user";
import BarChart from "./BarChart.test.svelte";

const geometry = vi.hoisted(() => ({ calls: 0 }));

vi.mock("../../../src/viz/Chart/bar-geometry.js", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("../../../src/viz/Chart/bar-geometry.js")
    >();
  return {
    ...actual,
    buildBars: (...args: Parameters<typeof actual.buildBars>) => {
      geometry.calls += 1;
      return actual.buildBars(...args);
    },
  };
});

const chart = () => screen.getByRole("slider", { name: "Revenue by quarter" });
const bars = () =>
  Array.from(document.querySelectorAll<SVGRectElement>(".bx--viz-bars__bar"));
const labels = (side: string) =>
  Array.from(
    document.querySelectorAll(`.bx--viz-axis--${side} .bx--viz-axis__label`),
  ).map((node) => node.textContent);

beforeEach(() => {
  geometry.calls = 0;
});

describe("BarChart", () => {
  it("draws one bar per datum over a categorical axis that starts at zero", () => {
    render(BarChart);

    expect(bars()).toHaveLength(6);
    expect(labels("bottom")).toEqual(["Q1", "Q2", "Q3"]);
    expect(labels("left")[0]).toBe("0");
  });

  it("gives dates their own slots, labelled by their spacing", () => {
    render(BarChart, {
      data: [0, 1, 2].map((month) => ({
        quarter: new Date(2026, month, 1),
        product: "a",
        revenue: 10 + month,
      })),
    });

    expect(labels("bottom")).toEqual(["Jan", "Feb", "Mar"]);
    expect(bars()).toHaveLength(3);
  });

  it("stacks series and grows the y axis to fit the piles", async () => {
    const { rerender } = render(BarChart);
    expect(labels("left").at(-1)).toBe("50");

    await rerender({ mode: "stacked" });
    expect(Number(labels("left").at(-1))).toBeGreaterThanOrEqual(80);
    const [a1, , , b1] = bars();
    expect(a1.getAttribute("x")).toBe(b1.getAttribute("x"));

    await rerender({ mode: "grouped" });
    expect(labels("left").at(-1)).toBe("50");
  });

  it("draws a prior period after its own series, and none in a pile", async () => {
    const DAY = 86_400_000;
    const { rerender } = render(BarChart, {
      compare: { period: DAY },
      labels: "outside",
      data: [0, 1].flatMap((day) => [
        { quarter: new Date(day * DAY), product: "a", revenue: 10 + day },
        { quarter: new Date(day * DAY), product: "b", revenue: 30 + day },
      ]),
    });
    const written = () =>
      Array.from(
        document.querySelectorAll<SVGTextElement>(".bx--viz-labels__label"),
      )
        .sort(
          (a, b) => Number(a.getAttribute("x")) - Number(b.getAttribute("x")),
        )
        .map((label) => label.textContent?.trim());
    expect(written()).toEqual(["10", "30", "11", "10", "31", "30"]);

    await rerender({ hidden: ["a"] });
    expect(written()).toEqual(["30", "31", "30"]);

    await rerender({ hidden: [], mode: "stacked" });
    expect(bars()).toHaveLength(4);
    expect(written()).toEqual(["40", "42"]);
  });

  it("shows shares from 0% to 100% when normalized", () => {
    render(BarChart, { mode: "normalized" });

    expect(labels("left")[0]).toBe("0%");
    expect(labels("left").at(-1)).toBe("100%");
  });

  describe("normalized", () => {
    const quarters = (...shares: number[][]) =>
      shares.flatMap((values, i) =>
        values.map((revenue, j) => ({
          quarter: `Q${i + 1}`,
          product: "abcd"[j],
          revenue,
        })),
      );
    const tooltip = () => document.querySelector(".bx--viz-chart-tooltip");

    it("writes each value with its share in the tooltip and for a screen reader", async () => {
      const { rerender } = render(BarChart, { mode: "normalized" });

      chart().focus();
      await user.keyboard("{Home}");
      expect(tooltip()).toHaveTextContent("Q1 b 30 (75%) a 10 (25%)");
      expect(chart()).toHaveAttribute(
        "aria-valuetext",
        "Q1: a 10 (25%), b 30 (75%)",
      );

      await rerender({ yFormat: { style: "currency", currency: "USD" } });
      expect(tooltip()).toHaveTextContent("a $10.00 (25%)");
      expect(labels("left").at(-1)).toBe("100%");

      await rerender({ hidden: ["b"] });
      expect(tooltip()).toHaveTextContent("a $10.00 (100%)");
    });

    it("rounds the shares so that they add up, and hides no small part", async () => {
      render(BarChart, {
        mode: "normalized",
        data: quarters([1, 1, 1], [0, 1, 999, -5]),
      });

      chart().focus();
      await user.keyboard("{Home}");
      expect(tooltip()).toHaveTextContent("c 1 (33%) b 1 (33%) a 1 (34%)");
      await user.keyboard("{End}");
      expect(tooltip()).toHaveTextContent(
        "d −5 c 999 (100%) b 1 (<1%) a 0 (0%)",
      );
    });

    it("labels the bars with their shares", () => {
      render(BarChart, { mode: "normalized", labels: "outside" });

      expect(
        Array.from(
          document.querySelectorAll(".bx--viz-labels__label"),
          (label) => label.textContent?.trim(),
        ),
      ).toEqual(["25%", "33%", "38%", "75%", "67%", "62%"]);
    });

    it("fades a label inside a bar with the bar, and no total over one", async () => {
      const { rerender } = render(BarChart, {
        mode: "normalized",
        labels: "inside",
      });
      const faded = () =>
        Array.from(
          document.querySelectorAll(".bx--viz-labels__label--dimmed"),
          (label) => label.textContent?.trim(),
        );

      chart().focus();
      await user.keyboard("{Home}");
      expect(faded()).toEqual(["33%", "38%", "67%", "62%"]);

      await rerender({ mode: "stacked", labels: "outside" });
      expect(faded()).toEqual([]);
    });

    it("says the largest and the smallest share, and a target in percent", () => {
      const { container } = render(BarChart, {
        mode: "normalized",
        goal: 0.5,
      });

      expect(container).toHaveTextContent(
        "Highest: 75%, b, Q1. Lowest: 25%, a, Q1. Target: 50%.",
      );
    });

    it("shows the amounts in the table", () => {
      render(BarChart, { mode: "normalized", view: "table" });

      expect(
        screen.getAllByRole("cell").map((cell) => cell.textContent?.trim()),
      ).toEqual(["10", "30", "20", "40", "30", "50"]);
    });
  });

  it("regroups when a series is hidden", async () => {
    const { rerender } = render(BarChart);
    const wide = Number(bars()[0].getAttribute("width"));

    await rerender({ hidden: ["b"] });
    expect(bars()).toHaveLength(3);
    expect(Number(bars()[0].getAttribute("width"))).toBeGreaterThanOrEqual(
      wide,
    );
  });

  it("moves slot to slot with the keyboard, dimming the rest, without rebuilding bars", async () => {
    render(BarChart);
    const built = geometry.calls;

    chart().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(document.querySelector(".bx--viz-bars__band")).not.toBeNull();
    expect(
      bars().filter(
        (bar) => !bar.classList.contains("bx--viz-bars__bar--dimmed"),
      ),
    ).toHaveLength(2);
    expect(document.querySelector(".bx--viz-chart-tooltip")).toHaveTextContent(
      "Q2",
    );
    expect(geometry.calls).toBe(built);
  });

  it("ends a long category name in an ellipsis and keeps it whole in a title", () => {
    const long = "North America and the Caribbean";
    const data = [long, "Europe", "Asia Pacific"].map((quarter, i) => ({
      quarter,
      product: "a",
      revenue: 10_000 * (i + 1),
    }));
    const texts = (side: string) =>
      Array.from(
        document.querySelectorAll(
          `.bx--viz-axis--${side} .bx--viz-axis__label`,
        ),
      );
    const shown = (node: Element) =>
      Array.from(node.childNodes)
        .filter((child) => child.nodeType === Node.TEXT_NODE)
        .map((child) => child.textContent)
        .join("")
        .trim();

    for (const orientation of ["vertical", "horizontal"] as const) {
      document.body.innerHTML = "";
      render(BarChart, { data, orientation, width: 240 });
      const side = orientation === "vertical" ? "bottom" : "left";
      const [first, second] = texts(side);
      expect(shown(first)).toMatch(/…$/);
      expect(shown(first).length).toBeLessThan(long.length);
      expect(first.querySelector("title")).toHaveTextContent(long);
      expect(shown(second)).toBe("Europe");
      expect(second.querySelector("title")).toBeNull();
      // Values are never cut.
      const values = texts(side === "bottom" ? "left" : "bottom").map(shown);
      expect(values.every((value) => !value.includes("…"))).toBe(true);
    }

    // Dates become categories on a bar chart, and stay whole too.
    document.body.innerHTML = "";
    render(BarChart, {
      width: 240,
      data: Array.from({ length: 8 }, (_, month) => ({
        quarter: new Date(2026, month, 1),
        product: "a",
        revenue: 10 + month,
      })),
    });
    expect(texts("bottom").length).toBeGreaterThan(0);
    expect(texts("bottom").some((node) => shown(node).includes("…"))).toBe(
      false,
    );
  });

  it("lists categories down the left and values along the bottom when horizontal", async () => {
    render(BarChart, { orientation: "horizontal" });

    expect(labels("left")).toEqual(["Q1", "Q2", "Q3"]);
    expect(labels("bottom")[0]).toBe("0");
    const titles = (side: string) =>
      document.querySelector(`.bx--viz-axis--${side} .bx--viz-axis__title`)
        ?.textContent;
    expect(titles("left")).toBe("Quarter");
    expect(titles("bottom")).toBe("Revenue");

    // Bars are wider than tall, and a larger value is a longer bar.
    const [q1, q2] = bars().map((bar) => ({
      width: Number(bar.getAttribute("width")),
      height: Number(bar.getAttribute("height")),
    }));
    expect(q1.width).toBeGreaterThan(q1.height);
    expect(q2.width).toBeCloseTo(q1.width * 2);

    // Down moves along the categories, right across the series.
    const onselect = vi.fn();
    render(BarChart, { orientation: "horizontal", onselect });
    screen.getAllByRole("slider")[1].focus();
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowRight}{Enter}");
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({ series: "b", index: 1 }),
    );
    // The tooltip sits over or under the row instead of beside a ruler.
    const horizontal = document.querySelectorAll("figure")[1];
    const tooltip = horizontal.querySelector(".bx--viz-chart-tooltip");
    expect(tooltip).toHaveTextContent("Q2");
    expect(tooltip).not.toHaveClass("bx--viz-chart-tooltip--flipped");
    const band = horizontal.querySelector(".bx--viz-bars__band");
    expect(Number(band?.getAttribute("width"))).toBeGreaterThan(
      Number(band?.getAttribute("height")),
    );
  });

  it("draws the highlighted bars of one series in the color of the series", async () => {
    const fills = () =>
      bars().map((bar) => bar.style.getPropertyValue("--bx-viz-color"));
    const data = ["Q1", "Q2", "Q3"].map((quarter) => ({
      quarter,
      product: "a",
      revenue: 10,
    }));
    const { rerender } = render(BarChart, { data });
    const [plain] = fills();

    await rerender({ highlight: ["Q1", "Q3"] });
    expect(fills()).toEqual([plain, CONTEXT_COLOR, plain]);

    await rerender({ colors: { a: "cat-07" } });
    const [picked, rest, last] = fills();
    expect(picked).not.toBe(plain);
    expect([rest, last]).toEqual([CONTEXT_COLOR, picked]);
  });

  it("selects the focused datum", async () => {
    const onselect = vi.fn();
    render(BarChart, { onselect });

    chart().focus();
    await user.keyboard("{ArrowRight}{ArrowDown}{Enter}");
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({
        series: "b",
        index: 0,
        datum: { quarter: "Q1", product: "b", revenue: 30 },
      }),
    );
  });

  it("lists the top of a stack first in the tooltip, and series order when grouped", async () => {
    const rows = () =>
      Array.from(
        document.querySelectorAll(".bx--viz-chart-tooltip__label"),
      ).map((el) => el.textContent?.trim());
    const { rerender } = render(BarChart);
    chart().focus();
    await user.keyboard("{ArrowRight}");
    const grouped = rows();
    expect(grouped.length).toBeGreaterThan(1);

    await rerender({ mode: "stacked" });
    chart().focus();
    await user.keyboard("{ArrowRight}");
    expect(rows()).toEqual([...grouped].reverse());
  });

  it("draws no bar for zero on a log axis, and still writes it in the tooltip", async () => {
    render(BarChart, {
      yScale: "log",
      data: [
        { quarter: "Q1", product: "a", revenue: 0 },
        { quarter: "Q2", product: "a", revenue: 10 },
        { quarter: "Q3", product: "a", revenue: 10_000 },
      ],
    });

    expect(labels("left")[0]).toBe("1");
    expect(bars()).toHaveLength(2);
    chart().focus();
    await user.keyboard("{ArrowRight}");
    expect(
      document.querySelector(".bx--viz-chart-tooltip__value"),
    ).toHaveTextContent(/^0$/);
  });

  it("keeps stacks on a linear axis", () => {
    render(BarChart, { yScale: "log", mode: "stacked" });

    expect(labels("left")[0]).toBe("0");
  });

  it("writes the total over a stack and the value over a single bar", async () => {
    const texts = () =>
      Array.from(document.querySelectorAll(".bx--viz-labels__label")).map(
        (node) => node.textContent?.trim(),
      );
    const { rerender } = render(BarChart, { labels: "outside" });
    expect(texts()).toEqual(["10", "20", "30", "30", "40", "50"]);

    await rerender({ mode: "stacked" });
    expect(texts()).toEqual(["40", "60", "80"]);

    await rerender({ labels: "inside" });
    expect(texts()).toEqual(["10", "20", "30", "30", "40", "50"]);
  });

  it("may move its bars from the second frame on, never on the way in", async () => {
    const { container } = render(BarChart, { transition: true });
    const figure = container.querySelector("figure");
    expect(figure).not.toHaveClass("bx--viz-chart--transition");

    await vi.waitFor(() =>
      expect(figure).toHaveClass("bx--viz-chart--transition"),
    );
  });

  it("says that the data could not load", () => {
    render(BarChart, { error: true });

    expect(screen.getByText("Could not load this chart")).toBeInTheDocument();
  });

  it("marks the datum it starts out with as selected", () => {
    render(BarChart, { selected: { series: "b", index: 1 } });
    const bars = Array.from(document.querySelectorAll(".bx--viz-bars__bar"));
    expect(
      bars.map((bar) => bar.classList.contains("bx--viz-bars__bar--selected")),
    ).toEqual([false, false, false, false, true, false]);
  });
});
