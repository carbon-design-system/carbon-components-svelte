import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import StockChart from "./StockChart.test.svelte";

const lines = () => document.querySelectorAll(".bx--viz-line__path");
const periods = (figure: HTMLElement) =>
  Array.from(
    figure.querySelectorAll(".bx--viz-axis--bottom .bx--viz-axis__label"),
    (label) => label.textContent?.trim(),
  );

describe("StockChart", () => {
  it("hides a band together with its average, and never the prices", async () => {
    render(StockChart, {
      options: {
        overlays: [
          { type: "sma", period: 5 },
          { type: "bollinger", period: 5, label: "Band" },
        ],
      },
    });
    expect(
      screen
        .getAllByRole("button", { pressed: true })
        .map((b) => b.textContent?.trim()),
    ).toEqual(["SMA 5", "Band"]);
    expect(lines()).toHaveLength(4);

    await user.click(screen.getByRole("button", { name: "Band" }));
    expect(lines()).toHaveLength(1);
    expect(document.querySelectorAll(".bx--viz-candle")).toHaveLength(40);

    await user.click(screen.getByRole("button", { name: "Band" }));
    expect(lines()).toHaveLength(4);
  });

  it("draws a pane for each indicator, and only the last names the periods", () => {
    render(StockChart, {
      options: { indicators: [{ type: "rsi" }, { type: "macd" }] },
    });

    const figures = screen.getAllByRole("figure");
    expect(
      screen.getAllByRole("slider").map((s) => s.getAttribute("aria-label")),
    ).toEqual(["Price", "RSI 14", "MACD 12, 26, 9"]);
    expect(
      screen
        .getAllByRole("button", { pressed: true })
        .map((button) => button.textContent?.trim()),
    ).toEqual(["MACD", "Signal"]);
    expect(figures.map((figure) => periods(figure).length > 0)).toEqual([
      false,
      false,
      true,
    ]);
  });

  it("gives the lines of an indicator the colors it names", () => {
    render(StockChart, {
      options: {
        indicators: [
          { type: "rsi", color: "rebeccapurple" },
          { type: "macd", color: "teal", signalColor: "gray" },
        ],
      },
    });

    expect(
      Array.from(document.querySelectorAll<SVGElement>(".bx--viz-line__path"))
        .slice(-3)
        .map((line) => line.style.getPropertyValue("--bx-viz-color")),
    ).toEqual([expect.stringContaining("rebeccapurple"), "teal", "gray"]);
  });

  it("zooms all panes together", async () => {
    render(StockChart, {
      zoom: [10, 20],
      options: { indicators: [{ type: "rsi", period: 5 }] },
    });

    expect(periods(screen.getAllByRole("figure")[1])[0]).toBe("D11");

    await user.click(screen.getByRole("button", { name: "Reset zoom" }));
    expect(periods(screen.getAllByRole("figure")[1])[0]).toBe("D1");
  });

  it("selects a period from any pane, with its row", async () => {
    const onselect = vi.fn();
    render(StockChart, {
      onselect,
      options: { indicators: [{ type: "rsi", period: 5 }] },
    });

    screen.getByRole("slider", { name: "Price" }).focus();
    await user.keyboard("{End}{Enter}");
    screen.getByRole("slider", { name: "RSI 5" }).focus();
    await user.keyboard("{End}{ArrowLeft}{Enter}");
    expect(onselect.mock.calls).toEqual(
      ["D40", "D39"].map((day) => [
        {
          period: day,
          datum: expect.objectContaining({ day }),
          originalEvent: expect.any(KeyboardEvent),
        },
      ]),
    );
  });

  it("keeps the volume under the prices, and reads it with them", async () => {
    render(StockChart, { options: { volume: "volume" } });

    screen.getByRole("slider", { name: "Price" }).focus();
    await user.keyboard("{End}");
    const tooltip = document.querySelector(".bx--viz-chart-tooltip");
    expect(tooltip).toHaveTextContent(/Close\s*107/);
    expect(tooltip).toHaveTextContent(/Volume\s*1\.4K/);

    const top = Math.min(
      ...Array.from(
        document.querySelectorAll(".bx--viz-stock__volume .bx--viz-bars__bar"),
        (bar) => Number(bar.getAttribute("y")),
      ),
    );
    const bottom = Math.max(
      ...Array.from(
        document.querySelectorAll(".bx--viz-candle__wick"),
        (wick) =>
          Number(/^M[^,]+,([\d.]+)/.exec(wick.getAttribute("d") ?? "")?.[1]),
      ),
    );
    expect(top).toBeGreaterThan(bottom);
  });

  it("names the price chart from aria-label when there is no title", () => {
    render(StockChart, {
      options: { title: "", "aria-label": "Aluminum, USD a tonne" },
    });

    expect(
      screen.getByRole("group", { name: "Aluminum, USD a tonne" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("slider", { name: "Aluminum, USD a tonne" }),
    ).toBeInTheDocument();
  });

  it("names the price chart from aria-labelledby when there is no title", () => {
    const heading = document.createElement("h2");
    heading.id = "price-heading";
    heading.textContent = "Aluminum, USD a tonne";
    document.body.append(heading);

    render(StockChart, {
      options: { title: "", "aria-labelledby": "price-heading" },
    });

    expect(
      screen.getByRole("slider", { name: "Aluminum, USD a tonne" }),
    ).toBeInTheDocument();
    heading.remove();
  });

  it("shows no pane without data, nor in the error state", async () => {
    const indicators = [{ type: "rsi" as const }];
    const { rerender } = render(StockChart, {
      options: { indicators, error: true },
    });
    expect(screen.getAllByRole("figure")).toHaveLength(1);

    await rerender({ options: { indicators, error: false, data: [] } });
    expect(screen.getAllByRole("figure")).toHaveLength(1);
    expect(screen.getByText("No data")).toBeInTheDocument();
  });
});
