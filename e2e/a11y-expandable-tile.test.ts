import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";
import { animationsFinished } from "./helpers/timers";

test.describe("ExpandableTile a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/expandable-tile.html");
    await expect(page.getByTestId("expandable-tile")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });

    await page.getByTestId("expandable-tile").click();
    await expect(page.getByTestId("expandable-tile")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    // The content below the fold fades in. Scan once it is opaque: mid-fade,
    // axe reads the faint text and reports a contrast failure.
    await animationsFinished(page);

    await parity(page).toHold("axe", { include: "#app" });
  });
});
