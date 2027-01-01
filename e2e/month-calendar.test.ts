import type { Page } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

const day = (page: Page, name: RegExp) => page.getByRole("button", { name });
const item = (page: Page, text: string) =>
  page.locator(".bx--month-calendar__item").filter({ hasText: text }).first();
const below = (page: Page) => page.locator(".bx--month-calendar__below");

const weekHeights = (page: Page) =>
  page
    .locator(".bx--month-calendar__week")
    .evaluateAll((weeks) => [
      ...new Set(weeks.map((week) => week.getBoundingClientRect().height)),
    ]);

test.describe("month calendar", () => {
  test.describe("axe", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/month-calendar.html?open=2027-03-17");
      await expect(page.getByRole("dialog")).toBeVisible();
    });

    testAxeInThemes();
  });

  test("follows its own width", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/month-calendar.html");
    const time = item(page, "Meeting").locator(".bx--month-calendar__time");
    await expect(time).toBeVisible();
    await expect(below(page)).toBeHidden();
    expect(await weekHeights(page)).toHaveLength(1);

    await page.setViewportSize({ width: 800, height: 900 });
    await expect(time).toBeHidden();
    await expect(item(page, "Meeting")).toContainText("Meeting");

    await page.setViewportSize({ width: 390, height: 900 });
    await expect(below(page)).toBeVisible();
    await expect(below(page)).toContainText("Wednesday, March 10");
    expect(await weekHeights(page)).toHaveLength(1);
    const stripe = await item(page, "Dredging").boundingBox();
    expect(stripe?.height).toBe(4);
  });

  test("a narrow one lists the entries of the day that is tapped", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/month-calendar.html");
    await expect(below(page)).toBeVisible();
    // On a stripe and on "+3", which the day takes the tap for.
    const box = await day(page, /^Wednesday, March 17/).boundingBox();
    if (!box) throw new Error("no box");
    await page.mouse.click(box.x + box.width / 2, box.y + box.height - 10);
    await expect(below(page).getByRole("button")).toHaveCount(5);
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await day(page, /^Monday, March 1$/).press("Enter");
    await expect(below(page)).toContainText("Nothing on this day");
    await day(page, /^Thursday, March 11/).press("Enter");
    await expect(
      below(page).getByRole("button", { name: "Dredging at berth 4" }),
    ).toBeFocused();
  });

  test("the number of others opens the day", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/month-calendar.html");
    await page.locator(".bx--month-calendar__more >> nth=1").click();
    const dialog = page.getByRole("dialog", { name: "Wednesday, March 17" });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Dredging at berth 4" }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(day(page, /^Wednesday, March 17/)).toBeFocused();
  });

  test("a click on an entry selects it and leaves the focus on its day", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/month-calendar.html");
    await item(page, "Dredging").click();
    await expect(page.getByTestId("state")).toContainText("dredge");
    await expect(day(page, /^Monday, March 8/)).toBeFocused();
  });

  test("an open day moves below when the place gets narrow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/month-calendar.html?open=2027-03-17");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.setViewportSize({ width: 390, height: 900 });
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(below(page)).toContainText("Wednesday, March 17");
  });

  test("the focus ring of a day lies above the bars", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/month-calendar.html");
    const date = day(page, /^Wednesday, March 10/);
    await date.press("ArrowRight");
    await page.keyboard.press("ArrowLeft");
    await expect(date).toBeFocused();
    const [ring, bar] = await Promise.all([
      date.evaluate((node) => {
        const { outlineStyle, zIndex } = getComputedStyle(node, "::after");
        return { outlineStyle, zIndex: Number(zIndex) };
      }),
      item(page, "Dredging").evaluate((node) =>
        Number(getComputedStyle(node).zIndex),
      ),
    ]);
    expect(ring.outlineStyle).toBe("solid");
    expect(ring.zIndex).toBeGreaterThan(bar);
  });

  test("a time stands at the end of its line in right to left", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/month-calendar.html?rtl&open=2027-03-17");
    const entry = page
      .getByRole("dialog")
      .getByRole("button", { name: "Dredging at berth 4" });
    const time = entry.locator(".bx--month-calendar__time");
    await expect(time).toBeVisible();
    const [line, end] = await Promise.all([
      entry.boundingBox(),
      time.boundingBox(),
    ]);
    if (!line || !end) throw new Error("no box");
    expect(end.x - line.x).toBeCloseTo(16, 0);
  });

  test("the arrows follow the days in right to left", async ({ page }) => {
    await page.goto("/month-calendar.html?rtl");
    await day(page, /^Wednesday, March 10/).press("ArrowLeft");
    await expect(day(page, /^Thursday, March 11/)).toBeFocused();
  });
});
