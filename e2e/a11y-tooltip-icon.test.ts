import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("TooltipIcon a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/tooltip-icon.html");
    await expect(page.getByTestId("tooltip-icon")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("button", { name: "Icon tooltip text" }).focus();
    await expect(page.getByText("Icon tooltip text")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
