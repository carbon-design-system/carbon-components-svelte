import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("AILabel a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/ai-label.html");

    // Closed labels: default, inline, in fields, a revert button, a tag and
    // a tile.
    await parity(page).toHold("axe", { include: "#app" });

    // The open explanation, with its actions bar.
    await page
      .getByTestId("default")
      .getByRole("button", { name: "AI Show information" })
      .click();
    await expect(page.getByText("View details")).toBeVisible();
    // The click leaves the label hovered, so its fill fades in. Scan once
    // it settles: mid-fade, axe reads the text against a half-blended
    // background and reports a contrast failure.
    await page
      .locator("#app")
      .evaluate((app) =>
        Promise.all(
          app.getAnimations({ subtree: true }).map((a) => a.finished),
        ),
      );
    await parity(page).toHold("axe", { include: "#app" });

    // In RTL the parts swap sides; names and roles stay the same.
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    await parity(page).toHold("axe", { include: "#app" });
  });
});
