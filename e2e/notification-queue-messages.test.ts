import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("NotificationQueue with messages", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/notification-queue-messages.html");
    await expect(page.getByRole("progressbar")).toBeVisible();
    await parity(page).toHold("axe", { include: "body" });
  });
});
