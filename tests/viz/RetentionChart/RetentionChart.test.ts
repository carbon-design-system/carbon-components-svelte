import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import RetentionChart from "./RetentionChart.test.svelte";

const plot = () => screen.getByRole("slider", { name: "Ordered again" });
const tooltip = () => document.querySelector(".bx--viz-chart-tooltip");

describe("RetentionChart", () => {
  it("runs from none to all, whatever the data", () => {
    render(RetentionChart, { from: 1 });

    const labels = [
      ...document.querySelectorAll(".bx--viz-axis--left .bx--viz-axis__label"),
    ].map((node) => node.textContent?.trim());
    expect(labels).toContain("0%");
    expect(labels).toContain("100%");
  });

  it("says the baseline as a share", () => {
    render(RetentionChart, { baseline: 0.5 });

    expect(plot()).toHaveAccessibleDescription(/Goal: 50%\.$/);
  });

  it("shows a tooltip unless told not to", async () => {
    const { rerender } = render(RetentionChart);
    plot().focus();
    await user.keyboard("{ArrowRight}");
    expect(tooltip()).toHaveTextContent("100%");

    await rerender({ tooltip: false });
    expect(tooltip()).toBeNull();
  });
});
