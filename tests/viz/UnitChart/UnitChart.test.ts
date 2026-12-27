import { render, screen } from "@testing-library/svelte";
import UnitChart from "carbon-components-svelte/viz/UnitChart/UnitChart.svelte";

describe("UnitChart", () => {
  it("names the picture with the numbers", async () => {
    const { rerender } = render(UnitChart, {
      value: 1216,
      usual: 1180,
      label: "Addresses repaired",
      locale: "en",
    });
    const chart = screen.getByRole("img");
    expect(chart).toHaveAccessibleName(
      "Addresses repaired: 1,216, usually 1,180",
    );

    await rerender({
      value: 297,
      usual: undefined,
      hollow: 241,
      label: "Cartes",
      translations: { hollow: "pas encore" },
    });
    expect(chart).toHaveAccessibleName("Cartes: 297, 241 pas encore");

    await rerender({ hollow: true });
    expect(chart).toHaveAccessibleName("Cartes: 297, 297 pas encore");
  });

  it("is decorative without a label", () => {
    render(UnitChart, { value: 3, usual: 4, "data-testid": "chart" });

    expect(screen.getByTestId("chart")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
