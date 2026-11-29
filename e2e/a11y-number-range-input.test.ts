import AxeBuilder from "@axe-core/playwright";
import type { Locator } from "@playwright/test";
import { expect, test } from "./helpers/host";

/** A number field is a spinbutton, and a formatted one a textbox. */
const input = (scope: Locator, side: "Minimum" | "Maximum") =>
  scope.locator(`input:not([type=hidden])[aria-label^="${side}"]`);

test.describe("NumberRangeInput a11y", () => {
  test("has no detectable accessibility violations in each theme and direction", async ({
    page,
  }) => {
    await page.goto("/number-range-input.html");
    await expect(page.getByTestId("nri-default")).toBeVisible();
    // Show an error and a crossed pair too, so those states are checked.
    const group = page.getByTestId("nri-default");
    await input(group, "Maximum").fill("5000");
    await page.keyboard.press("Tab");

    for (const theme of ["white", "g100"]) {
      for (const dir of ["ltr", "rtl"]) {
        // biome-ignore lint/performance/noAwaitInLoops: one state at a time
        await page.evaluate(
          ([theme, dir]) => {
            document.documentElement.dir = dir;
            document.documentElement.classList.toggle(
              "bx--g100",
              theme === "g100",
            );
          },
          [theme, dir],
        );
        // Axe reads colors, so let the theme's color transitions finish.
        await page.evaluate(() =>
          Promise.all(document.getAnimations().map((a) => a.finished)),
        );

        const results = await new AxeBuilder({ page })
          .include("#app")
          .analyze();

        expect.soft(results.violations, `${theme} ${dir}`).toEqual([]);
      }
    }
  });
});
