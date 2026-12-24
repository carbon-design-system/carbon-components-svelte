import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const toast = (page: Page) => page.locator(".bx--toast-notification");
const openDialog = async (page: Page) => {
  const opener = page.getByRole("button", { name: "Delete worker" });
  await opener.focus();
  await opener.press("Enter");
  await expect(opener).not.toBeFocused();
  return opener;
};
const announced = (page: Page) =>
  page
    .locator("[data-announcer]")
    .evaluateAll((regions) => regions.map((el) => el.textContent).join(""));

test.describe("NotificationQueue and an open dialog", () => {
  for (const kind of [
    "modal",
    "composed",
    "dialog",
    "tearsheet",
    "panel-overlay",
  ])
    test(`toasts wait behind a modal dialog (${kind})`, async ({ page }) => {
      await page.goto(`/notification-queue-dialog.html?kind=${kind}`);
      const opener = await openDialog(page);
      await page.keyboard.press("F7");
      await expect(toast(page)).toHaveCount(1);
      await expect(toast(page)).toBeHidden();
      await page.keyboard.press("F6");
      const action = page.getByRole("button", { name: "Open backup" });
      await expect(action).not.toBeFocused();
      expect(await announced(page)).toBe("");

      await page.keyboard.press("Escape");
      await expect(toast(page)).toBeVisible();
      await expect(opener).toBeFocused();
      await expect
        .poll(() =>
          page
            .locator("body > [data-announcer]")
            .evaluateAll((regions) => regions.map((el) => el.textContent)),
        )
        .toEqual(["Error Backup failed"]);
      await page.keyboard.press("F6");
      await expect(action).toBeFocused();
    });

  test("the time of a toast stops while a dialog is open", async ({ page }) => {
    await page.goto("/notification-queue-dialog.html?kind=modal");
    await page.keyboard.press("F9");
    await expect(toast(page)).toBeVisible();
    await openDialog(page);
    await expect(toast(page)).toBeHidden();
    await page.waitForTimeout(1200);
    await expect(toast(page)).toHaveCount(1);

    await page.keyboard.press("Escape");
    await expect(toast(page)).toBeVisible();
    await expect(toast(page)).toHaveCount(0);
  });

  test("only a queue inside the dialog shows its toasts", async ({ page }) => {
    await page.goto("/notification-queue-dialog.html?kind=inside");
    await openDialog(page);
    await page.keyboard.press("F7");
    await page.keyboard.press("F9");
    await expect(toast(page).filter({ hasText: "Backup" })).toBeVisible();
    await expect(toast(page).filter({ hasText: "Copied" })).toBeHidden();
    await page.keyboard.press("F6");
    await expect(
      page.getByRole("button", { name: "Open backup" }),
    ).toBeFocused();
  });

  test("a toast stands beside a panel without an overlay", async ({ page }) => {
    await page.goto("/notification-queue-dialog.html?kind=panel");
    await openDialog(page);
    await page.keyboard.press("F7");
    const left = (selector: string) =>
      page.locator(selector).evaluate((el) => el.getBoundingClientRect().left);
    const right = () =>
      toast(page).evaluate((el) => el.getBoundingClientRect().right);
    await expect
      .poll(async () => (await left(".bx--side-panel")) - (await right()))
      .toBe(16);

    await page.getByRole("button", { name: "Close", exact: true }).click();
    await expect(page.locator(".bx--side-panel")).toHaveCount(0);
    await expect
      .poll(async () =>
        page.evaluate((edge) => innerWidth - edge, await right()),
      )
      .toBe(16);
  });

  test("right to left, a toast at the end stands beside the panel there", async ({
    page,
  }) => {
    await page.goto("/notification-queue-dialog.html?kind=panel&logical");
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    await openDialog(page);
    await page.keyboard.press("F7");
    const box = (locator: ReturnType<typeof toast>) =>
      locator.evaluate((el) => {
        const { left, right } = el.getBoundingClientRect();
        return { left, right };
      });
    await expect
      .poll(async () => {
        const panel = await box(page.locator(".bx--side-panel"));
        const { left } = await box(toast(page));
        return { panel: panel.left, gap: left - panel.right };
      })
      .toEqual({ panel: 0, gap: 16 });
  });
});
