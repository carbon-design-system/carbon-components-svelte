import AxeBuilder from "statius/axe";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Tabs a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/tabs.html");
    await expect(page.getByTestId("tab-content-1")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("tab", { name: "Tab 2" }).click();
    await expect(page.getByTestId("tab-content-2")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });

  test("adds no unnamed landmark for each tab list", async ({ page }) => {
    await page.goto("/tabs-landmarks.html");
    await expect(page.getByRole("tab", { name: "Eight" })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .include("#app")
      .withRules(["landmark-unique"])
      .analyze();
    await parity(results).toHaveNoAxeViolations();
    await expect(page.getByRole("navigation")).toHaveCount(0);
  });
});
