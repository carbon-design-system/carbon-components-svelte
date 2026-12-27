import AxeBuilder from "statius/axe";
import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const row = (page: Page, id: string) =>
  page.locator(`[data-tree-row-id=${id}]`);

/** Each rendered row's distance from where its index puts it, in px. */
const misplaced = (page: Page, rowHeight = 48) =>
  page.locator("tbody").evaluate((body, height) => {
    const top = body.getBoundingClientRect().top;
    const rows = [...body.querySelectorAll<HTMLElement>("[data-tree-row-id]")];
    return rows
      .map((node) => {
        const box = node.getBoundingClientRect();
        const index = Number(node.getAttribute("aria-rowindex")) - 2;
        return Math.abs(box.top - top - index * height);
      })
      .filter((distance) => distance > 0.5);
  }, rowHeight);

const scrollTo = (page: Page, top: number) =>
  page.locator(".bx--data-table_inner-container").evaluate((box, y) => {
    box.scrollTop = y;
    return new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  }, top);

test.describe("TreeViewGrid, virtualized", () => {
  test("renders the rows in view, each at its place", async ({ page }) => {
    await page.goto("/tree-view-grid-virtual.html?all&short&zebra");
    const rows = page.locator("[data-tree-row-id]");
    await expect(rows.first()).toBeVisible();

    expect(await rows.count()).toBeLessThan(25);
    expect(await misplaced(page, 32)).toEqual([]);

    await scrollTo(page, 32 * 10_000);
    expect(await rows.count()).toBeLessThan(25);
    expect(await misplaced(page, 32)).toEqual([]);

    // A row keeps its stripe as the ones above it come and go.
    const stripes = await page.locator("tbody").evaluate((body) =>
      [...body.querySelectorAll("[data-tree-row-id]")].slice(1).map((node) => {
        const place = [...body.children].indexOf(node);
        return (place - Number(node.getAttribute("aria-rowindex"))) % 2;
      }),
    );
    expect(new Set(stripes)).toEqual(new Set([0]));
  });

  test("moves to a row out of view, clear of the header", async ({ page }) => {
    await page.goto("/tree-view-grid-virtual.html?all");
    await row(page, "p0").focus();

    await page.keyboard.press("End");
    const last = row(page, "p19-f99-8");
    await expect(last).toBeFocused();
    await expect(last).toBeInViewport();
    expect(await misplaced(page)).toEqual([]);

    await page.keyboard.press("Home");
    await expect(row(page, "p0")).toBeFocused();
    const [head, first] = await Promise.all([
      page.locator("thead").boundingBox(),
      row(page, "p0").boundingBox(),
    ]);
    if (!head || !first) throw new Error("grid is not painted");
    expect(first.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
  });

  test("keeps the focused row while people scroll away from it", async ({
    page,
  }) => {
    await page.goto("/tree-view-grid-virtual.html");
    await row(page, "p0-f3").focus();

    for (const top of [40_000, 150, 20_000]) {
      // eslint-disable-next-line no-await-in-loop -- one scroll after the other
      await scrollTo(page, top);
      // eslint-disable-next-line no-await-in-loop -- as above
      await expect(row(page, "p0-f3")).toBeFocused();
      // eslint-disable-next-line no-await-in-loop -- as above
      expect(await misplaced(page)).toEqual([]);
    }

    await page.keyboard.press("ArrowDown");
    await expect(row(page, "p0-f4")).toBeFocused();
    await expect(row(page, "p0-f4")).toBeInViewport();
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/tree-view-grid-virtual.html");
    await scrollTo(page, 20_000);

    const { violations } = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect(violations).toEqual([]);
  });
});
