import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("NotificationQueue a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/notification-queue.html");
    await expect(page.getByTestId("notification-queue-root")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByTestId("nq-add").click();
    await expect(page.getByText("Toast A")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
