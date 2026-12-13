import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("PasswordInput a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/password-input.html");
    await expect(page.getByTestId("password-input")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("button", { name: "Show password" }).click();
    await expect(page.getByTestId("password-input")).toHaveAttribute(
      "type",
      "text",
    );
    // The click leaves the toggle hovered and focused, so its "Hide password"
    // tooltip fades in. Scan once it is opaque: mid-fade, axe reads the text
    // against a half-transparent background and reports a contrast failure.
    await page
      .locator("#app")
      .evaluate((app) =>
        Promise.all(
          app.getAnimations({ subtree: true }).map((a) => a.finished),
        ),
      );

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
