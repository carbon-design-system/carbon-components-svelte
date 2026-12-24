import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("NotificationQueue with moreText", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/notification-queue-more.html");
    await expect(page.getByText("2 more in Notifications")).toBeVisible();
    await parity(page).toHold("axe", { include: "body" });
  });

  test("leaves the buttons at the top of the page free", async ({ page }) => {
    await page.goto("/notification-queue-more.html");
    const toast = page
      .locator(".bx--toast-notification")
      .filter({ hasText: "accounts-db" });
    await expect(toast).toBeVisible();
    expect((await toast.boundingBox())?.width).toBe(352);

    await page.getByRole("button", { name: "Back up now" }).click();
    await page.getByRole("button", { name: "2 more in Notifications" }).click();
    await expect(page.getByText("Opened")).toBeVisible();
  });

  test("moves to the left side in right-to-left", async ({ page }) => {
    await page.goto("/notification-queue-more.html");
    const region = page.getByRole("region", { name: "Notifications" });
    await expect(region).toBeVisible();
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });

    expect((await region.boundingBox())?.x).toBe(16);
  });
});
