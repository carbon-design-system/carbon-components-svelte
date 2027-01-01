import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

const NOT_DIMMED = /^(?!.*--dimmed)/;

test.describe("viz spread of values", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1200 });
    await page.goto("/viz-spread.html");
    await expect(page.getByTestId("quadrants")).toBeVisible();
  });

  testAxeInThemes();

  for (const [width, dir] of [
    [1360, "ltr"],
    [390, "ltr"],
    [390, "rtl"],
  ] as const) {
    test(`the names of quadrants and points stay apart at ${width}px in ${dir}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1200 });
      await setDirection(page, dir);
      const faults = () =>
        page.getByTestId("quadrants").evaluate((chart) => {
          const room = (
            chart.querySelector("svg.bx--viz-chart__svg") as Element
          ).getBoundingClientRect();
          const read = (selector: string) =>
            [...chart.querySelectorAll(selector)].map((node) => ({
              text: node.textContent?.trim(),
              box: node.getBoundingClientRect(),
            }));
          const names = read(".bx--viz-labels__label--strong");
          const labels = read(
            ".bx--viz-labels__label:not(.bx--viz-labels__label--strong)",
          );
          if (names.length !== 4 || labels.length === 0) return ["not drawn"];
          return names.flatMap(({ text, box }, i) => {
            const isOut = box.left < room.left || box.right > room.right;
            const isCovered = [...names.slice(i + 1), ...labels].some(
              (other) =>
                box.left < other.box.right &&
                other.box.left < box.right &&
                box.top < other.box.bottom - 4 &&
                other.box.top < box.bottom - 4,
            );
            return isOut || isCovered ? [text] : [];
          });
        });
      await expect.poll(faults).toEqual([]);
    });
  }

  test("a highlighted group differs from the others in forced colors", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const colors = await page.evaluate(() => {
      const strokes = (selector: string, name: "stroke" | "fill") =>
        [...document.querySelectorAll("figure")].flatMap((figure) => {
          const marks = [...figure.querySelectorAll(selector)];
          return figure.getAttribute("aria-label")?.startsWith("Flange") &&
            marks.length > 0
            ? [new Set(marks.map((mark) => getComputedStyle(mark)[name])).size]
            : [];
        });
      return [
        ...strokes(".bx--viz-spread__shape", "stroke"),
        ...strokes(".bx--viz-swarm__dot", "fill"),
      ];
    });
    expect(colors).toEqual([2, 2, 2]);
  });

  test("the pointer reads the bin it is over on a log axis", async ({
    page,
  }) => {
    const chart = page.getByTestId("log-bins");
    await chart.scrollIntoViewIfNeeded();
    const bar = chart.locator(".bx--viz-bars__bar").nth(4);
    const box = await bar.boundingBox();
    if (!box) throw new Error("no bin");

    for (const at of [box.x + 1, box.x + box.width - 1]) {
      await page.mouse.move(at, box.y + box.height - 2);
      await expect(
        chart.locator(".bx--viz-bars__bar:not(.bx--viz-bars__bar--dimmed)"),
      ).toHaveCount(1);
      await expect(bar).toHaveClass(NOT_DIMMED);
    }
  });
});
