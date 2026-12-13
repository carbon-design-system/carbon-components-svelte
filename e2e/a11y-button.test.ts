import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Button a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/button.html");
    await expect(page.getByRole("button", { name: "Primary" })).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
