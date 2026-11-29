import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./helpers/host";

test.describe("Popconfirm", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/popconfirm.html");
  });

  test("one Escape closes it even with the trigger's tooltip open", async ({
    page,
  }) => {
    const trigger = page.getByTestId("basic-trigger");
    await trigger.hover();
    await expect(trigger).toHaveClass(/bx--tooltip--visible/);
    await trigger.click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("alertdialog")).toBeHidden();
    await expect(trigger).not.toHaveClass(/bx--tooltip--visible/);
  });

  test("Tab and Shift+Tab cycle inside the popconfirm", async ({ page }) => {
    await page.getByTestId("basic-trigger").click();
    const dialog = page.getByRole("alertdialog");
    const cancel = dialog.getByRole("button", { name: "Cancel" });
    const confirm = dialog.getByRole("button", { name: "Delete" });
    await expect(cancel).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(confirm).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(cancel).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(confirm).toBeFocused();
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    const closed = await new AxeBuilder({ page }).include("#app").analyze();
    expect(closed.violations).toEqual([]);

    await page.getByTestId("async-fail-trigger").click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(page.getByRole("alert")).toBeVisible();
    // The Delete button's colors are still fading from the press; axe would
    // read a color between two states.
    await page.mouse.move(0, 0);
    await page
      .locator("#app")
      .evaluate((app) =>
        Promise.all(
          app.getAnimations({ subtree: true }).map((a) => a.finished),
        ),
      );
    const open = await new AxeBuilder({ page }).include("#app").analyze();
    expect(open.violations).toEqual([]);
  });
});
