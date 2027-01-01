import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

test.describe("viz charts of what needs help now", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1200 });
    await page.goto("/viz-now.html");
    await expect(page.getByTestId("sites")).toBeVisible();
  });

  testAxeInThemes();

  test("the table of a low chart scrolls in its box, and gives its place back", async ({
    page,
  }) => {
    const chart = page.getByTestId("events");
    const heightOf = () => chart.evaluate((node) => node.clientHeight);
    const before = await heightOf();
    await chart.getByRole("button", { name: "Show as table" }).click();
    const box = chart.locator(".bx--viz-chart__table");
    await expect(box).toBeVisible();
    expect(
      await box.evaluate((node) => [
        node.clientHeight,
        node.scrollHeight > node.clientHeight,
      ]),
    ).toEqual([240, true]);
    // The last header has a rule of its own in Carbon.
    expect(
      await box.evaluate((node) => {
        node.scrollTop = 100;
        const { top } = node.getBoundingClientRect();
        return [...node.querySelectorAll("thead th")].map((head) =>
          Math.round(head.getBoundingClientRect().top - top),
        );
      }),
    ).toEqual([0, 0, 0]);
    await chart.getByRole("button", { name: "Show fullscreen" }).click();
    await expect
      .poll(() => box.evaluate((node) => node.scrollHeight - node.clientHeight))
      .toBe(0);
    await chart.getByRole("button", { name: "Exit fullscreen" }).click();
    await chart.getByRole("button", { name: "Show as chart" }).click();
    await expect.poll(heightOf).toBe(before);
  });

  for (const width of [1360, 390])
    test(`marks don't touch each other at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1200 });
      const touching = () =>
        page.evaluate(() =>
          [...document.querySelectorAll(".bx--viz-timeline tbody tr")].flatMap(
            (row) => {
              const boxes = [
                ...row.querySelectorAll(
                  ".bx--viz-timeline__symbol, .bx--viz-timeline__count",
                ),
              ].map((node) => node.getBoundingClientRect());
              return boxes
                .slice(1)
                .flatMap((box, i) =>
                  box.left < boxes[i].right
                    ? [`${box.left} is left of ${boxes[i].right}`]
                    : [],
                );
            },
          ),
        );
      const wide = () =>
        page.evaluate(() =>
          [...document.querySelectorAll(".bx--viz-timeline__count")].filter(
            (count) => count.scrollWidth > count.clientWidth,
          ),
        );
      await expect.poll(touching).toEqual([]);
      await expect.poll(wide).toEqual([]);
    });

  test("the first mark of a chart starts after the names", async ({ page }) => {
    const chart = page.getByTestId("large");
    const track = await chart
      .locator(".bx--viz-timeline__track")
      .first()
      .boundingBox();
    const mark = await chart
      .locator(".bx--viz-timeline__symbol")
      .first()
      .boundingBox();
    expect(mark?.x).toBeGreaterThanOrEqual((track?.x ?? Number.NaN) - 0.5);
  });

  test("a mark at the start of the axis doesn't cover the names", async ({
    page,
  }) => {
    const chart = page.getByTestId("start");
    const name = chart.locator(".bx--viz-timeline__name bdi").first();
    const mark = chart.locator(".bx--viz-timeline__symbol").first();
    const apart = async () => {
      const [a, b] = [await name.boundingBox(), await mark.boundingBox()];
      return a && b ? b.x - a.x - a.width : 0;
    };
    await expect.poll(apart).toBeGreaterThanOrEqual(4);
  });

  test("the names of the groups are above the cells on a phone", async ({
    page,
  }) => {
    const chart = page.getByTestId("sites");
    const [name, cell] = [
      chart.locator(".bx--viz-status-grid__name").first(),
      chart.locator(".bx--viz-status-grid__cell").first(),
    ];
    const isAbove = async () => {
      const [a, b] = [await name.boundingBox(), await cell.boundingBox()];
      return a !== null && b !== null && a.y + a.height <= b.y;
    };
    expect(await isAbove()).toBe(false);
    await page.setViewportSize({ width: 390, height: 1200 });
    await expect.poll(isAbove).toBe(true);
  });
});
