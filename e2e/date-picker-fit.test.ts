import { expect, test } from "./helpers/host";

/**
 * Single and range pickers fit a container narrower than their fixed
 * widths (288px, 2 x 143.5px), and keep those widths where there's room.
 */
test("date pickers fit a narrow container", async ({ page }) => {
  await page.goto("/date-picker-fit.html");

  for (const id of ["single-200", "range-200", "single-260", "range-260"]) {
    const box = page.getByTestId(id);
    const outer = await box.boundingBox();
    const inputs = await box
      .locator(".bx--date-picker__input")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
    expect.soft(outer && inputs.length, `${id} rendered`).toBeTruthy();
    if (!outer) continue;
    for (const right of inputs) {
      expect
        .soft(right, `${id} input inside`)
        .toBeLessThanOrEqual(outer.x + outer.width + 0.5);
    }
  }

  const wide = await page
    .getByTestId("single-wide")
    .locator(".bx--date-picker__input")
    .boundingBox();
  expect(wide?.width).toBeCloseTo(288, 0);
});

test("a calendar shows the months that fit the window", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/date-picker-fit.html");
  const popup = page.getByTestId("two-months");
  await page.getByLabel("Maintenance from").click();

  for (const id of ["two-months", "two-months-inline"]) {
    const months = page.getByTestId(id).locator(".bx--date-picker__month-days");
    const calendar = page.getByTestId(id).locator(".bx--date-picker__calendar");
    await expect(months).toHaveCount(1);
    const box = await calendar.boundingBox();
    const next = await calendar
      .locator(".bx--date-picker__nav-button--next")
      .boundingBox();
    expect(box?.width).toBe(288);
    expect(box?.x).toBe(16);
    expect((next?.x ?? 0) + (next?.width ?? 0)).toBeCloseTo(
      (box?.x ?? 0) + 284,
      0,
    );
  }

  await page.setViewportSize({ width: 700, height: 800 });
  await expect(popup.locator(".bx--date-picker__month-days")).toHaveCount(2);
  await expect(
    page
      .getByTestId("two-months-inline")
      .locator(".bx--date-picker__month-days"),
  ).toHaveCount(2);
});

test("the inputs of a range are level", async ({ page }) => {
  await page.goto("/date-picker-fit.html");

  for (const id of ["message", "label", "hidden-label"]) {
    const tops = await page
      .getByTestId(`range-${id}`)
      .locator(".bx--date-picker__input")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
    expect.soft(tops, id).toHaveLength(2);
    expect.soft(Math.abs(tops[0] - tops[1]), id).toBeLessThan(0.5);
  }
});
