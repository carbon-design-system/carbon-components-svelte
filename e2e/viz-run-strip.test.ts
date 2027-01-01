import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz run strip", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/viz-run-strip.html");
    await expect(page.getByTestId("sizes")).toBeVisible();
  });

  testAxeInThemes();

  test("the line of now is as high as its row, whatever makes it high", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    const rows = await page.evaluate(() =>
      [...document.querySelectorAll(".bx--viz-run-strip__now")].flatMap(
        (line) => {
          const cell = line.closest("td");
          if (!cell) return [];
          const box = cell.getBoundingClientRect();
          const { left } = line.getBoundingClientRect();
          const isLineAt = (y: number) =>
            document
              .elementsFromPoint(left + 0.5, y)
              .some((element) => element === line);
          cell.scrollIntoView({ block: "center" });
          const { top, bottom } = cell.getBoundingClientRect();
          return [
            {
              height: Math.round(box.height),
              reaches: isLineAt(top + 2) && isLineAt(bottom - 2),
              leaves: isLineAt(top - 2) || isLineAt(bottom + 2),
            },
          ];
        },
      ),
    );
    expect(new Set(rows.map(({ height }) => height)).size).toBeGreaterThan(1);
    expect(rows.every(({ reaches }) => reaches)).toBe(true);
    expect(rows.some(({ leaves }) => leaves)).toBe(false);
  });

  test("a run that just began shows before the line of now", async ({
    page,
  }) => {
    const strip = page.getByRole("img", { name: /^Just begun/ }).first();
    const { run, line } = await strip.evaluate((node) => {
      const box = (part: string) =>
        node
          .querySelector(`.bx--viz-run-strip__${part}`)
          ?.getBoundingClientRect() as DOMRect;
      const { right, width } = box("run");
      return { run: { right, width }, line: box("now").left };
    });
    expect(run.width).toBeCloseTo(2, 1);
    expect(run.right).toBeCloseTo(line, 1);
  });
});
