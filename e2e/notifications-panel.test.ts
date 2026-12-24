import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const PANEL = ".bx--header-panel";

const bell = (page: Page) =>
  page.getByRole("button", { name: /^Notifications, \d/ });
const message = (page: Page, name: string | RegExp) =>
  page.locator(".bx--notifications-panel__main", { hasText: name });
const options = (page: Page, title: string) =>
  page.getByRole("button", { name: `Options: ${title}` });

test.describe("NotificationsPanel", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/notifications-panel.html?open");
    await expect(page.locator(PANEL)).toBeVisible();
    await parity(page).toHold("axe", { include: "body" });
  });

  test("works from the keyboard: open, move, remove, undo, close", async ({
    page,
  }) => {
    await page.goto("/notifications-panel.html");
    await bell(page).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(PANEL)).toBeVisible();

    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(message(page, "Backup of accounts-db failed")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(message(page, "Certificate for")).toBeFocused();
    await page.keyboard.press("Delete");
    await expect(message(page, "Certificate for")).toHaveCount(0);
    await expect(message(page, "Importing customers.csv")).toBeFocused();

    await page.getByRole("button", { name: "Undo" }).focus();
    await page.keyboard.press("Enter");
    await expect(message(page, "Certificate for")).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(page.locator(PANEL)).toHaveCount(0);
    await expect(bell(page)).toBeFocused();
  });

  test("the menu of a message leaves the panel open", async ({ page }) => {
    await page.goto("/notifications-panel.html?open");
    // Near the end of the list the menu is cut off, so it is in a portal.
    const last = "Maintenance in Madrid on January 9";
    await options(page, last).click();
    await page.getByRole("menuitem", { name: "Mark as unread" }).click();
    await expect(page.locator(PANEL)).toBeVisible();
    await expect(options(page, last)).toBeFocused();

    await options(page, last).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(page.locator(PANEL)).toBeVisible();

    await options(page, last).click();
    await page.getByRole("menuitem", { name: "Remove" }).click();
    await expect(message(page, last)).toHaveCount(0);
    await expect(page.locator(PANEL)).toBeVisible();
    await expect(message(page, "4 snapshots created")).toBeFocused();
  });

  test("hangs below its button and is as tall as its content", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.goto("/notifications-panel.html?open&few");
    const panel = await page.locator(PANEL).boundingBox();
    const button = await bell(page).boundingBox();
    if (!panel || !button) throw new Error("no boxes");
    expect(panel.x + panel.width).toBeCloseTo(button.x + button.width, 0);
    expect(panel.height).toBeLessThan(400);

    await page.setViewportSize({ width: 390, height: 700 });
    await expect
      .poll(async () => (await page.locator(PANEL).boundingBox())?.width)
      .toBe(390);
  });
});
