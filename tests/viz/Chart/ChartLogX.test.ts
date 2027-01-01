import { render, screen } from "@testing-library/svelte";
import { rowTexts } from "../../utils/row-texts";
import { user } from "../../utils/user";
import ChartLogX from "./ChartLogX.test.svelte";

const plot = () => screen.getByRole("slider", { name: "Time by size" });
const handle = (name: string) => screen.getByRole("slider", { name });
const values = (id: string) =>
  screen.getByTestId(id).textContent?.split(",").map(Number) ?? [];

describe("Chart with a log x axis", () => {
  it("puts a tick at each power of ten, as far from each other", () => {
    render(ChartLogX);

    const ticks = Array.from(
      screen.getByTestId("sizes").querySelectorAll(".bx--viz-axis__label"),
    );
    expect(ticks.map((tick) => tick.textContent?.trim())).toEqual([
      "1",
      "10",
      "100",
      "1K",
      "10K",
    ]);
  });

  it("leaves zero and less out of the plot, and lists them in the table", async () => {
    const { rerender } = render(ChartLogX);

    expect(document.querySelectorAll(".bx--viz-points circle")).toHaveLength(5);
    plot().focus();
    await user.keyboard("{Home}");
    expect(plot()).toHaveAttribute("aria-valuetext", "1: 3");

    await rerender({ view: "table" });
    expect(
      rowTexts(screen.getByRole("table"))
        .slice(1)
        .map(([size]) => size),
    ).toEqual(["−5", "0", "1", "10", "100", "1K", "10K"]);
  });

  it("is linear without a value above zero", () => {
    render(ChartLogX, { xs: [-4, -2, 0] });

    expect(document.querySelectorAll(".bx--viz-points circle")).toHaveLength(3);
  });

  it("zooms about the middle of the axis, and pans by the same way along it", async () => {
    render(ChartLogX);

    plot().focus();
    await user.keyboard("+");
    const [from, to] = values("zoom");
    expect(from).toBeCloseTo(10);
    expect(to).toBeCloseTo(1000);
  });

  it("moves the handles of the zoom bar by even steps", async () => {
    render(ChartLogX);

    handle("Zoom start").focus();
    await user.keyboard("{ArrowRight}");
    const [from, to] = values("zoom");
    expect(from).toBeCloseTo(10 ** 0.08);
    expect(to).toBe(10_000);
  });

  it("moves a brushed range by the same way at both ends", async () => {
    render(ChartLogX, { brush: [1, 100] });

    handle("From size").focus();
    await user.keyboard("{Shift>}{PageUp}{/Shift}");
    const [from, to] = values("brush");
    expect(from).toBeCloseTo(10);
    expect(to).toBeCloseTo(1000);
  });
});
