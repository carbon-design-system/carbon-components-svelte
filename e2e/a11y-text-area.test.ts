import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("TextArea a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/text-area.html");
    await expect(page.getByTestId("text-area-comment")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
