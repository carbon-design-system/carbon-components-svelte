import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const APP_HEADER = 48;

/** The part of the header below the app header, and what is under it. */
function read(page: Page) {
  return page.evaluate(() => {
    const rect = (id: string) =>
      (
        document.querySelector(`[data-testid="${id}"]`) as Element
      ).getBoundingClientRect();
    return {
      headerBottom: Math.round(rect("header").bottom),
      toolbarTop: Math.round(rect("toolbar").top),
      contentTop: Math.round(rect("first").top + window.scrollY),
      scrollY: Math.round(window.scrollY),
    };
  });
}

async function scrollTo(page: Page, top: number) {
  await page.evaluate((y) => window.scrollTo(0, y), top);
}

const header = (page: Page) => page.getByTestId("header");
const COMPACT = /bx--page-header--compact/;

test.describe('PageHeader sticky="compact"', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 640 });
  });

  for (const offset of ["stack", "3rem"]) {
    test(`leaves one row and the tabs, and the content where it was (${offset})`, async ({
      page,
    }) => {
      await page.goto(`/page-header-compact.html?offset=${offset}`);
      await expect(header(page)).toBeVisible();
      const before = await read(page);

      await scrollTo(page, 40);
      await expect(page.getByTestId("first")).toHaveText("Stuck: false");
      await expect(header(page)).not.toHaveClass(COMPACT);

      await scrollTo(page, 240);
      await expect(header(page)).toHaveClass(COMPACT);
      await expect(page.getByTestId("first")).toHaveText("Stuck: true");
      const after = await read(page);
      expect(after.scrollY).toBe(240);
      expect(after.contentTop).toBe(before.contentTop);
      // 4px, the 48px buttons, and the 40px tabs on the divider.
      expect(after.headerBottom).toBe(APP_HEADER + 4 + 48 + 40);
      expect(after.toolbarTop).toBe(after.headerBottom);
      await expect(
        page.getByRole("tab", { name: "Overview" }),
      ).toBeInViewport();

      await scrollTo(page, 0);
      await expect(header(page)).not.toHaveClass(COMPACT);
      expect(await read(page)).toEqual(before);
    });
  }

  test("leaves the tabs out in a low window", async ({ page }) => {
    await page.goto("/page-header-compact.html");
    await scrollTo(page, 240);
    await expect(header(page)).toHaveClass(COMPACT);
    const { headerBottom } = await read(page);

    await page.setViewportSize({ width: 1024, height: 400 });
    await expect
      .poll(async () => (await read(page)).headerBottom)
      .toBeLessThan(headerBottom - 30);
  });

  test("comes back when focus moves into what it left out", async ({
    page,
  }) => {
    await page.goto("/page-header-compact.html");
    await scrollTo(page, 240);
    await expect(header(page)).toHaveClass(COMPACT);

    const link = page.getByRole("link", { name: "Instances" });
    await link.focus();
    await expect(header(page)).not.toHaveClass(COMPACT);
    await expect(link).toBeFocused();
    const box = await link.boundingBox();
    expect(box?.y).toBeGreaterThanOrEqual(APP_HEADER);
  });

  test("cuts a long title on one line", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto("/page-header-compact.html?long");
    await scrollTo(page, 240);
    await expect(header(page)).toHaveClass(COMPACT);
    const title = page.getByRole("heading", { level: 1 });
    const box = await title.boundingBox();
    expect(box?.height).toBeLessThan(30);
    await parity(page).toHold("axe", { include: "#app" });
  });
});
