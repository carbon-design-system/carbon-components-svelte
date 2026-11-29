import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./helpers/host";

test.describe("Masonry a11y", () => {
  test("has no detectable accessibility violations in each theme, and adds no role or name", async ({
    page,
  }) => {
    await page.goto("/masonry.html");
    const attributes = await page
      .getByTestId("js")
      .evaluate((el) => [...el.attributes].map((attr) => attr.name).sort());
    expect
      .soft(attributes, "attributes")
      .toEqual(["class", "data-testid", "style"]);

    await expect(page.getByTestId("js")).toHaveClass(/bx--masonry--placed/);
    for (const theme of ["white", "g100"]) {
      // biome-ignore lint/performance/noAwaitInLoops: one theme at a time
      await page.evaluate(
        (theme) => document.documentElement.setAttribute("theme", theme),
        theme,
      );
      const results = await new AxeBuilder({ page }).include("#app").analyze();
      expect.soft(results.violations, theme).toEqual([]);
    }
  });
});
