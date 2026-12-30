import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

test.describe("viz levels and parts", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1200 });
    await page.goto("/viz-levels.html");
    await expect(page.getByTestId("treemap")).toBeVisible();
  });

  testAxeInThemes();

  for (const [width, dir] of [
    [1360, "ltr"],
    [390, "ltr"],
    [390, "rtl"],
  ] as const) {
    test(`text stays in its block at ${width}px in ${dir}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1200 });
      await setDirection(page, dir);
      const faults = () =>
        page.evaluate(() =>
          [
            ...document.querySelectorAll(
              ".bx--viz-block, .bx--viz-pack__circle",
            ),
          ].flatMap((block) => {
            const area = (
              block.querySelector("rect, circle") as Element
            ).getBoundingClientRect();
            const plot = (
              block.closest("figure") as Element
            ).getBoundingClientRect();
            const texts = [...block.querySelectorAll("text")].map((text) => ({
              text: text.textContent,
              box: text.getBoundingClientRect(),
            }));
            const isOut =
              area.left < plot.left - 1 || area.right > plot.right + 1;
            return [
              ...(isOut ? ["block"] : []),
              ...texts
                .filter(
                  ({ box }) =>
                    box.left < area.left ||
                    box.right > area.right ||
                    box.bottom > area.bottom + 1,
                )
                .map(({ text }) => text),
            ];
          }),
        );
      await expect.poll(faults).toEqual([]);
    });
  }

  test("the tooltip stays in the page on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 1200 });
    const tooltip = page.locator(".bx--viz-chart-tooltip");
    for (const id of ["treemap", "icicle", "flame", "mekko", "pack"]) {
      const blocks = page
        .getByTestId(id)
        .locator(".bx--viz-block, .bx--viz-pack__circle");
      const count = Math.min(8, await blocks.count());
      for (let i = 0; i < count; i++) {
        await blocks.nth(i).hover();
        await expect(tooltip).toBeVisible();
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(over).toBe(0);
      }
    }
  });

  test("each column of a narrow Marimekko chart has its name", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 1200 });
    const heads = page.getByTestId("mekko").locator(".bx--viz-blocks__head");
    await expect(heads).toHaveCount(5);
    const boxes = await heads.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON()),
    );
    for (const [i, box] of boxes.entries()) {
      expect(box.left).toBeGreaterThan(boxes[i - 1]?.right ?? 0);
      expect(box.right).toBeLessThanOrEqual(305);
    }
  });

  test("a column of 40px keeps the shares in its blocks", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 1200 });
    const blocks = page.getByTestId("mekko").locator(".bx--viz-block");
    const empty = () =>
      blocks.evaluateAll((nodes) =>
        nodes
          .map((node) => ({
            text: node.textContent.trim(),
            box: node.querySelector("rect").getBoundingClientRect(),
          }))
          .filter(
            ({ text, box }) => box.width >= 39 && box.height >= 18 && !text,
          )
          .map(({ box }) => box.width),
      );
    await expect.poll(empty).toEqual([]);
  });

  test("the tooltip is beside the pointer on a wide block", async ({
    page,
  }) => {
    const block = page.getByTestId("icicle").locator(".bx--viz-block").first();
    const box = await block.boundingBox();
    if (!box) throw new Error("no box");
    await page.mouse.move(box.x + 20, box.y + 10);
    const tooltip = page.locator(".bx--viz-chart-tooltip");
    await expect(tooltip).toBeVisible();
    const start = (await tooltip.boundingBox())?.x ?? 0;
    expect(Math.abs(start - box.x - 32)).toBeLessThan(2);
  });

  test("a press on a block goes into its group, and the first step leads back", async ({
    page,
  }) => {
    const chart = page.getByTestId("treemap");
    await expect(chart.locator(".bx--viz-block")).toHaveCount(20);
    await chart.locator(".bx--viz-block").first().click();
    await expect(chart.locator(".bx--viz-block")).toHaveCount(6);

    await chart.getByRole("button", { name: "What we buy" }).click();
    await expect(chart.locator(".bx--viz-block")).toHaveCount(20);
    await expect(chart.getByRole("slider")).toBeFocused();
  });

  test("blocks of one color and their text stand apart in high contrast", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const colors = await page.getByTestId("plain").evaluate((node) => {
      const fillOf = (selector: string) =>
        getComputedStyle(node.querySelector(selector) as Element).fill;
      return {
        area: fillOf(".bx--viz-block__area"),
        text: fillOf(".bx--viz-block__name"),
        page: getComputedStyle(document.body).backgroundColor,
      };
    });
    expect(colors.text).toBe(colors.page);
    expect(colors.area).not.toBe(colors.page);
    await page.emulateMedia({ forcedColors: "none" });
  });
});
