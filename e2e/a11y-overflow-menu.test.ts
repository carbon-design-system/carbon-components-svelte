import AxeBuilder from "statius/axe";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("OverflowMenu a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/overflow-menu.html");
    await expect(page.getByTestId("overflow-menu")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("button", { name: "Actions" }).hover();
    await expect(page.locator(".bx--tooltip-portal")).toBeVisible();

    const tooltipResults = await new AxeBuilder({ page })
      .include("#app")
      .include("[data-floating-portal]")
      .analyze();
    await parity(tooltipResults).toHaveNoAxeViolations();

    await page.getByRole("button", { name: "Actions" }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await expect(
      page.getByRole("menuitem", { name: "Action 1" }),
    ).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
