import AxeBuilder from "statius/axe";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Modal a11y", () => {
  test("has no detectable accessibility violations when open", async ({
    page,
  }) => {
    await page.goto("/modal.html");
    await page.getByTestId("open-modal").click();
    await expect(page.getByTestId("modal-body")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("has no violations in each loading status", async ({ page }) => {
    await page.goto("/modal-v11.html");
    await page.getByTestId("open-modal").click();
    await expect(page.getByTestId("modal")).toHaveClass(/is-visible/);
    const primary = page.locator('[data-testid="modal"] .bx--btn--primary');

    for (const status of ["active", "finished", "error"]) {
      await page.getByTestId(`status-${status}`).click();
      await expect(primary.locator(".bx--inline-loading")).toBeVisible();

      const results = await new AxeBuilder({ page }).include("#app").analyze();

      expect.soft(results.violations, status).toEqual([]);
    }
  });

  test("has no violations with the close button tooltip open", async ({
    page,
  }) => {
    await page.goto("/modal-v11.html");
    await page.getByTestId("open-modal").click();
    await page.getByRole("button", { name: "Close the modal" }).focus();
    await expect(page.locator(".bx--tooltip-portal__content")).toBeVisible();

    // The tooltip is portalled to <body>, outside #app.
    await parity(page).toHold("axe", {
      include: ["#app", "[data-floating-portal]"],
    });
  });
});
