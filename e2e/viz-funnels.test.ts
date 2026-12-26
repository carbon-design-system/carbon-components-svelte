import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("viz funnels", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-funnels.html");
    await expect(page.getByTestId("compare")).toBeAttached();
  });

  for (const theme of ["white", "g100"]) {
    test(`have no accessibility violations in ${theme}`, async ({ page }) => {
      await page.evaluate(
        (theme) => document.documentElement.setAttribute("theme", theme),
        theme,
      );

      await parity(page).toHold("axe", { include: "#app" });
    });
  }

  for (const dir of ["ltr", "rtl"]) {
    test(`bars start at the inline start of their track in ${dir}`, async ({
      page,
    }) => {
      const gaps = await page.getByTestId("drop").evaluate((node, dir) => {
        document.documentElement.dir = dir;
        const side = dir === "rtl" ? "right" : "left";
        return [
          ...node.querySelectorAll(
            ".bx--viz-funnel-bars__bar, .bx--viz-funnel-bars__drop",
          ),
        ].map((bar) =>
          Math.abs(
            bar.getBoundingClientRect()[side] -
              (bar.parentElement as Element).getBoundingClientRect()[side],
          ),
        );
      }, dir);
      expect(gaps).toHaveLength(7);
      expect(Math.max(...gaps)).toBeLessThan(0.5);
    });
  }

  test("each funnel's header is above its own bars", async ({ page }) => {
    const offsets = await page.getByTestId("compare").evaluate((node) => {
      const lefts = (selector: string) =>
        [...(node.querySelector(selector)?.children ?? [])].map(
          (cell) => cell.getBoundingClientRect().left,
        );
      const cells = lefts("tbody tr");
      return lefts("thead tr").map((left, i) => Math.abs(left - cells[i]));
    });
    expect(offsets).toHaveLength(3);
    expect(Math.max(...offsets)).toBeLessThan(0.5);
  });

  test("the arrow keys follow the rows of the comparison", async ({ page }) => {
    const compare = page.getByTestId("compare");
    await compare
      .getByRole("button", { name: "Paid search, Visitors: 8K" })
      .focus();
    await page.keyboard.press("ArrowDown");
    await expect(
      compare.getByRole("button", { name: "Paid search, Signup: 3K" }),
    ).toBeFocused();
  });

  test("the stages stay apart in forced colors", async ({ page }) => {
    // Dark, where the theme's own background would not divide them.
    await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
    const { line, canvas } = await page
      .locator(".bx--viz-funnel-bars--tapered tbody tr + tr td > div")
      .first()
      .evaluate((track) => ({
        line: getComputedStyle(track).borderTopColor,
        canvas: getComputedStyle(document.body).backgroundColor,
      }));
    expect(line).toBe(canvas);
  });
});
