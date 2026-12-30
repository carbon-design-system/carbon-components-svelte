import { fireEvent, render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import SlopeChart from "./SlopeChart.test.svelte";

const geometry = vi.hoisted(() => ({ calls: 0 }));

vi.mock(
  "../../../src/viz/SlopeChart/slope-geometry.js",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../../src/viz/SlopeChart/slope-geometry.js")
      >();
    return {
      ...actual,
      buildSlope: (...args: Parameters<typeof actual.buildSlope>) => {
        geometry.calls += 1;
        return actual.buildSlope(...args);
      },
    };
  },
);

const slider = () => screen.getByRole("slider", { name: "Score change" });
const lines = () =>
  Array.from(document.querySelectorAll<SVGGElement>(".bx--viz-trace"));
const colors = () =>
  lines().map((line) => line.style.getPropertyValue("--bx-viz-color"));
const namesOf = (line: SVGGElement) =>
  Array.from(line.querySelectorAll(".bx--viz-trace__name")).map((name) =>
    name.textContent?.replace(/\s+/g, " ").trim(),
  );

const GRAY = "var(--cds-border-strong-01)";
const BLUE = "var(--bx-viz-single, var(--cds-viz-interactive))";

beforeEach(() => {
  geometry.calls = 0;
});

describe("SlopeChart", () => {
  it("names each line with its value at both ends", () => {
    render(SlopeChart);

    expect(lines().map(namesOf)).toEqual([
      ["Web 62", "71 Web"],
      ["Data 58", "39 Data"],
      ["Mobile 41", "41 Mobile"],
    ]);
  });

  it("cuts a name that is longer than its room, and keeps the value", () => {
    render(SlopeChart, { options: { labelWidth: 60 } });

    expect(namesOf(lines()[2])[0]).toMatch(/^Mo\S*… 41$/);
  });

  it("is one color, by direction, or by series", async () => {
    const { rerender } = render(SlopeChart);
    expect(colors()).toEqual([BLUE, BLUE, BLUE]);

    await rerender({ options: { colorBy: "direction" } });
    const [good, bad, flat] = colors();
    expect([good, bad, flat]).toEqual([
      "var(--cds-viz-success)",
      "var(--cds-viz-error)",
      GRAY,
    ]);
    await rerender({ options: { colorBy: "direction", positive: "down" } });
    expect(colors()).toEqual([bad, good, flat]);

    await rerender({ options: { colorBy: "series" } });
    expect(new Set(colors()).size).toBe(3);
  });

  it("grays all but the highlighted line, and draws that one last", () => {
    render(SlopeChart, {
      options: { highlight: ["Web"] },
      pageColors: { Web: "success" },
    });

    expect(lines().map((line) => namesOf(line)[0])).toEqual([
      "Data 58",
      "Mobile 41",
      "Web 62",
    ]);
    expect(colors()).toEqual([GRAY, GRAY, "var(--cds-viz-success)"]);
  });

  it("goes down the first column with the keys, without laying out again", async () => {
    const onhover = vi.fn();
    render(SlopeChart, { onhover });
    const built = geometry.calls;

    slider().focus();
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "3 lines, 2024 to 2025.",
    );
    expect(slider()).toHaveAccessibleDescription(
      "3 lines, 2024 to 2025. Largest rise: 9, Web. Largest fall: 19, Data.",
    );
    await user.keyboard("{ArrowDown}");
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Web: 62 2024, 71 2025, +9",
    );
    const tooltip = document.querySelector(".bx--viz-chart-tooltip");
    expect(tooltip).toHaveTextContent(/2024\s*62/);
    expect(tooltip).toHaveTextContent(/Change\s*\+9/);
    await user.keyboard("{ArrowDown}");
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Data: 58 2024, 39 2025, −19",
    );
    await user.keyboard("{End}");
    expect(onhover).toHaveBeenLastCalledWith(
      expect.objectContaining({ series: "Mobile", direction: "flat" }),
    );
    await user.keyboard("{Escape}");
    expect(onhover).toHaveBeenLastCalledWith(null);
    expect(geometry.calls).toBe(built);
  });

  it("selects with a click and with Enter, and takes the selection back", async () => {
    const onselect = vi.fn();
    render(SlopeChart, { onselect });

    await fireEvent.click(lines()[1]);
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({
        series: "Data",
        from: 58,
        to: 39,
        fromDatum: { year: 2024, team: "Data", score: 58 },
      }),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Data");

    slider().focus();
    await user.keyboard("{Home}{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("Web");
    await user.keyboard(" ");
    expect(screen.getByRole("status")).toHaveTextContent(/^$/);
  });

  it("shows its values and the change as a table", async () => {
    render(SlopeChart, { options: { toolbar: true } });

    await user.click(screen.getByRole("button", { name: "Show as table" }));
    const table = screen.getByRole("table");
    expect(
      Array.from(table.querySelectorAll("tr")).map((row) =>
        Array.from(row.children).map((cell) => cell.textContent?.trim()),
      ),
    ).toEqual([
      ["Team", "2024", "2025", "Change"],
      ["Web", "62", "71", "+9"],
      ["Data", "58", "39", "−19"],
      ["Mobile", "41", "41", "0"],
    ]);
  });

  it("says that no series has both periods", () => {
    render(SlopeChart, {
      data: [
        { year: 2024, team: "Web", score: 62 },
        { year: 2025, team: "Data", score: 39 },
      ],
    });

    expect(screen.getByText("No data")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
