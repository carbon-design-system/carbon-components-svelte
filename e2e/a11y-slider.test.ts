import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Slider a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/slider.html");
    await expect(page.getByTestId("slider")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("slider", { name: "Slider" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("value-display")).toHaveText("51");

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
