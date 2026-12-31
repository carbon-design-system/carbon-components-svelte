import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";
import { parity } from "./helpers/parity";

const separator = (page: Page) =>
  page.getByRole("separator", { name: "Resize", exact: true });

test.describe("Splitter with panes that scroll", () => {
  for (const variant of ["horizontal", "vertical", "nested"]) {
    test(`a hidden label out of view doesn't make the page higher (${variant})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 600, height: 500 });
      await page.goto(`/splitter-scroll.html?variant=${variant}`);
      await expect(separator(page)).toBeVisible();
      const over = await page.evaluate(
        () => document.documentElement.scrollHeight - window.innerHeight,
      );
      expect(over).toBe(0);
    });
  }

  for (const dir of ["ltr", "rtl"] as const) {
    test(`an open menu moves with its button (${dir})`, async ({ page }) => {
      await page.goto("/splitter-scroll.html");
      await setDirection(page, dir);
      const button = page.getByRole("button", { name: "Line actions" });
      await button.click();
      const menu = page.getByRole("menu", { name: "Line actions" });
      await expect(menu).toBeVisible();
      const gap = async () => {
        const [from, to] = await Promise.all([
          button.boundingBox(),
          menu.boundingBox(),
        ]);
        if (!from || !to) throw new Error("no box");
        return Math.round(to.y - from.y);
      };
      const before = await gap();
      const top = (await button.boundingBox())?.y ?? 0;

      const pane = page.locator(".bx--splitter__pane--start");
      await pane.evaluate((node) => node.scrollBy(0, -20));

      await expect
        .poll(async () => Math.round((await button.boundingBox())?.y ?? 0))
        .toBe(Math.round(top + 20));
      expect(await gap()).toBe(before);
    });
  }

  test("the separator is over both panes, beside content with a position", async ({
    page,
  }) => {
    for (const variant of ["horizontal", "vertical"]) {
      await page.goto(`/splitter-scroll.html?variant=${variant}`);
      const hits = await separator(page).evaluate((node) => {
        const { left, top, width, height } = node.getBoundingClientRect();
        const across = width < height;
        return Array.from({ length: 8 }, (_, i) => {
          const [x, y] = across
            ? [left + i + 0.5, top + height / 2]
            : [left + width / 2, top + i + 0.5];
          return document.elementFromPoint(x, y) === node;
        });
      });
      expect(hits).toEqual(Array(8).fill(true));
    }
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/splitter-scroll.html");
    await expect(separator(page)).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });
});
