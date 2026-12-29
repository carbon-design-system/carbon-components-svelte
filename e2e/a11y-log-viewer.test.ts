import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";
import { layoutSettled } from "./helpers/timers";

test.describe("LogViewer a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/log-viewer.html");
    const log = page.getByTestId("log").getByRole("log");
    await expect(log).toBeVisible();
    await layoutSettled(log);
    await log.evaluate((el) => el.scrollBy(0, -300));
    await expect(page.getByTestId("at-end")).toHaveText("false");
    await page.getByRole("button", { name: "Append" }).click();
    await expect(page.getByRole("button", { name: "5 new" })).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });
});
