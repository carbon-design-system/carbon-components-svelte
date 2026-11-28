import type { Page } from "@playwright/test";
import { expect, test } from "./helpers/host";
import { expectNoPageOverflow } from "./helpers/layout";

// `Toolbar overflow="popover"` measures the row its content needs and moves
// the content into a popover when the toolbar is narrower than that.

const frame = (page: Page) => page.getByTestId("table-frame");
const more = (page: Page) =>
  frame(page).getByRole("button", { name: "More", exact: true });
const panel = (page: Page) =>
  frame(page).locator(".bx--toolbar-content__popover");

function box(page: Page, selector: string) {
  return frame(page)
    .locator(selector)
    .first()
    .evaluate((el) => {
      const { left, right, top, bottom, width } = el.getBoundingClientRect();
      return { left, right, top, bottom, width };
    });
}

function setFrameWidth(page: Page, width: number) {
  return frame(page).evaluate((el, value) => {
    el.style.width = `${value}px`;
  }, width);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/toolbar-overflow.html");
  await page.evaluate(() => document.fonts.ready);
});

test("moves the content into a popover when it doesn't fit, and back", async ({
  page,
}) => {
  await expect(more(page)).toHaveCount(0);

  await setFrameWidth(page, 360);
  await expect(more(page)).toBeVisible();
  await expect(page.getByTestId("collapsed")).toHaveText("true");
  // The search stays in the row and takes the room the content left.
  const search = await box(page, ".bx--toolbar-search-container-persistent");
  const trigger = await box(page, ".bx--toolbar-content__trigger");
  const toolbar = await box(page, ".bx--table-toolbar");
  expect(search.width).toBeGreaterThanOrEqual(128);
  expect(search.right).toBeCloseTo(trigger.left, 0);
  expect(trigger.right).toBeCloseTo(toolbar.right, 0);

  await setFrameWidth(page, 1000);
  await expect(more(page)).toHaveCount(0);
  await expect(page.getByTestId("collapsed")).toHaveText("false");
});

test("collapses at one width and expands at a larger one", async ({ page }) => {
  const toolbar = await box(page, ".bx--table-toolbar");
  const items = await box(page, ".bx--toolbar-content__items");
  // The persistent search keeps 8rem; the frame and the toolbar are as wide.
  const needed = Math.ceil(items.width) + 128;
  expect(toolbar.width).toBeGreaterThan(needed);

  await setFrameWidth(page, needed - 1);
  await expect(more(page)).toBeVisible();

  await setFrameWidth(page, needed + 8);
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  await expect(more(page)).toBeVisible();

  await setFrameWidth(page, needed + 16);
  await expect(more(page)).toHaveCount(0);
});

test("opens from the keyboard into its first control, and Escape returns", async ({
  page,
}) => {
  await setFrameWidth(page, 360);
  await expect(more(page)).toBeVisible();

  await frame(page)
    .getByRole("searchbox", { name: "Search load balancers" })
    .focus();
  await page.keyboard.press("Tab");
  await expect(more(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(more(page)).toHaveAttribute("aria-expanded", "true");
  await expect(
    frame(page).getByRole("button", { name: "Table settings" }),
  ).toBeFocused();

  // The fixture shows the switcher's label in the popover, where there's
  // room.
  await expect(
    panel(page).getByText("Protocol", { exact: true }),
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(more(page)).toHaveAttribute("aria-expanded", "false");
  await expect(more(page)).toBeFocused();
  await expect(panel(page)).toBeHidden();
});

test("opens with the pointer and keeps focus on the trigger", async ({
  page,
}) => {
  await setFrameWidth(page, 360);
  await more(page).click();
  await expect(panel(page)).toBeVisible();
  await expect(more(page)).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(
    frame(page).getByRole("button", { name: "Table settings" }),
  ).toBeFocused();

  await page.getByTestId("protocol").click();
  await expect(panel(page)).toBeHidden();
});

test("draws the open popover over the table, inside the window", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(more(page)).toBeVisible();
  await more(page).click();
  await expect(panel(page)).toBeVisible();

  const popover = await box(page, ".bx--toolbar-content__popover");
  const toolbar = await box(page, ".bx--table-toolbar");
  expect(popover.left).toBeGreaterThanOrEqual(0);
  expect(popover.right).toBeCloseTo(toolbar.right, 0);
  expect(popover.top).toBeCloseTo(toolbar.bottom, 0);
  await expectNoPageOverflow(page);

  // Nothing after the toolbar, such as the small toolbar below the table,
  // is drawn over the popover, down to its bottom edge.
  const small = await page
    .getByTestId("small-frame")
    .locator(".bx--table-toolbar")
    .evaluate((el) => el.getBoundingClientRect().top);
  expect(popover.bottom).toBeGreaterThan(small);
  const hit = await panel(page).evaluate((el) => {
    const { left, bottom, width } = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(left + width / 2, bottom - 4));
  });
  expect(hit).toBe(true);
});

test("keeps focus on a control in the popover when the row widens", async ({
  page,
}) => {
  await setFrameWidth(page, 360);
  await more(page).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const exportButton = frame(page).getByRole("button", { name: "Export" });
  await expect(exportButton).toBeFocused();

  await setFrameWidth(page, 1000);
  await expect(more(page)).toHaveCount(0);
  await expect(exportButton).toBeFocused();
});

test("collapsing after the first paint shifts nothing", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await page.evaluate(() => {
    const record = window as unknown as { shift: number };
    record.shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as Array<{
        value: number;
        hadRecentInput: boolean;
      }>) {
        if (!entry.hadRecentInput) record.shift += entry.value;
      }
    }).observe({ type: "layout-shift" });
  });
  await page.goto("/toolbar-overflow.html");
  await expect(more(page)).toBeVisible();
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  const shift = await page.evaluate(
    () => (window as unknown as { shift: number }).shift,
  );
  expect(shift).toBeLessThanOrEqual(0.005);
});
