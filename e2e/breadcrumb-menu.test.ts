import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("BreadcrumbItem menu", () => {
  test("opens at the marked item and follows a link", async ({ page }) => {
    await page.goto("/breadcrumb-menu.html");
    const trail = page.getByRole("navigation", { name: "Repository" });
    await trail.getByRole("button", { name: "Beside ledger-writer" }).focus();
    await page.keyboard.press("ArrowDown");
    const current = page.getByRole("menuitem", { name: "ledger-writer" });
    await expect(current).toBeFocused();
    await expect(current).toBeInViewport({ ratio: 1 });

    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#\/payments\/services\/notifier$/);
    await expect(page.getByRole("menu")).toBeHidden();
  });

  test("keeps only the link of an item in the overflow menu", async ({
    page,
  }) => {
    await page.goto("/breadcrumb-menu.html");
    const trail = page.getByRole("navigation", { name: "Narrow" });
    await expect(
      trail.getByRole("button", { name: "Beside services" }),
    ).toBeHidden();
    await trail
      .getByRole("button", { name: "Show hidden breadcrumb items" })
      .click();
    await expect(
      page.getByRole("menuitem", { name: "services" }),
    ).toHaveAttribute("href", "#/payments/services");
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/breadcrumb-menu.html");
    await page.getByRole("button", { name: "pool.go" }).click();
    await expect(page.getByRole("menuitem", { name: "pool.go" })).toBeFocused();
    await parity(page).toHold("axe", { include: "#app" });
    await parity(page).toHold("axe", { include: "[role='menu']" });
  });
});
