import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("TooltipDefinition a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/tooltip-definition.html");
    await expect(page.getByTestId("tooltip-definition")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("button", { name: "Definition trigger" }).focus();
    await expect(page.getByText("Definition tooltip text")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
