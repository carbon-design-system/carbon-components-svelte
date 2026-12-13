import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Tag a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/tag.html");
    await expect(page.getByTestId("tag-filter")).toBeVisible();
    await expect(page.getByTestId("tag-static")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
