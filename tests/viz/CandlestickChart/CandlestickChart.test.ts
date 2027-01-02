import { render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import CandlestickChart from "./CandlestickChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Price" });
const tooltip = () => document.querySelector(".bx--viz-chart-tooltip");
const slots = () => Array.from(document.querySelectorAll(".bx--viz-slot"));
const selected = () =>
  slots().map((slot) => slot.classList.contains("bx--viz-slot--selected"));
const FRIDAY = { day: "Fri", open: 101, high: 112, low: 100, close: 111 };

describe("CandlestickChart", () => {
  it("leaves out a period without all four prices, and keeps every wick inside the plot", () => {
    render(CandlestickChart);

    expect(slots()).toHaveLength(4);
    const prices = Array.from(
      document.querySelectorAll(".bx--viz-axis--left .bx--viz-axis__label"),
      (label) => Number(label.textContent),
    );
    expect(Math.max(...prices)).toBeGreaterThanOrEqual(112);
    expect(Math.min(...prices)).toBeLessThanOrEqual(95);
    expect(Math.min(...prices)).toBeGreaterThan(0);
  });

  it("reads the four prices of a period and its change", async () => {
    const onhover = vi.fn();
    render(CandlestickChart, { onhover });

    slider().focus();
    await user.keyboard("{End}");
    for (const text of [
      /Open\s*101/,
      /High\s*112/,
      /Low\s*100/,
      /Close\s*111/,
      /Change\s*\+10/,
    ]) {
      expect(tooltip()).toHaveTextContent(text);
    }
    expect(onhover).toHaveBeenLastCalledWith({ period: "Fri", datum: FRIDAY });
  });

  it("selects a period by its name, and the reset button takes it away", async () => {
    const onselect = vi.fn();
    render(CandlestickChart, { onselect, options: { selected: "Mon" } });
    expect(selected()).toEqual([true, false, false, false]);

    slider().focus();
    await user.keyboard("{End}{Enter}");
    expect(onselect).toHaveBeenCalledTimes(1);
    expect(onselect).toHaveBeenCalledWith({
      period: "Fri",
      datum: FRIDAY,
      originalEvent: expect.any(KeyboardEvent),
    });
    expect(selected()).toEqual([false, false, false, true]);

    await user.click(screen.getByRole("button", { name: "Reset zoom" }));
    expect(selected()).toEqual([false, false, false, false]);
  });

  it("says how the closing price moved, and between which prices", async () => {
    const { rerender } = render(CandlestickChart);

    expect(slider()).toHaveAccessibleDescription(
      "4 periods, Mon to Fri. From 106 to 111, up 5%. Highest: 112, Fri. Lowest: 95, Mon.",
    );

    await rerender({ options: { locale: "de-DE" } });
    expect(slider()).toHaveAccessibleDescription(/up 5\s%\./);

    await rerender({ data: [FRIDAY], options: {} });
    expect(slider()).toHaveAccessibleDescription(
      "1 period, Fri. Highest: 112, Fri. Lowest: 100, Fri.",
    );
  });

  it("takes the last of two rows for one period", () => {
    render(CandlestickChart, {
      data: [
        { day: "Mon", open: 100, high: 101, low: 99, close: 100 },
        { day: "Mon", open: 100, high: 105, low: 99, close: 104 },
      ],
      options: { view: "table" },
    });

    expect(
      within(screen.getByRole("table"))
        .getAllByRole("cell")
        .map((cell) => cell.textContent?.trim()),
    ).toEqual(["100", "105", "99", "104"]);
  });

  it("never shortens a price, and writes all with the decimals of the data", async () => {
    render(CandlestickChart, {
      data: [{ day: "Mon", open: 2400, high: 2412.5, low: 2395, close: 2410 }],
    });

    slider().focus();
    await user.keyboard("{ArrowRight}");
    expect(tooltip()).toHaveTextContent(/Open\s*2,400\.0/);
    expect(tooltip()).toHaveTextContent(/High\s*2,412\.5/);
  });
});
