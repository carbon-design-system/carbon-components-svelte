import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ToastNotification a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/toast-notification.html");
    await expect(page.getByTestId("toast-notification")).toBeVisible();
    // axe checks that the status icon, a role="img", has a name.
    await expect(
      page
        .getByTestId("toast-notification")
        .getByRole("img", { name: "Success" }),
    ).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
