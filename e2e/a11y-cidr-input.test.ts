import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./helpers/host";

test.describe("CidrInput a11y", () => {
  test("has no detectable accessibility violations in each theme and direction", async ({
    page,
  }) => {
    await page.goto("/cidr-input.html");
    // The fixture renders every state on load: a range, host bits, outside,
    // overlap, a format error, warn, disabled, read-only, fluid and layers.
    // Show an error the person caused too.
    const input = page
      .getByTestId("cidr-default")
      .getByRole("textbox", { name: "Subnet" });
    await input.fill("10.0.0.5/24");
    await page.keyboard.press("Tab");
    await expect(input).toHaveAttribute("aria-invalid", "true");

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

        // Disabled text is exempt from contrast (WCAG 1.4.3), and axe can't
        // tell that a disabled field's helper text is disabled.
        const results = await new AxeBuilder({ page })
          .include("#app")
          .exclude("[data-testid=cidr-disabled] .bx--form__helper-text")
          .analyze();

        expect.soft(results.violations, `${theme} ${dir}`).toEqual([]);
      }
    }
  });
});
