import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz spans", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-spans.html");
    await expect(page.getByTestId("run")).toBeAttached();
  });

  testAxeInThemes();

  for (const dir of ["ltr", "rtl"]) {
    test(`a length never covers a name in ${dir}`, async ({ page }) => {
      const gaps = await page.getByTestId("trace").evaluate((node, dir) => {
        document.documentElement.dir = dir;
        return [...node.querySelectorAll(".bx--viz-spans__row")].map((row) => {
          const box = (selector: string) =>
            (row.querySelector(selector) as Element).getBoundingClientRect();
          const name = box(".bx--viz-spans__name");
          const length = box(".bx--viz-spans__duration");
          return dir === "rtl"
            ? name.left - length.right
            : length.left - name.right;
        });
      }, dir);
      expect(gaps).toHaveLength(8);
      expect(Math.min(...gaps)).toBeGreaterThan(0);
    });
  }

  test("every bar has an edge in forced colors", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const edges = await page
      .locator(".bx--viz-spans__bar")
      .evaluateAll((bars) =>
        bars.map((bar) => {
          const { outlineColor, outlineStyle } = getComputedStyle(bar);
          const row = bar.closest("tr") as Element;
          return (
            outlineStyle === "solid" &&
            outlineColor === getComputedStyle(row).color
          );
        }),
      );
    expect(edges.length).toBeGreaterThan(8);
    expect(edges).not.toContain(false);
  });

  test("names of the same depth line up", async ({ page }) => {
    const lefts = await page
      .getByTestId("trace")
      .evaluate((node) =>
        [...node.querySelectorAll<HTMLElement>(".bx--viz-spans__row")]
          .filter((row) => row.style.getPropertyValue("--bx-viz-depth") === "1")
          .map((row) =>
            Math.round(
              (
                row.querySelector(".bx--viz-spans__text") as Element
              ).getBoundingClientRect().left,
            ),
          ),
      );
    expect(lefts).toHaveLength(3);
    expect(new Set(lefts).size).toBe(1);
  });

  test("the arrow keys go from row to row", async ({ page }) => {
    const run = page.getByTestId("run");
    await run.getByRole("button", { name: "Run the tests" }).focus();
    await page.keyboard.press("ArrowUp");
    await expect(
      run.getByRole("button", { name: "Search the code" }),
    ).toBeFocused();
  });
});
