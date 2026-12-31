import type { Page } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

const measureMarks = (page: Page) =>
  page.getByTestId("marks").evaluate((node) => {
    const boxes = (selector: string) =>
      Array.from(node.querySelectorAll(selector))
        .filter((item) => getComputedStyle(item).visibility !== "hidden")
        .map((item) => item.getBoundingClientRect());
    const labels = boxes(".bx--viz-spans__mark-label");
    const lines = boxes(".bx--viz-spans__mark");
    const texts = [...labels, ...boxes(".bx--viz-spans__tick")];
    const covers = (a: DOMRect, b: DOMRect) =>
      a.left < b.right &&
      b.left < a.right &&
      a.top < b.bottom &&
      b.top < a.bottom;
    return {
      tops: lines.map(({ top }) => Math.round(top)),
      firstRow: Math.round(boxes("tbody")[0].top),
      reach: lines.map(({ bottom }, i) => bottom >= labels[i].bottom),
      covered: labels.filter((label) =>
        [...lines, ...texts].some(
          (other) => other !== label && covers(label, other),
        ),
      ).length,
    };
  });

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

  test("a mark runs from the first row to its label, which covers no other text", async ({
    page,
  }) => {
    for (const marks of ["now,due", "now,restart,due", "late,due"]) {
      for (const width of [800, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/viz-spans.html?marks=${marks}`);
        await expect
          .poll(
            async () => (await measureMarks(page)).covered,
            `${marks} at ${width}`,
          )
          .toBe(0);
        const { tops, firstRow, reach } = await measureMarks(page);
        expect(new Set(tops)).toEqual(new Set([firstRow]));
        expect(reach).not.toContain(false);
      }
    }
  });

  test("the label of a mark that moves on covers no other text", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.goto("/viz-spans.html?marks=clock,due");
    const labels = page.locator(".bx--viz-spans__mark-label");
    for (const time of ["02:57", "03:07", "03:17", "03:27", "03:37"]) {
      await page.getByRole("button", { name: "Later" }).click();
      await expect(labels.first()).toContainText(time);
      await expect
        .poll(async () => (await measureMarks(page)).covered, time)
        .toBe(0);
    }
  });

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
