import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import ParetoChart from "./ParetoChart.test.svelte";

const labels = (side: string) =>
  Array.from(
    document.querySelectorAll(`.bx--viz-axis--${side} .bx--viz-axis__label`),
    (label) => label.textContent?.trim(),
  );
const blue = () =>
  Array.from(
    document.querySelectorAll<SVGRectElement>(".bx--viz-bars__bar"),
    (bar) =>
      bar.style.getPropertyValue("--bx-viz-color") ===
      "var(--cds-viz-interactive)",
  );

describe("ParetoChart", () => {
  it("sorts the bars largest first, with the running share up to 100% on the right", () => {
    render(ParetoChart);

    expect(labels("bottom")).toEqual(["Crash", "Login", "Timeout", "Typo"]);
    expect(labels("right").at(-1)).toBe("100%");
    expect(document.querySelectorAll(".bx--viz-line__point")).toHaveLength(4);
  });

  it("colors the few bars that make up the threshold, or those named", async () => {
    const { rerender } = render(ParetoChart);

    expect(blue()).toEqual([true, true, false, false]);
    expect(
      document.querySelector(".bx--viz-threshold__label"),
    ).toHaveTextContent("80%");

    await rerender({ options: { threshold: 0.9, locale: "de-DE" } });
    expect(blue()).toEqual([true, true, true, false]);
    expect(
      document.querySelector(".bx--viz-threshold__label")?.textContent,
    ).toContain("90\u00a0%");

    await rerender({ options: { highlight: ["Typo"] } });
    expect(blue()).toEqual([false, false, false, true]);
  });

  it("says nothing about the threshold without data", () => {
    const { container } = render(ParetoChart, { options: { data: [] } });

    expect(container).not.toHaveTextContent("80%");
  });

  it("selects the row that was passed in", async () => {
    const onselect = vi.fn();
    render(ParetoChart, { onselect });

    screen.getByRole("slider", { name: "Tickets by cause" }).focus();
    await user.keyboard("{Home}{Enter}");
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({ datum: { cause: "Crash", tickets: 50 } }),
    );
  });
});
