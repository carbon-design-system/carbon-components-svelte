import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("NotificationQueue with tasks", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/notification-queue-tasks.html");
    await page.getByRole("button", { name: "Import" }).click();
    await page.getByRole("button", { name: "Delete Support" }).click();
    await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
    await parity(page).toHold("axe", { include: "body" });
  });

  test("keeps Undo in the panel after the toast is closed", async ({
    page,
  }) => {
    await page.goto("/notification-queue-tasks.html");
    await page.getByRole("button", { name: "Delete Support" }).click();
    await page.getByRole("button", { name: "Close notification" }).click();
    await page.getByRole("button", { name: /^Notifications/ }).click();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(
      page.getByRole("button", { name: "Delete Support" }),
    ).toBeVisible();
    await expect(page.getByText("Nothing new")).toBeVisible();
  });
});
