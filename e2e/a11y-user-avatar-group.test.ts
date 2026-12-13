import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("UserAvatarGroup a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/user-avatar-group.html");
    await expect(page.getByTestId("overlap")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
