import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

test.describe("viz trees", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 1200 });
    await page.goto("/viz-trees.html");
    await expect(page.getByTestId("tree")).toBeVisible();
  });

  testAxeInThemes();

  for (const dir of ["ltr", "rtl"] as const) {
    test(`a tree wider than its place starts at the top, and follows the keys in ${dir}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 900 });
      await setDirection(page, dir);
      const chart = page.getByTestId("tree");
      /** How far a name stands out of its place, at the start and the end. */
      const outOf = (name: string) =>
        chart.evaluate((figure, text) => {
          const place = figure
            .querySelector(".bx--viz-chart__plot")
            .getBoundingClientRect();
          const node = [
            ...figure.querySelectorAll("g > .bx--viz-tree__name"),
          ].find(({ textContent }) => textContent === text);
          const { left, right } = node.getBoundingClientRect();
          return [left < place.left - 1, right > place.right + 1];
        }, name);
      await expect.poll(() => outOf("Pump P40")).toEqual([false, false]);
      expect(await outOf("Winding")).toEqual([false, true]);

      const slider = chart.getByRole("slider");
      for (let i = 0; i < 4; i++) await slider.press("ArrowRight");
      await expect.poll(() => outOf("Winding")).toEqual([false, false]);
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(over).toBe(0);
    });
  }

  test("a tree that has room lines up with its title", async ({ page }) => {
    const gap = (side: "left" | "right") =>
      page.getByTestId("org").evaluate((figure, edge) => {
        const edges = [...figure.querySelectorAll(".bx--viz-org__card")].map(
          (card) => card.getBoundingClientRect()[edge],
        );
        const end = edge === "left" ? Math.min(...edges) : Math.max(...edges);
        return Math.abs(end - figure.getBoundingClientRect()[edge]);
      }, side);
    await expect.poll(() => gap("left")).toBeLessThan(1);
    await setDirection(page, "rtl");
    await expect.poll(() => gap("right")).toBeLessThan(1);
  });

  test("cards go below each other where they have no room", async ({
    page,
  }) => {
    const rows = () =>
      page
        .getByTestId("org")
        .locator(".bx--viz-org__card")
        .evaluateAll(
          (cards) =>
            new Set(
              cards.map((card) => Math.round(card.getBoundingClientRect().top)),
            ).size,
        );
    // Three levels, and the reports in columns.
    await expect.poll(rows).toBe(5);
    await page.setViewportSize({ width: 390, height: 1200 });
    await expect.poll(rows).toBe(10);
  });

  test("no text runs out of its card", async ({ page }) => {
    const faults = () =>
      page.locator(".bx--viz-org__node").evaluateAll((cards) =>
        cards.flatMap((card) => {
          const box = card
            .querySelector(".bx--viz-org__card")
            .getBoundingClientRect();
          const end =
            card.querySelector(".bx--viz-org__count")?.getBoundingClientRect()
              .left ?? box.right - 10;
          return [
            ...card.querySelectorAll(".bx--viz-org__name, .bx--viz-org__job"),
          ]
            .filter((text) => text.getBoundingClientRect().right > end)
            .map(({ textContent }) => textContent);
        }),
      );
    await expect.poll(faults).toEqual([]);
  });

  test("a card stays under the pointer that folds it", async ({ page }) => {
    const chart = page.getByTestId("org");
    const top = chart.locator(".bx--viz-org__card").first();
    const left = () =>
      top.evaluate((card) => Math.round(card.getBoundingClientRect().left));
    await expect(top).toBeVisible();
    const before = await left();
    const { x, y, width, height } = await top.boundingBox();
    const at = [Math.round(x + width / 2), Math.round(y + height / 2)] as const;
    await page.mouse.click(...at);
    await expect(chart.locator(".bx--viz-org__card")).toHaveCount(1);
    await expect.poll(left).toBe(before);
    await page.mouse.click(...at);
    await expect(chart.locator(".bx--viz-org__card")).toHaveCount(10);
    await expect.poll(left).toBe(before);

    await page.mouse.click(...at);
    await page.mouse.move(0, 0);
    await expect.poll(left).toBeLessThan(before);
  });

  test("a dot can be pressed on 24px", async ({ page }) => {
    const smallest = await page
      .getByTestId("tree")
      .locator(".bx--viz-tree__target")
      .evaluateAll((targets) =>
        Math.min(
          ...targets.map((target) => target.getBoundingClientRect().width),
        ),
      );
    expect(smallest).toBeGreaterThanOrEqual(24);
  });

  test("a name in the table stays on one line", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 1200 });
    const chart = page.getByTestId("org");
    await chart.getByRole("button", { name: "table" }).click();
    const rows = chart.locator("tbody tr");
    await expect(rows).toHaveCount(10);
    const heights = await rows.evaluateAll((all) => [
      ...new Set(all.map((row) => row.getBoundingClientRect().height)),
    ]);
    expect(heights).toEqual([32]);
  });

  test("the plot shows when the keys are in it", async ({ page }) => {
    const chart = page.getByTestId("tree-folded");
    await chart.getByRole("slider").focus();
    await page.keyboard.press("ArrowDown");
    await expect(chart.locator(".bx--viz-chart__drawing")).toHaveCSS(
      "outline-style",
      "solid",
    );
    await expect(chart.locator(".bx--viz-chart__svg")).toHaveCSS(
      "outline-style",
      "none",
    );
  });
});
