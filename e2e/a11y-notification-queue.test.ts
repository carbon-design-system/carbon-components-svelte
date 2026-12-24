import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("NotificationQueue a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/notification-queue.html");
    await expect(page.getByTestId("notification-queue-root")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });

    await page.getByTestId("nq-add").click();
    await expect(page.locator(".bx--toast-notification")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });
});
