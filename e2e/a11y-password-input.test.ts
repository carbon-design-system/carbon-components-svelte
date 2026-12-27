import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";
import { animationsFinished } from "./helpers/timers";

test.describe("PasswordInput a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/password-input.html");
    await expect(page.getByTestId("password-input")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });

    await page.getByRole("button", { name: "Show password" }).click();
    await expect(page.getByTestId("password-input")).toHaveAttribute(
      "type",
      "text",
    );
    // The click leaves the toggle hovered and focused, so its "Hide password"
    // tooltip fades in. Scan once it is opaque: mid-fade, axe reads the text
    // against a half-transparent background and reports a contrast failure.
    await animationsFinished(page);

    await parity(page).toHold("axe", { include: "#app" });
  });
});
