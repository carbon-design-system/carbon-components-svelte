import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const time = (page: Page, name: RegExp) => page.getByRole("radio", { name });
const day = (page: Page, name: RegExp) => page.getByRole("gridcell", { name });
const change = (page: Page) => page.getByRole("button", { name: "Change" });

async function open(page: Page, query = "") {
  await page.goto(`/time-slot-picker.html?${query}`);
  await expect(page.getByRole("grid")).toBeVisible();
}

const bottomOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .evaluate((node) => node.getBoundingClientRect().bottom);

test.describe("TimeSlotPicker", () => {
  test("keeps the button on the calendar's edge from day to day", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await open(page);
    const calendar = await bottomOf(page, ".bx--date-picker__calendar");
    const actions = ".bx--time-slot-picker__actions";
    expect(await bottomOf(page, actions)).toBeCloseTo(calendar, 0);

    await day(page, /December 10,/).click();
    await expect(time(page, /^9:00/)).toBeVisible();
    expect(await bottomOf(page, actions)).toBeCloseTo(calendar, 0);
  });

  test("fits a phone, also in the night the clocks go back", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await open(page, "slots=night&zone=America/New_York");
    await expect(time(page, /EST to/)).toBeVisible();

    const cut = await page.evaluate(() => [
      document.documentElement.scrollWidth - innerWidth,
      ...Array.from(
        document.querySelectorAll("[role=radio]"),
        (node) => node.scrollWidth - node.clientWidth,
      ),
    ]);
    expect(Math.max(...cut)).toBeLessThanOrEqual(0);
  });

  test("moves the way the arrow points in right to left", async ({ page }) => {
    await open(page, "picked&rtl");
    await time(page, /^5:00/).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(time(page, /^5:30/)).toBeFocused();
    await expect(time(page, /^5:30/)).toBeChecked();
  });

  test("goes on from the focused day in another month", async ({ page }) => {
    await open(page);
    await day(page, /December 3,/).focus();
    await page.keyboard.press("PageDown");
    await expect(day(page, /January 3,/)).toBeFocused();
    await page.keyboard.press("PageUp");
    await expect(day(page, /December 3,/)).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(day(page, /December 4,/)).toBeFocused();
  });

  test("puts the zone's line back after Escape, a choice and a click beside", async ({
    page,
  }) => {
    await open(page, "picked");
    await change(page).click();
    await expect(page.getByRole("combobox")).toBeFocused();
    await expect(page.getByRole("option").first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(change(page)).toBeFocused();
    await expect(page.locator("output")).toContainText("Europe/Berlin");

    await change(page).click();
    await page.keyboard.type("Tokyo");
    await page.keyboard.press("Enter");
    await expect(change(page)).toBeFocused();
    await expect(page.locator("h2")).toHaveText("Friday, December 11");
    await expect(time(page, /^1:00/)).toBeChecked();

    await change(page).click();
    await page.locator("h1").click();
    await expect(change(page)).toBeVisible();
    await expect(page.locator("output")).toContainText("Asia/Tokyo");
  });

  for (const query of ["picked", "loading", "slots=none", "picked&disabled"]) {
    test(`has no detectable violations with ${query}`, async ({ page }) => {
      await open(page, query);
      await parity(page).toHold("axe", { include: "#app" });
      await page.evaluate(() =>
        document.documentElement.setAttribute("theme", "g100"),
      );
      await parity(page).toHold("axe", { include: "#app" });
    });
  }
});
