import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import DumbbellChart from "./DumbbellChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Scores by team" });
const pairs = () =>
  Array.from(
    document.querySelectorAll<SVGGElement>(".bx--viz-dumbbells__pair"),
  );
const parts = (name: string) =>
  Array.from(
    document.querySelectorAll<SVGElement>(`.bx--viz-dumbbells__${name}`),
  );
const colors = (name: string) =>
  parts(name).map((part) => part.style.getPropertyValue("--bx-viz-color"));
const at = (part: Element, name: string) => Number(part.getAttribute(name));
const labels = (side: string) =>
  Array.from(
    document.querySelectorAll(`.bx--viz-axis--${side} .bx--viz-axis__label`),
    (node) => node.textContent?.trim(),
  );

const GRAY = "var(--cds-viz-neutral)";
const BLUE = "var(--cds-viz-interactive)";
const CONTEXT = "var(--cds-border-strong-01)";

describe("DumbbellChart", () => {
  it("lists categories down the left, with a bar from the first value to the second, not from zero", () => {
    render(DumbbellChart);

    expect(labels("left")).toEqual(["Web", "Data"]);
    expect(labels("bottom")[0]).not.toBe("0");
    const [web, data] = parts("bar");
    expect(at(web, "x2")).toBeGreaterThan(at(web, "x1"));
    expect(at(data, "x2")).toBeLessThan(at(data, "x1"));
    expect(at(web, "y1")).toBe(at(web, "y2"));
  });

  it("stands up when vertical", () => {
    render(DumbbellChart, { options: { orientation: "vertical" } });

    expect(labels("bottom")).toEqual(["Web", "Data"]);
    const [web] = parts("bar");
    expect(at(web, "x1")).toBe(at(web, "x2"));
    expect(at(web, "y2")).toBeLessThan(at(web, "y1"));
  });

  it("goes from a gray ring to a blue dot, or the colors given", async () => {
    const { rerender } = render(DumbbellChart);

    expect(colors("ring")).toEqual([GRAY, GRAY]);
    expect(colors("dot")).toEqual([BLUE, BLUE]);

    await rerender({ options: { from: "2026" } });
    expect(colors("ring")).toEqual([GRAY, GRAY]);
    const [web] = parts("bar");
    expect(at(web, "x2")).toBeLessThan(at(web, "x1"));

    await rerender({ options: { colors: { 2026: "success" } } });
    expect(colors("dot")).toEqual(Array(2).fill("var(--cds-viz-success)"));
  });

  it("shows both ends of a pair with equal values", () => {
    render(DumbbellChart, {
      data: [
        ["Web", 16, 16],
        ["Data", 71, 20],
      ].flatMap(([team, from, to]) => [
        { team: String(team), year: "2025", score: Number(from) },
        { team: String(team), year: "2026", score: Number(to) },
      ]),
    });

    const [web, data] = parts("ring");
    const [dot] = parts("dot");
    expect(at(web, "r")).toBeGreaterThan(at(dot, "r"));
    expect(at(data, "r")).toBeLessThan(at(dot, "r"));
  });

  it("follows the colors of the page", () => {
    render(DumbbellChart, { pageColors: { 2025: "warning" } });

    expect(colors("ring")).toEqual(Array(2).fill("var(--cds-viz-warning)"));
    expect(colors("dot")).toEqual([BLUE, BLUE]);
  });

  it("grays both ends of the pairs that aren't highlighted", () => {
    render(DumbbellChart, { options: { highlight: ["Data"] } });

    expect(colors("ring")).toEqual([CONTEXT, GRAY]);
    expect(colors("dot")).toEqual([CONTEXT, BLUE]);
  });

  it("lists only the two series it draws", () => {
    render(DumbbellChart, {
      data: ["2024", "2025", "2026"].map((year, i) => ({
        team: "Web",
        year,
        score: 60 + i,
      })),
      options: { from: "2024", to: "2026" },
    });

    expect(
      screen
        .getAllByRole("button", { pressed: true })
        .map((button) => button.textContent?.trim()),
    ).toEqual(["2024", "2026"]);
  });

  it("reads both values of the focused category, dimming the rest", async () => {
    render(DumbbellChart);

    slider().focus();
    await user.keyboard("{End}");
    const tooltip = document.querySelector(".bx--viz-chart-tooltip");
    expect(tooltip).toHaveTextContent("Data");
    expect(tooltip).toHaveTextContent(/2025\s*71/);
    expect(tooltip).toHaveTextContent(/2026\s*65/);
    expect(pairs()[0]).toHaveClass("bx--viz-dumbbells__pair--dimmed");
    expect(pairs()[1]).not.toHaveClass("bx--viz-dumbbells__pair--dimmed");
  });

  describe("description", () => {
    const description = () =>
      document.querySelector("figure .bx--visually-hidden[id]")?.textContent;

    it("says the largest rise and the largest fall", async () => {
      const { rerender } = render(DumbbellChart);
      expect(description()).toBe(
        "2 rows, 2025 to 2026. Largest rise: 16, Web. Largest fall: 6, Data.",
      );

      await rerender({ options: { from: "2026", to: "2025" } });
      expect(description()).toBe(
        "2 rows, 2026 to 2025. Largest rise: 6, Data. Largest fall: 16, Web.",
      );
    });

    it("counts only the rows with both values", () => {
      render(DumbbellChart, {
        data: [
          { team: "Web", year: "2025", score: 62 },
          { team: "Web", year: "2026", score: 78 },
          { team: "Data", year: "2025", score: 71 },
        ],
      });
      expect(description()).toBe("1 row, 2025 to 2026. Largest rise: 16, Web.");
    });

    it("says the values when one series is hidden", () => {
      render(DumbbellChart, { options: { hidden: ["2025"] } });
      expect(description()).toBe(
        "2 points, Web to Data. Highest: 78, Web. Lowest: 65, Data.",
      );
    });
  });
});
