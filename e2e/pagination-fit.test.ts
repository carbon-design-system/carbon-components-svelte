import { expect, test } from "./helpers/host";

/**
 * Pagination lays out by its own width: in a container narrower than md
 * it shows only the item count and the page buttons, as on a small
 * screen, and its buttons stay inside the container.
 */
test("pagination fits its container", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/pagination-fit.html");

  for (const width of [200, 320, 480, 800]) {
    const box = page.getByTestId(`pagination-${width}`);
    const outer = await box.boundingBox();
    const next = await box
      .locator(".bx--pagination__button--forward")
      .boundingBox();
    expect.soft(outer && next, `${width} rendered`).toBeTruthy();
    if (!outer || !next) continue;
    expect
      .soft(next.x + next.width, `${width}px: next-page button inside`)
      .toBeLessThanOrEqual(outer.x + outer.width + 0.5);
  }

  // Wider than md, the page-size select shows again.
  await expect(
    page.getByTestId("pagination-800").locator(".bx--select").first(),
  ).toBeVisible();
  await expect(
    page.getByTestId("pagination-480").locator(".bx--select").first(),
  ).toBeHidden();
});

/**
 * A skeleton follows the same layout: narrow, a bar for the item count and
 * one for the page buttons, rather than none.
 */
test("pagination skeleton shows the narrow layout's bars", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/pagination-fit.html");

  const visibleBars = (width: number) =>
    page
      .getByTestId(`skeleton-${width}`)
      .locator(".bx--skeleton__text")
      .evaluateAll(
        (bars) =>
          bars.filter((bar) => bar.getBoundingClientRect().width > 0).length,
      );
  expect(await visibleBars(320)).toBe(2);
  expect(await visibleBars(800)).toBe(4);
});

test("the narrow layout's text starts at a table cell's padding", async ({
  page,
}) => {
  await page.goto("/pagination-fit.html");
  const box = page.getByTestId("pagination-320");
  const outer = await box.boundingBox();
  const text = await box.locator(".bx--pagination__items-count").boundingBox();
  expect((text?.x ?? 0) - (outer?.x ?? 0)).toBe(16);
});

test("simple pagination stays visible and clear of siblings in a flex row", async ({
  page,
}) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/pagination-fit.html");

    const row = page.getByTestId("simple-flex-row");
    const title = page.getByTestId("simple-flex-title");
    const pagination = row.locator(".bx--pagination--simple");
    const text = pagination.locator(".bx--pagination__text");
    const prev = pagination.locator(".bx--pagination__button--backward");
    const next = pagination.locator(".bx--pagination__button--forward");

    await expect(text).toBeVisible();
    await expect(prev).toBeVisible();
    await expect(next).toBeVisible();

    const rowBox = await row.boundingBox();
    const titleBox = await title.boundingBox();
    const paginationBox = await pagination.boundingBox();
    const textBox = await text.boundingBox();
    const nextBox = await next.boundingBox();

    expect(
      rowBox && titleBox && paginationBox && textBox && nextBox,
    ).toBeTruthy();
    if (!rowBox || !titleBox || !paginationBox || !textBox || !nextBox)
      continue;

    expect(paginationBox.width).toBeGreaterThan(0);
    expect(textBox.x).toBeGreaterThanOrEqual(paginationBox.x - 0.5);
    expect(textBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width);
    expect(nextBox.x + nextBox.width).toBeLessThanOrEqual(
      paginationBox.x + paginationBox.width + 0.5,
    );
    expect(nextBox.x + nextBox.width).toBeLessThanOrEqual(
      rowBox.x + rowBox.width + 0.5,
    );
  }
});
