import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const HOSTS = [
  ["dialog", (page: Page) => page.goto("/floating-portal-dialog.html")],
  ["popover", (page: Page) => page.goto("/floating-portal-popover.html")],
] as const;

for (const [host, open] of HOSTS)
  test.describe(`FloatingPortal inside native ${host}`, () => {
    const portalIn = (page: Page) =>
      page.locator(`[data-testid=native-${host}] > [data-floating-portal]`);

    test.beforeEach(async ({ page }) => {
      await open(page);
      await page.getByTestId(`open-${host}`).click();
      await expect(page.getByTestId(`native-${host}`)).toBeVisible();
    });

    test("OverflowMenu portal mounts inside the host (not document.body)", async ({
      page,
    }) => {
      await page.getByRole("button", { name: "Options" }).click();

      await expect(page.getByRole("menuitem", { name: "Edit" })).toBeVisible();

      await expect(portalIn(page)).toHaveCount(1);
    });

    test("OverflowMenu portal uses position: fixed inside the host", async ({
      page,
    }) => {
      await page.getByRole("button", { name: "Options" }).click();
      await expect(page.getByRole("menuitem", { name: "Edit" })).toBeVisible();

      const style = await page
        .locator("[data-floating-portal]")
        .getAttribute("style");
      expect(style).toContain("position: fixed");
      expect(style).not.toContain("position: absolute");
    });

    test("OverflowMenu menu is anchored under its trigger inside the host", async ({
      page,
    }) => {
      const trigger = page.getByRole("button", { name: "Options" });
      await trigger.click();
      await expect(page.getByRole("menuitem", { name: "Edit" })).toBeVisible();

      const triggerBox = await trigger.boundingBox();
      const portalBox = await page
        .locator("[data-floating-portal]")
        .boundingBox();

      expect(triggerBox).not.toBeNull();
      expect(portalBox).not.toBeNull();
      if (triggerBox && portalBox) {
        // The menu should sit directly below the trigger (within a few px), not
        // offset by the dialog's top — that was the regression in #2873.
        expect(
          Math.abs(portalBox.y - (triggerBox.y + triggerBox.height)),
        ).toBeLessThan(8);
        expect(Math.abs(portalBox.x - triggerBox.x)).toBeLessThan(8);
      }
    });

    test("OverflowMenu menu is the topmost element at its center", async ({
      page,
    }) => {
      await page.getByRole("button", { name: "Options" }).click();
      const item = page.getByRole("menuitem", { name: "Edit" });
      await expect(item).toBeVisible();

      // The item must be the topmost element at its center — if it were behind
      // the backdrop, elementFromPoint would return the backdrop / dialog.
      const isOnTop = await item.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const hit = document.elementFromPoint(cx, cy);
        return hit === el || el.contains(hit);
      });
      expect(isOnTop).toBe(true);
    });

    test("Dropdown menu also auto-mounts into the host", async ({ page }) => {
      await page.getByRole("combobox", { name: "Region" }).click();

      const menu = page.getByRole("listbox", { name: "Region" });
      await expect(menu).toBeVisible();

      await expect(portalIn(page).filter({ has: menu })).toHaveCount(1);
    });
  });
